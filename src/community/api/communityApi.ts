import { getAuthHeaders } from '@/lib/authToken';
import type {
  CommunityCategory,
  CommunityComment,
  CommunityPost,
  CommunitySortOption,
  CommunityVoteType,
} from '@/shared/types/community';

async function parseJson<T>(res: Response): Promise<T> {
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const communityApi = {
  async listPosts(params: {
    category?: string;
    search?: string;
    sort?: CommunitySortOption;
  }): Promise<{ posts: CommunityPost[]; totalCount: number; source: 'supabase' | 'local' }> {
    const query = new URLSearchParams();
    if (params.category && params.category !== 'All Posts') query.set('category', params.category);
    if (params.search?.trim()) query.set('search', params.search.trim());
    if (params.sort) query.set('sort', params.sort);

    const headers = await getAuthHeaders();
    const res = await fetch(`/api/community/posts?${query.toString()}`, { headers });
    return parseJson(res);
  },

  async getPostDetail(postId: string): Promise<{ post: CommunityPost; comments: CommunityComment[] }> {
    const headers = await getAuthHeaders();
    const res = await fetch(`/api/community/posts/${encodeURIComponent(postId)}`, { headers });
    return parseJson(res);
  },

  async uploadImage(
    fileName: string,
    base64: string,
  ): Promise<{ url: string; fileName?: string; path?: string }> {
    const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
    const res = await fetch('/api/community/upload-image', {
      method: 'POST',
      headers,
      body: JSON.stringify({ fileName, base64 }),
    });
    return parseJson(res);
  },

  async deleteImage(fileName: string): Promise<{ deleted: boolean }> {
    const headers = await getAuthHeaders();
    const res = await fetch(`/api/community/images/${encodeURIComponent(fileName)}`, {
      method: 'DELETE',
      headers,
    });
    return parseJson(res);
  },

  async createPost(input: {
    title: string;
    content: string;
    category: CommunityCategory;
    imageUrl?: string | null;
    username?: string;
  }): Promise<{ post: CommunityPost }> {
    const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
    const res = await fetch('/api/community/posts', {
      method: 'POST',
      headers,
      body: JSON.stringify(input),
    });
    return parseJson(res);
  },

  async voteOnPost(
    postId: string,
    voteType: CommunityVoteType,
  ): Promise<{
    postId: string;
    upvotes: number;
    downvotes: number;
    commentCount: number;
    userVote: CommunityVoteType | null;
  }> {
    const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
    const res = await fetch(`/api/community/posts/${encodeURIComponent(postId)}/vote`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ voteType }),
    });
    return parseJson(res);
  },

  async addComment(input: {
    postId: string;
    content: string;
    parentId?: string | null;
    username?: string;
  }): Promise<{ comment: CommunityComment; commentCount: number }> {
    const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
    const res = await fetch(`/api/community/posts/${encodeURIComponent(input.postId)}/comments`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        content: input.content,
        parentId: input.parentId ?? null,
        username: input.username,
      }),
    });
    return parseJson(res);
  },

  async toggleCommentLike(commentId: string): Promise<{
    commentId: string;
    postId: string;
    upvotes: number;
    userLiked: boolean;
  }> {
    const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
    const res = await fetch(`/api/community/comments/${encodeURIComponent(commentId)}/like`, {
      method: 'POST',
      headers,
    });
    return parseJson(res);
  },

  async reportPost(input: {
    postId: string;
    reason: string;
    details?: string;
  }): Promise<{ ok: boolean }> {
    const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
    const res = await fetch(`/api/community/posts/${encodeURIComponent(input.postId)}/report`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ reason: input.reason, details: input.details }),
    });
    return parseJson(res);
  },
};
