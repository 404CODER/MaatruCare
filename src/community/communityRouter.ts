import crypto from 'node:crypto';
import fs from 'node:fs';
import express, { type Request, type Response, type Router } from 'express';
import * as communityRepo from '../db/communityRepo.ts';
import { getSupabaseClient, isSupabasePublicStorageUrl } from '../db/supabase.ts';
import { type AuthRequest, requireAuth } from '../middleware/auth.ts';
import {
  COMMUNITY_CATEGORIES,
  type CommunityCategory,
  type CommunityRealtimeEvent,
  type CommunitySortOption,
} from '../shared/types/community.ts';

const COMMUNITY_BUCKET = 'community-images';
const VALID_CATEGORIES = new Set<string>(COMMUNITY_CATEGORIES);
const sseClients = new Set<Response>();

function broadcastCommunityEvent(event: CommunityRealtimeEvent): void {
  const payload = `data: ${JSON.stringify(event)}\n\n`;
  for (const client of sseClients) {
    try {
      client.write(payload);
    } catch {
      sseClients.delete(client);
    }
  }
}

async function resolveOptionalAuth(req: AuthRequest): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return;
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) return;
  const sb = getSupabaseClient();
  if (!sb) return;
  try {
    const { data } = await sb.auth.getUser(token);
    if (data?.user) {
      const meta = (data.user.user_metadata ?? {}) as Record<string, unknown>;
      const displayName =
        typeof meta.full_name === 'string' && meta.full_name.trim()
          ? meta.full_name.trim()
          : typeof meta.name === 'string' && meta.name.trim()
            ? meta.name.trim()
            : null;
      req.user = {
        uid: data.user.id,
        email: data.user.email || `${data.user.id}@users.local`,
        name: displayName,
      };
      req.accessToken = token;
    }
  } catch {
    // ignore invalid optional token on read routes
  }
}

function isValidCommunityImageUrl(raw: unknown): string | null {
  if (raw === null || raw === undefined) return null;
  const trimmed = String(raw).trim();
  if (!trimmed) return null;
  if (trimmed.includes('..') || trimmed.includes('\\')) return null;
  if (
    trimmed.startsWith('/api/community/images/') ||
    trimmed.startsWith('/src/assets/images/') ||
    isSupabasePublicStorageUrl(trimmed, COMMUNITY_BUCKET)
  ) {
    return trimmed;
  }
  return null;
}

function detectImageExtension(buf: Buffer): 'jpg' | 'png' | 'webp' | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return 'png';
  }
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }
  return null;
}

export function createCommunityRouter(): Router {
  const router = express.Router();

  // Real-time Server-Sent Events stream for instant multi-tab updates
  router.get('/stream', (req: Request, res: Response) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const hello: CommunityRealtimeEvent = {
      type: 'connected',
      timestamp: new Date().toISOString(),
    };
    res.write(`data: ${JSON.stringify(hello)}\n\n`);
    sseClients.add(res);

    const keepAlive = setInterval(() => {
      try {
        res.write(': keepalive\n\n');
      } catch {
        clearInterval(keepAlive);
        sseClients.delete(res);
      }
    }, 25_000);

    req.on('close', () => {
      clearInterval(keepAlive);
      sseClients.delete(res);
    });
  });

  // Check Supabase community table readiness
  router.get('/status', async (req: AuthRequest, res: Response) => {
    await resolveOptionalAuth(req);
    try {
      const status = await communityRepo.checkCommunitySupabaseTables(req.accessToken);
      res.json(status);
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Status check failed' });
    }
  });

  // Serve safely stored uploaded community post images
  router.get('/images/:fileName', (req: Request, res: Response) => {
    const safeName = String(req.params.fileName || '').replace(/[^a-zA-Z0-9._-]/g, '');
    if (!safeName) {
      res.status(404).end();
      return;
    }
    try {
      const filePath = communityRepo.getConfinedCommunityImagePath(safeName);
      if (!fs.existsSync(filePath)) {
        res.status(404).end();
        return;
      }
      const ext = safeName.split('.').pop()?.toLowerCase();
      const mime = ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';
      res.setHeader('Content-Type', mime);
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.sendFile(filePath);
    } catch {
      res.status(404).end();
    }
  });

  // List community posts (public demo posts visible to everyone; authenticated users see all)
  router.get('/posts', async (req: AuthRequest, res: Response) => {
    await resolveOptionalAuth(req);
    try {
      const sortRaw = typeof req.query.sort === 'string' ? req.query.sort : 'latest';
      const sort: CommunitySortOption =
        sortRaw === 'most_upvoted' || sortRaw === 'most_discussed' ? sortRaw : 'latest';

      const result = await communityRepo.listPosts({
        category: typeof req.query.category === 'string' ? req.query.category : undefined,
        search: typeof req.query.search === 'string' ? req.query.search : undefined,
        sort,
        viewerUid: req.user?.uid,
        accessToken: req.accessToken,
      });

      res.json(result);
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load community posts' });
    }
  });

  // Get single post with full comment thread
  router.get('/posts/:id', async (req: AuthRequest, res: Response) => {
    await resolveOptionalAuth(req);
    try {
      const detail = await communityRepo.getPostWithComments({
        postId: String(req.params.id),
        viewerUid: req.user?.uid,
        accessToken: req.accessToken,
      });
      if (!detail) {
        res.status(404).json({ error: 'Community post not found.' });
        return;
      }
      res.json(detail);
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load discussion' });
    }
  });

  // Upload optional post photo (authenticated users only)
  router.post('/upload-image', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const uid = req.user!.uid;
      const base64 = String(req.body?.base64 || '');
      if (!base64) {
        res.status(400).json({ error: 'Image data is required.' });
        return;
      }
      const cleaned = base64.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '');
      const buf = Buffer.from(cleaned, 'base64');
      if (buf.length === 0 || buf.length > 5 * 1024 * 1024) {
        res.status(400).json({ error: 'Image must be a valid JPG, PNG, or WebP file under 5 MB.' });
        return;
      }
      const ext = detectImageExtension(buf);
      if (!ext) {
        res.status(400).json({ error: 'Unsupported image format. Please upload a JPG, PNG, or WebP photo.' });
        return;
      }

      const sb = getSupabaseClient(req.accessToken);
      if (!sb || !req.accessToken) {
        res.status(503).json({ error: 'Authenticated Supabase Storage client is unavailable.' });
        return;
      }

      const contentType = ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';
      const storedName = `post-${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
      const storagePath = `${uid}/${storedName}`;

      const { error: uploadError } = await sb.storage
        .from(COMMUNITY_BUCKET)
        .upload(storagePath, buf, { contentType, upsert: false });

      if (uploadError) {
        const lower = (uploadError.message || '').toLowerCase();
        const isRls =
          lower.includes('row-level security') ||
          lower.includes('violates') ||
          lower.includes('403') ||
          lower.includes('unauthorized');
        res.status(isRls ? 403 : 502).json({
          error: isRls
            ? 'Image upload denied by Supabase Storage policy. Apply supabase/storage_and_shop_admin_rls.sql in Supabase SQL Editor.'
            : uploadError.message || 'Unable to upload community image.',
        });
        return;
      }

      const { data: publicData } = sb.storage.from(COMMUNITY_BUCKET).getPublicUrl(storagePath);
      const publicUrl = publicData?.publicUrl || '';
      if (!isSupabasePublicStorageUrl(publicUrl, COMMUNITY_BUCKET)) {
        res.status(502).json({ error: 'Unable to resolve public community image URL.' });
        return;
      }

      res.status(201).json({ url: publicUrl, path: storagePath, fileName: storedName });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Image upload failed' });
    }
  });

  // Delete an authenticated user's own uploaded community image (owner-folder RLS enforced)
  router.delete('/images/:fileName', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const uid = req.user!.uid;
      const safeName = String(req.params.fileName || '').trim();
      if (!/^post-[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp)$/.test(safeName)) {
        res.status(400).json({ error: 'Invalid image filename.' });
        return;
      }
      const sb = getSupabaseClient(req.accessToken);
      if (!sb || !req.accessToken) {
        res.status(503).json({ error: 'Authenticated Supabase Storage client is unavailable.' });
        return;
      }
      const storagePath = `${uid}/${safeName}`;
      const { error } = await sb.storage.from(COMMUNITY_BUCKET).remove([storagePath]);
      if (error) {
        const lower = (error.message || '').toLowerCase();
        const isRls =
          lower.includes('row-level security') ||
          lower.includes('403') ||
          lower.includes('unauthorized');
        res.status(isRls ? 403 : 502).json({
          error: isRls ? 'Forbidden: You may only delete your own uploaded images.' : error.message,
        });
        return;
      }
      res.json({ deleted: true, path: storagePath });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to delete image' });
    }
  });

  // Publish a new community post (authenticated users only)
  router.post('/posts', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const title = String(req.body?.title || '').trim();
      const content = String(req.body?.content || '').trim();
      const categoryRaw = String(req.body?.category || '').trim();
      const usernameRaw = String(req.body?.username || '').trim();

      if (title.length < 3 || title.length > 180) {
        res.status(400).json({ error: 'Post title must be between 3 and 180 characters.' });
        return;
      }
      if (content.length < 5 || content.length > 4000) {
        res.status(400).json({ error: 'Post description must be between 5 and 4000 characters.' });
        return;
      }
      if (!VALID_CATEGORIES.has(categoryRaw)) {
        res.status(400).json({ error: 'Please select a valid community category.' });
        return;
      }

      const imageUrl = isValidCommunityImageUrl(req.body?.imageUrl);
      const authorName =
        usernameRaw.slice(0, 60) ||
        req.user!.name ||
        req.user!.email.split('@')[0] ||
        'Expecting Mother';

      const post = await communityRepo.createPost({
        userId: req.user!.uid,
        username: authorName,
        avatarUrl: null,
        title,
        content,
        category: categoryRaw as CommunityCategory,
        imageUrl,
        accessToken: req.accessToken,
      });

      broadcastCommunityEvent({
        type: 'post:created',
        post: { ...post, userVote: undefined },
      });

      res.status(201).json({ post });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to publish post' });
    }
  });

  // Upvote / Downvote a post (authenticated users only)
  router.post('/posts/:id/vote', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const voteType = req.body?.voteType === 'down' ? 'down' : req.body?.voteType === 'up' ? 'up' : null;
      if (!voteType) {
        res.status(400).json({ error: 'voteType must be "up" or "down".' });
        return;
      }

      const updated = await communityRepo.voteOnPost({
        postId: String(req.params.id),
        userId: req.user!.uid,
        voteType,
        accessToken: req.accessToken,
      });

      broadcastCommunityEvent({
        type: 'post:updated',
        postId: updated.postId,
        upvotes: updated.upvotes,
        downvotes: updated.downvotes,
        commentCount: updated.commentCount,
      });

      res.json(updated);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to record vote' });
    }
  });

  // Add a comment or nested reply (authenticated users only)
  router.post('/posts/:id/comments', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const content = String(req.body?.content || '').trim();
      const parentId = req.body?.parentId ? String(req.body.parentId).trim() : null;
      const usernameRaw = String(req.body?.username || '').trim();

      if (content.length < 1 || content.length > 2000) {
        res.status(400).json({ error: 'Comment must be between 1 and 2000 characters.' });
        return;
      }

      const authorName =
        usernameRaw.slice(0, 60) ||
        req.user!.name ||
        req.user!.email.split('@')[0] ||
        'Mother';

      const result = await communityRepo.addComment({
        postId: String(req.params.id),
        parentId,
        userId: req.user!.uid,
        username: authorName,
        avatarUrl: null,
        content,
        accessToken: req.accessToken,
      });

      broadcastCommunityEvent({
        type: 'comment:created',
        comment: { ...result.comment, userLiked: undefined },
        commentCount: result.commentCount,
      });

      res.status(201).json(result);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to post comment' });
    }
  });

  // Like / upvote a helpful comment (authenticated users only)
  router.post('/comments/:id/like', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const result = await communityRepo.toggleCommentLike({
        commentId: String(req.params.id),
        userId: req.user!.uid,
        accessToken: req.accessToken,
      });

      broadcastCommunityEvent({
        type: 'comment:liked',
        commentId: result.commentId,
        postId: result.postId,
        upvotes: result.upvotes,
      });

      res.json(result);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to update comment like' });
    }
  });

  // Report an inappropriate or unsafe post (authenticated users only)
  router.post('/posts/:id/report', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const reason = String(req.body?.reason || '').trim();
      const details = String(req.body?.details || '').trim();
      if (!reason) {
        res.status(400).json({ error: 'Please select a reason for reporting this post.' });
        return;
      }

      const report = await communityRepo.reportPost({
        postId: String(req.params.id),
        reporterUserId: req.user!.uid,
        reason,
        details,
        accessToken: req.accessToken,
      });

      res.status(201).json({ ok: true, report });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to submit report' });
    }
  });

  router.use((_req: Request, res: Response) => {
    res.status(404).json({ error: 'Community endpoint not found.' });
  });

  return router;
}
