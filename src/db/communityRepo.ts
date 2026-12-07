import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  CommunityCategory,
  CommunityComment,
  CommunityCommentLike,
  CommunityPost,
  CommunityReport,
  CommunitySortOption,
  CommunityVote,
  CommunityVoteType,
} from '../shared/types/community.ts';
import { SEED_COMMUNITY_COMMENTS, SEED_COMMUNITY_POSTS } from './communitySeed.ts';
import { getSupabaseClient, resolveSupabaseConfig } from './supabase.ts';

interface CommunityLocalStore {
  schemaVersion: number;
  posts: CommunityPost[];
  comments: CommunityComment[];
  votes: CommunityVote[];
  commentLikes: CommunityCommentLike[];
  reports: CommunityReport[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'community-store.json');
export const COMMUNITY_IMAGES_DIR = path.join(DATA_DIR, 'community-images');

const CURRENT_SCHEMA_VERSION = 1;
const COMMUNITY_TABLES = [
  'community_posts',
  'community_comments',
  'community_votes',
  'community_comment_likes',
  'community_reports',
] as const;

let memoryCache: CommunityLocalStore | null = null;

function ensureDirs(): void {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(COMMUNITY_IMAGES_DIR)) fs.mkdirSync(COMMUNITY_IMAGES_DIR, { recursive: true });
}

function createFreshStore(): CommunityLocalStore {
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    posts: JSON.parse(JSON.stringify(SEED_COMMUNITY_POSTS)) as CommunityPost[],
    comments: JSON.parse(JSON.stringify(SEED_COMMUNITY_COMMENTS)) as CommunityComment[],
    votes: [],
    commentLikes: [],
    reports: [],
  };
}

function loadStore(): CommunityLocalStore {
  if (memoryCache) return memoryCache;
  ensureDirs();

  if (fs.existsSync(STORE_PATH)) {
    try {
      const raw = JSON.parse(fs.readFileSync(STORE_PATH, 'utf8')) as Partial<CommunityLocalStore>;
      if (raw.schemaVersion === CURRENT_SCHEMA_VERSION && Array.isArray(raw.posts)) {
        const store: CommunityLocalStore = {
          schemaVersion: CURRENT_SCHEMA_VERSION,
          posts: raw.posts,
          comments: Array.isArray(raw.comments) ? raw.comments : [],
          votes: Array.isArray(raw.votes) ? raw.votes : [],
          commentLikes: Array.isArray(raw.commentLikes) ? raw.commentLikes : [],
          reports: Array.isArray(raw.reports) ? raw.reports : [],
        };
        memoryCache = store;
        return store;
      }
    } catch {
      // fall through to fresh store
    }
  }

  const fresh = createFreshStore();
  saveStore(fresh);
  return fresh;
}

function saveStore(store: CommunityLocalStore): void {
  ensureDirs();
  memoryCache = store;
  try {
    fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), 'utf8');
  } catch (err) {
    console.warn('Could not persist community-store.json:', err);
  }
}

function rowToPost(row: Record<string, unknown>, userVote: CommunityVoteType | null = null): CommunityPost {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    username: String(row.username || 'Mother'),
    avatarUrl: row.avatar_url ? String(row.avatar_url) : null,
    title: String(row.title),
    content: String(row.content),
    category: String(row.category) as CommunityCategory,
    imageUrl: row.image_url ? String(row.image_url) : null,
    upvotes: Number(row.upvotes ?? 0),
    downvotes: Number(row.downvotes ?? 0),
    commentCount: Number(row.comment_count ?? 0),
    isDemo: Boolean(row.is_demo),
    createdAt: String(row.created_at || new Date().toISOString()),
    updatedAt: String(row.updated_at || row.created_at || new Date().toISOString()),
    userVote,
  };
}

function rowToComment(row: Record<string, unknown>, userLiked = false): CommunityComment {
  return {
    id: String(row.id),
    postId: String(row.post_id),
    parentId: row.parent_id ? String(row.parent_id) : null,
    userId: String(row.user_id),
    username: String(row.username || 'Mother'),
    avatarUrl: row.avatar_url ? String(row.avatar_url) : null,
    content: String(row.content),
    upvotes: Number(row.upvotes ?? 0),
    createdAt: String(row.created_at || new Date().toISOString()),
    userLiked,
  };
}

export async function checkCommunitySupabaseTables(accessToken?: string): Promise<{
  configured: boolean;
  ready: boolean;
  missingTables: string[];
}> {
  const cfg = resolveSupabaseConfig();
  if (!cfg.url || !cfg.apiKey) {
    return { configured: false, ready: false, missingTables: [...COMMUNITY_TABLES] };
  }
  const sb = getSupabaseClient(accessToken);
  if (!sb) {
    return { configured: true, ready: false, missingTables: [...COMMUNITY_TABLES] };
  }

  const missing: string[] = [];
  for (const tbl of COMMUNITY_TABLES) {
    const { error } = await sb.from(tbl).select('id').limit(1);
    if (error) {
      missing.push(tbl);
    }
  }
  return { configured: true, ready: missing.length === 0, missingTables: missing };
}

function sortPosts(posts: CommunityPost[], sort: CommunitySortOption): CommunityPost[] {
  const copy = [...posts];
  copy.sort((a, b) => {
    if (sort === 'most_upvoted') {
      const scoreA = a.upvotes - a.downvotes;
      const scoreB = b.upvotes - b.downvotes;
      return scoreB - scoreA || b.createdAt.localeCompare(a.createdAt);
    }
    if (sort === 'most_discussed') {
      return b.commentCount - a.commentCount || b.createdAt.localeCompare(a.createdAt);
    }
    return b.createdAt.localeCompare(a.createdAt);
  });
  return copy;
}

function filterPosts(
  posts: CommunityPost[],
  options: { category?: string; search?: string; sort?: CommunitySortOption },
): CommunityPost[] {
  let result = [...posts];
  if (options.category && options.category !== 'All Posts') {
    result = result.filter((p) => p.category === options.category);
  }
  if (options.search && options.search.trim()) {
    const q = options.search.trim().toLowerCase();
    result = result.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.content.toLowerCase().includes(q) ||
        p.username.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q),
    );
  }
  return sortPosts(result, options.sort || 'latest');
}

export async function listPosts(options: {
  category?: string;
  search?: string;
  sort?: CommunitySortOption;
  viewerUid?: string;
  accessToken?: string;
}): Promise<{ posts: CommunityPost[]; totalCount: number; source: 'supabase' | 'local' }> {
  const sb = getSupabaseClient(options.accessToken);

  if (sb) {
    const { data: postRows, error } = await sb
      .from('community_posts')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && Array.isArray(postRows) && postRows.length > 0) {
      const voteByPostId = new Map<string, CommunityVoteType>();
      if (options.viewerUid) {
        const { data: voteRows } = await sb
          .from('community_votes')
          .select('post_id, vote_type')
          .eq('user_id', options.viewerUid);
        if (Array.isArray(voteRows)) {
          for (const vr of voteRows) {
            const vt = vr.vote_type === 'down' ? 'down' : 'up';
            voteByPostId.set(String(vr.post_id), vt);
          }
        }
      }

      const mapped = postRows.map((row) =>
        rowToPost(row as Record<string, unknown>, voteByPostId.get(String(row.id)) ?? null),
      );
      return {
        posts: filterPosts(mapped, options),
        totalCount: mapped.length,
        source: 'supabase',
      };
    }
  }

  const store = loadStore();
  const voteByPostId = new Map<string, CommunityVoteType>();
  if (options.viewerUid) {
    for (const v of store.votes) {
      if (v.userId === options.viewerUid) {
        voteByPostId.set(v.postId, v.voteType);
      }
    }
  }

  const enriched = store.posts.map((p) => ({
    ...p,
    userVote: voteByPostId.get(p.id) ?? null,
  }));

  return {
    posts: filterPosts(enriched, options),
    totalCount: enriched.length,
    source: 'local',
  };
}

export async function getPostWithComments(options: {
  postId: string;
  viewerUid?: string;
  accessToken?: string;
}): Promise<{ post: CommunityPost; comments: CommunityComment[] } | null> {
  const sb = getSupabaseClient(options.accessToken);
  if (sb) {
    const { data: postRow, error } = await sb
      .from('community_posts')
      .select('*')
      .eq('id', options.postId)
      .maybeSingle();

    if (!error && postRow) {
      let userVote: CommunityVoteType | null = null;
      if (options.viewerUid) {
        const { data: vr } = await sb
          .from('community_votes')
          .select('vote_type')
          .eq('post_id', options.postId)
          .eq('user_id', options.viewerUid)
          .maybeSingle();
        if (vr?.vote_type) {
          userVote = vr.vote_type === 'down' ? 'down' : 'up';
        }
      }

      const { data: commentRows } = await sb
        .from('community_comments')
        .select('*')
        .eq('post_id', options.postId)
        .order('created_at', { ascending: true });

      const likedCommentIds = new Set<string>();
      if (options.viewerUid && Array.isArray(commentRows) && commentRows.length > 0) {
        const commentIds = commentRows.map((c) => String(c.id));
        const { data: likes } = await sb
          .from('community_comment_likes')
          .select('comment_id')
          .eq('user_id', options.viewerUid)
          .in('comment_id', commentIds);
        if (Array.isArray(likes)) {
          for (const l of likes) likedCommentIds.add(String(l.comment_id));
        }
      }

      return {
        post: rowToPost(postRow as Record<string, unknown>, userVote),
        comments: Array.isArray(commentRows)
          ? commentRows.map((c) =>
              rowToComment(c as Record<string, unknown>, likedCommentIds.has(String(c.id))),
            )
          : [],
      };
    }
  }

  const store = loadStore();
  const post = store.posts.find((p) => p.id === options.postId);
  if (!post) return null;

  const userVote = options.viewerUid
    ? store.votes.find((v) => v.postId === post.id && v.userId === options.viewerUid)?.voteType ?? null
    : null;

  const likedIds = new Set(
    options.viewerUid
      ? store.commentLikes.filter((l) => l.userId === options.viewerUid).map((l) => l.commentId)
      : [],
  );

  const comments = store.comments
    .filter((c) => c.postId === post.id)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .map((c) => ({ ...c, userLiked: likedIds.has(c.id) }));

  return {
    post: { ...post, userVote },
    comments,
  };
}

export async function createPost(input: {
  userId: string;
  username: string;
  avatarUrl?: string | null;
  title: string;
  content: string;
  category: CommunityCategory;
  imageUrl?: string | null;
  accessToken?: string;
}): Promise<CommunityPost> {
  const now = new Date().toISOString();
  const post: CommunityPost = {
    id: `post-${crypto.randomUUID().slice(0, 12)}`,
    userId: input.userId,
    username: input.username.trim() || 'Expecting Mother',
    avatarUrl: input.avatarUrl ?? null,
    title: input.title.trim(),
    content: input.content.trim(),
    category: input.category,
    imageUrl: input.imageUrl ?? null,
    upvotes: 1,
    downvotes: 0,
    commentCount: 0,
    isDemo: false,
    createdAt: now,
    updatedAt: now,
    userVote: 'up',
  };

  const sb = getSupabaseClient(input.accessToken);
  if (sb) {
    const { data, error } = await sb
      .from('community_posts')
      .insert({
        id: post.id,
        user_id: post.userId,
        username: post.username,
        avatar_url: post.avatarUrl,
        title: post.title,
        content: post.content,
        category: post.category,
        image_url: post.imageUrl,
        upvotes: 0,
        downvotes: 0,
        comment_count: 0,
        is_demo: false,
        created_at: now,
        updated_at: now,
      })
      .select('*')
      .single();

    if (!error && data) {
      // Automatically record author's initial upvote so trigger sets upvotes = 1
      await sb.from('community_votes').insert({
        id: `vote-${crypto.randomUUID().slice(0, 12)}`,
        post_id: post.id,
        user_id: post.userId,
        vote_type: 'up',
        created_at: now,
      });

      const created = rowToPost(data as Record<string, unknown>, 'up');
      created.upvotes = Math.max(1, created.upvotes);
      return created;
    }
  }

  // Fallback local store
  const store = loadStore();
  store.posts.unshift({
    ...post,
    userVote: undefined,
  });
  store.votes.push({
    id: `vote-${crypto.randomUUID().slice(0, 12)}`,
    postId: post.id,
    userId: post.userId,
    voteType: 'up',
    createdAt: now,
  });
  saveStore(store);

  return post;
}

export async function voteOnPost(input: {
  postId: string;
  userId: string;
  voteType: CommunityVoteType;
  accessToken?: string;
}): Promise<{
  postId: string;
  upvotes: number;
  downvotes: number;
  commentCount: number;
  userVote: CommunityVoteType | null;
}> {
  const sb = getSupabaseClient(input.accessToken);
  if (sb) {
    const { data: existingPost } = await sb
      .from('community_posts')
      .select('id')
      .eq('id', input.postId)
      .maybeSingle();

    if (existingPost) {
      const { data: existingVote } = await sb
        .from('community_votes')
        .select('*')
        .eq('post_id', input.postId)
        .eq('user_id', input.userId)
        .maybeSingle();

      let nextUserVote: CommunityVoteType | null = input.voteType;
      if (existingVote) {
        if (existingVote.vote_type === input.voteType) {
          await sb.from('community_votes').delete().eq('id', existingVote.id);
          nextUserVote = null;
        } else {
          await sb
            .from('community_votes')
            .update({ vote_type: input.voteType })
            .eq('id', existingVote.id);
        }
      } else {
        await sb.from('community_votes').insert({
          id: `vote-${crypto.randomUUID().slice(0, 12)}`,
          post_id: input.postId,
          user_id: input.userId,
          vote_type: input.voteType,
          created_at: new Date().toISOString(),
        });
      }

      const { data: refreshed } = await sb
        .from('community_posts')
        .select('id, upvotes, downvotes, comment_count')
        .eq('id', input.postId)
        .single();

      if (refreshed) {
        return {
          postId: String(refreshed.id),
          upvotes: Number(refreshed.upvotes ?? 0),
          downvotes: Number(refreshed.downvotes ?? 0),
          commentCount: Number(refreshed.comment_count ?? 0),
          userVote: nextUserVote,
        };
      }
    }
  }

  // Fallback local store
  const store = loadStore();
  const post = store.posts.find((p) => p.id === input.postId);
  if (!post) throw new Error('Post not found.');

  const idx = store.votes.findIndex(
    (v) => v.postId === input.postId && v.userId === input.userId,
  );
  let nextUserVote: CommunityVoteType | null = input.voteType;

  if (idx >= 0) {
    const existing = store.votes[idx];
    if (existing.voteType === input.voteType) {
      if (existing.voteType === 'up') post.upvotes = Math.max(0, post.upvotes - 1);
      else post.downvotes = Math.max(0, post.downvotes - 1);
      store.votes.splice(idx, 1);
      nextUserVote = null;
    } else {
      if (existing.voteType === 'up') {
        post.upvotes = Math.max(0, post.upvotes - 1);
        post.downvotes += 1;
      } else {
        post.downvotes = Math.max(0, post.downvotes - 1);
        post.upvotes += 1;
      }
      existing.voteType = input.voteType;
    }
  } else {
    if (input.voteType === 'up') post.upvotes += 1;
    else post.downvotes += 1;
    store.votes.push({
      id: `vote-${crypto.randomUUID().slice(0, 12)}`,
      postId: input.postId,
      userId: input.userId,
      voteType: input.voteType,
      createdAt: new Date().toISOString(),
    });
  }

  post.updatedAt = new Date().toISOString();
  saveStore(store);

  return {
    postId: post.id,
    upvotes: post.upvotes,
    downvotes: post.downvotes,
    commentCount: post.commentCount,
    userVote: nextUserVote,
  };
}

export async function addComment(input: {
  postId: string;
  parentId?: string | null;
  userId: string;
  username: string;
  avatarUrl?: string | null;
  content: string;
  accessToken?: string;
}): Promise<{ comment: CommunityComment; commentCount: number }> {
  const now = new Date().toISOString();
  const comment: CommunityComment = {
    id: `cmt-${crypto.randomUUID().slice(0, 12)}`,
    postId: input.postId,
    parentId: input.parentId || null,
    userId: input.userId,
    username: input.username.trim() || 'Mother',
    avatarUrl: input.avatarUrl ?? null,
    content: input.content.trim(),
    upvotes: 0,
    createdAt: now,
    userLiked: false,
  };

  const sb = getSupabaseClient(input.accessToken);
  if (sb) {
    const { data: postCheck } = await sb
      .from('community_posts')
      .select('id')
      .eq('id', input.postId)
      .maybeSingle();

    if (postCheck) {
      const { data: inserted, error } = await sb
        .from('community_comments')
        .insert({
          id: comment.id,
          post_id: comment.postId,
          parent_id: comment.parentId,
          user_id: comment.userId,
          username: comment.username,
          avatar_url: comment.avatarUrl,
          content: comment.content,
          upvotes: 0,
          created_at: now,
        })
        .select('*')
        .single();

      if (!error && inserted) {
        const { data: postAfter } = await sb
          .from('community_posts')
          .select('comment_count')
          .eq('id', input.postId)
          .single();

        return {
          comment: rowToComment(inserted as Record<string, unknown>, false),
          commentCount: Number(postAfter?.comment_count ?? 1),
        };
      }
    }
  }

  const store = loadStore();
  const post = store.posts.find((p) => p.id === input.postId);
  if (!post) throw new Error('Post not found.');

  if (comment.parentId) {
    const parentExists = store.comments.some(
      (c) => c.id === comment.parentId && c.postId === input.postId,
    );
    if (!parentExists) comment.parentId = null;
  }

  store.comments.push(comment);
  post.commentCount = store.comments.filter((c) => c.postId === post.id).length;
  post.updatedAt = now;
  saveStore(store);

  return {
    comment,
    commentCount: post.commentCount,
  };
}

export async function toggleCommentLike(input: {
  commentId: string;
  userId: string;
  accessToken?: string;
}): Promise<{ commentId: string; postId: string; upvotes: number; userLiked: boolean }> {
  const sb = getSupabaseClient(input.accessToken);
  if (sb) {
    const { data: commentRow } = await sb
      .from('community_comments')
      .select('id, post_id')
      .eq('id', input.commentId)
      .maybeSingle();

    if (commentRow) {
      const { data: existingLike } = await sb
        .from('community_comment_likes')
        .select('id')
        .eq('comment_id', input.commentId)
        .eq('user_id', input.userId)
        .maybeSingle();

      let userLiked = false;
      if (existingLike) {
        await sb.from('community_comment_likes').delete().eq('id', existingLike.id);
        userLiked = false;
      } else {
        await sb.from('community_comment_likes').insert({
          id: `clike-${crypto.randomUUID().slice(0, 12)}`,
          comment_id: input.commentId,
          user_id: input.userId,
          created_at: new Date().toISOString(),
        });
        userLiked = true;
      }

      const { data: refreshed } = await sb
        .from('community_comments')
        .select('id, post_id, upvotes')
        .eq('id', input.commentId)
        .single();

      if (refreshed) {
        return {
          commentId: String(refreshed.id),
          postId: String(refreshed.post_id),
          upvotes: Number(refreshed.upvotes ?? 0),
          userLiked,
        };
      }
    }
  }

  const store = loadStore();
  const comment = store.comments.find((c) => c.id === input.commentId);
  if (!comment) throw new Error('Comment not found.');

  const idx = store.commentLikes.findIndex(
    (l) => l.commentId === input.commentId && l.userId === input.userId,
  );
  let userLiked = false;
  if (idx >= 0) {
    store.commentLikes.splice(idx, 1);
    comment.upvotes = Math.max(0, comment.upvotes - 1);
    userLiked = false;
  } else {
    store.commentLikes.push({
      id: `clike-${crypto.randomUUID().slice(0, 12)}`,
      commentId: input.commentId,
      userId: input.userId,
      createdAt: new Date().toISOString(),
    });
    comment.upvotes += 1;
    userLiked = true;
  }

  saveStore(store);
  return {
    commentId: comment.id,
    postId: comment.postId,
    upvotes: comment.upvotes,
    userLiked,
  };
}

export async function reportPost(input: {
  postId: string;
  reporterUserId: string;
  reason: string;
  details?: string;
  accessToken?: string;
}): Promise<CommunityReport> {
  const report: CommunityReport = {
    id: `rep-${crypto.randomUUID().slice(0, 12)}`,
    postId: input.postId,
    reporterUserId: input.reporterUserId,
    reason: input.reason.trim(),
    details: (input.details || '').trim().slice(0, 500),
    createdAt: new Date().toISOString(),
  };

  const sb = getSupabaseClient(input.accessToken);
  if (sb) {
    const { data, error } = await sb
      .from('community_reports')
      .insert({
        id: report.id,
        post_id: report.postId,
        reporter_user_id: report.reporterUserId,
        reason: report.reason,
        details: report.details,
        created_at: report.createdAt,
      })
      .select('*')
      .single();

    if (!error && data) {
      return {
        id: String(data.id),
        postId: String(data.post_id),
        reporterUserId: String(data.reporter_user_id),
        reason: String(data.reason),
        details: String(data.details || ''),
        createdAt: String(data.created_at),
      };
    }
  }

  const store = loadStore();
  store.reports.push(report);
  saveStore(store);
  return report;
}

export function getConfinedCommunityImagePath(fileName: string): string {
  const safeBase = path.resolve(COMMUNITY_IMAGES_DIR);
  const resolved = path.resolve(safeBase, path.basename(fileName));
  if (!resolved.startsWith(safeBase + path.sep)) {
    throw new Error('Invalid image file path.');
  }
  return resolved;
}
