import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Flame,
  HeartHandshake,
  MessageCircle,
  Plus,
  Search,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  X,
} from 'lucide-react';
import { useAuth } from '@/auth/AuthContext';
import { supabaseClient } from '@/lib/supabaseClient';
import {
  COMMUNITY_CATEGORIES,
  type CommunityCategory,
  type CommunityComment,
  type CommunityPost,
  type CommunityRealtimeEvent,
  type CommunitySortOption,
  type CommunityVoteType,
} from '@/shared/types/community';
import { communityApi } from './api/communityApi';
import { CreatePostModal } from './components/CreatePostModal';
import { PostCard } from './components/PostCard';
import { PostDetailView } from './components/PostDetailView';
import { ReportPostModal } from './components/ReportPostModal';

const CATEGORY_TABS: Array<'All Posts' | CommunityCategory> = [
  'All Posts',
  ...COMMUNITY_CATEGORIES,
];

const SORT_OPTIONS: Array<{
  value: CommunitySortOption;
  label: string;
  icon: typeof Sparkles;
}> = [
  { value: 'latest', label: 'Latest', icon: Sparkles },
  { value: 'most_upvoted', label: 'Most Upvoted', icon: TrendingUp },
  { value: 'most_discussed', label: 'Most Discussed', icon: Flame },
];

export const CommunityView: React.FC = () => {
  const { session } = useAuth();
  const currentUsername = session?.name || 'Expecting Mother';

  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedCategory, setSelectedCategory] = useState<'All Posts' | CommunityCategory>('All Posts');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortOption, setSortOption] = useState<CommunitySortOption>('latest');

  const [activePost, setActivePost] = useState<CommunityPost | null>(null);
  const [activeComments, setActiveComments] = useState<CommunityComment[]>([]);
  const [loadingComments, setLoadingComments] = useState<boolean>(false);

  const [createOpen, setCreateOpen] = useState<boolean>(false);
  const [reportTarget, setReportTarget] = useState<CommunityPost | null>(null);
  const [votingIds, setVotingIds] = useState<Record<string, boolean>>({});
  const [toast, setToast] = useState<{ text: string; tone: 'success' | 'info' | 'error' } | null>(null);

  const activePostIdRef = useRef<string | null>(null);
  activePostIdRef.current = activePost?.id ?? null;

  const showToast = useCallback((text: string, tone: 'success' | 'info' | 'error' = 'success') => {
    setToast({ text, tone });
    window.setTimeout(() => {
      setToast((curr) => (curr?.text === text ? null : curr));
    }, 3600);
  }, []);

  const loadFeed = useCallback(async () => {
    setError(null);
    try {
      const res = await communityApi.listPosts({
        category: selectedCategory,
        search: searchQuery,
        sort: sortOption,
      });
      setPosts(res.posts);
      setTotalCount(res.totalCount);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load community posts.');
    } finally {
      setLoading(false);
    }
  }, [selectedCategory, searchQuery, sortOption]);

  useEffect(() => {
    setLoading(true);
    const timer = window.setTimeout(() => {
      void loadFeed();
    }, 120);
    return () => window.clearTimeout(timer);
  }, [loadFeed]);

  useEffect(() => {
    const sharedPostId = new URLSearchParams(window.location.search).get('post');
    if (!sharedPostId) return;
    setLoadingComments(true);
    void communityApi
      .getPostDetail(sharedPostId)
      .then((detail) => {
        setActivePost(detail.post);
        setActiveComments(detail.comments);
      })
      .catch(() => {
        // ignore invalid shared post id
      })
      .finally(() => {
        setLoadingComments(false);
      });
  }, []);

  // Real-time subscription: Server-Sent Events (/api/community/stream) + Supabase Realtime
  useEffect(() => {
    let closed = false;
    const eventSource = new EventSource('/api/community/stream');

    eventSource.onmessage = (msg) => {
      if (closed) return;
      try {
        const evt = JSON.parse(msg.data) as CommunityRealtimeEvent;
        if (evt.type === 'post:created') {
          setPosts((prev) => {
            if (prev.some((p) => p.id === evt.post.id)) return prev;
            const matchesCat =
              selectedCategory === 'All Posts' || evt.post.category === selectedCategory;
            if (!matchesCat) return prev;
            return [evt.post, ...prev];
          });
          setTotalCount((c) => c + 1);
        } else if (evt.type === 'post:updated') {
          setPosts((prev) =>
            prev.map((p) =>
              p.id === evt.postId
                ? {
                    ...p,
                    upvotes: evt.upvotes,
                    downvotes: evt.downvotes,
                    commentCount: evt.commentCount,
                  }
                : p,
            ),
          );
          setActivePost((curr) =>
            curr && curr.id === evt.postId
              ? {
                  ...curr,
                  upvotes: evt.upvotes,
                  downvotes: evt.downvotes,
                  commentCount: evt.commentCount,
                }
              : curr,
          );
        } else if (evt.type === 'comment:created') {
          setPosts((prev) =>
            prev.map((p) =>
              p.id === evt.comment.postId ? { ...p, commentCount: evt.commentCount } : p,
            ),
          );
          setActivePost((curr) =>
            curr && curr.id === evt.comment.postId
              ? { ...curr, commentCount: evt.commentCount }
              : curr,
          );
          if (activePostIdRef.current === evt.comment.postId) {
            setActiveComments((prev) =>
              prev.some((c) => c.id === evt.comment.id) ? prev : [...prev, evt.comment],
            );
          }
        } else if (evt.type === 'comment:liked') {
          if (activePostIdRef.current === evt.postId) {
            setActiveComments((prev) =>
              prev.map((c) =>
                c.id === evt.commentId ? { ...c, upvotes: evt.upvotes } : c,
              ),
            );
          }
        }
      } catch {
        // ignore malformed stream frame
      }
    };

    const sbChannel = supabaseClient
      .channel('pregnancy-community-live')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'community_posts' },
        () => {
          void loadFeed();
        },
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'community_posts' },
        (payload) => {
          const row = payload.new as Record<string, unknown>;
          const id = String(row.id || '');
          if (!id) return;
          setPosts((prev) =>
            prev.map((p) =>
              p.id === id
                ? {
                    ...p,
                    upvotes: Number(row.upvotes ?? p.upvotes),
                    downvotes: Number(row.downvotes ?? p.downvotes),
                    commentCount: Number(row.comment_count ?? p.commentCount),
                  }
                : p,
            ),
          );
        },
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'community_comments' },
        (payload) => {
          const row = payload.new as Record<string, unknown>;
          const postId = String(row.post_id || '');
          if (postId && activePostIdRef.current === postId) {
            void communityApi.getPostDetail(postId).then((detail) => {
              setActivePost(detail.post);
              setActiveComments(detail.comments);
            });
          }
        },
      )
      .subscribe();

    return () => {
      closed = true;
      eventSource.close();
      void supabaseClient.removeChannel(sbChannel);
    };
  }, [loadFeed, selectedCategory]);

  const openThread = async (post: CommunityPost) => {
    setActivePost(post);
    setLoadingComments(true);
    try {
      const detail = await communityApi.getPostDetail(post.id);
      setActivePost(detail.post);
      setActiveComments(detail.comments);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to load thread', 'error');
    } finally {
      setLoadingComments(false);
    }
  };

  const handleVote = async (postId: string, voteType: CommunityVoteType) => {
    if (!session) {
      showToast('Please sign in to vote on community posts.', 'info');
      return;
    }
    setVotingIds((prev) => ({ ...prev, [postId]: true }));
    try {
      const res = await communityApi.voteOnPost(postId, voteType);
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? {
                ...p,
                upvotes: res.upvotes,
                downvotes: res.downvotes,
                commentCount: res.commentCount,
                userVote: res.userVote,
              }
            : p,
        ),
      );
      setActivePost((curr) =>
        curr && curr.id === postId
          ? {
              ...curr,
              upvotes: res.upvotes,
              downvotes: res.downvotes,
              commentCount: res.commentCount,
              userVote: res.userVote,
            }
          : curr,
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save vote', 'error');
    } finally {
      setVotingIds((prev) => ({ ...prev, [postId]: false }));
    }
  };

  const handleShare = async (post: CommunityPost) => {
    const shareUrl = `${window.location.origin}/patient/community?post=${encodeURIComponent(post.id)}`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: post.title,
          text: `${post.title} — Maathru Care Pregnancy Community`,
          url: shareUrl,
        });
        return;
      }
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(`${post.title}\n${shareUrl}`);
        showToast('Post link copied to share with another mother.', 'info');
        return;
      }
    } catch {
      // ignore user-cancelled share dialog
    }
    showToast('Ready to share this discussion!', 'info');
  };

  const handlePublished = (created: CommunityPost) => {
    setPosts((prev) => {
      if (prev.some((p) => p.id === created.id)) return prev;
      if (selectedCategory !== 'All Posts' && created.category !== selectedCategory) {
        return prev;
      }
      return [created, ...prev];
    });
    setTotalCount((prev) => prev + 1);
    if (selectedCategory !== 'All Posts' && created.category !== selectedCategory) {
      setSelectedCategory('All Posts');
    }
    showToast('Your post is live in the Pregnancy Community!', 'success');
  };

  const handleSubmitComment = async (content: string, parentId?: string | null) => {
    if (!activePost) return;
    const res = await communityApi.addComment({
      postId: activePost.id,
      content,
      parentId,
      username: currentUsername,
    });
    setActiveComments((prev) =>
      prev.some((c) => c.id === res.comment.id) ? prev : [...prev, res.comment],
    );
    setActivePost((curr) =>
      curr ? { ...curr, commentCount: res.commentCount } : curr,
    );
    setPosts((prev) =>
      prev.map((p) =>
        p.id === activePost.id ? { ...p, commentCount: res.commentCount } : p,
      ),
    );
    showToast(parentId ? 'Reply posted!' : 'Comment added!', 'success');
  };

  const handleToggleCommentLike = async (commentId: string) => {
    try {
      const res = await communityApi.toggleCommentLike(commentId);
      setActiveComments((prev) =>
        prev.map((c) =>
          c.id === commentId
            ? { ...c, upvotes: res.upvotes, userLiked: res.userLiked }
            : c,
        ),
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not update like', 'error');
    }
  };

  const sortedDisplayPosts = useMemo(() => {
    const copy = [...posts];
    copy.sort((a, b) => {
      if (sortOption === 'most_upvoted') {
        const diff = b.upvotes - b.downvotes - (a.upvotes - a.downvotes);
        return diff || b.createdAt.localeCompare(a.createdAt);
      }
      if (sortOption === 'most_discussed') {
        return b.commentCount - a.commentCount || b.createdAt.localeCompare(a.createdAt);
      }
      return b.createdAt.localeCompare(a.createdAt);
    });
    return copy;
  }, [posts, sortOption]);

  return (
    <div className="space-y-6 mhc-fade-up">
      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-20 md:bottom-6 right-4 z-50 rounded-2xl px-4 py-3 text-sm font-semibold shadow-[var(--shadow-lg)] border flex items-center gap-3 max-w-sm ${
            toast.tone === 'error'
              ? 'bg-[#FDECEA] text-[#912018] border-[#F4B4AE]'
              : toast.tone === 'info'
                ? 'bg-[#F3EFFA] text-[#4A3768] border-[#DDD2F2]'
                : 'bg-[#E8F5EE] text-[#16603B] border-[#A6D9BC]'
          }`}
        >
          <span>{toast.text}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss message"
            className="opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {activePost ? (
        <PostDetailView
          post={activePost}
          comments={activeComments}
          loadingComments={loadingComments}
          currentUsername={currentUsername}
          onBack={() => setActivePost(null)}
          onVote={(id, type) => void handleVote(id, type)}
          onShare={(p) => void handleShare(p)}
          onReport={(p) => setReportTarget(p)}
          onSubmitComment={handleSubmitComment}
          onToggleCommentLike={(cid) => void handleToggleCommentLike(cid)}
        />
      ) : (
        <>
          {/* Hero Header — Soft Pink, Lavender, Cream Palette */}
          <section className="rounded-3xl bg-gradient-to-br from-[#FBF2F5] via-[#FDFBFA] to-[#F3EFFA] border border-[#EDC3D1] p-6 sm:p-8 shadow-[var(--shadow-sm)] space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
              <div className="space-y-2 max-w-2xl">
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1F1A18] text-balance">
                  Pregnancy Community ❤️
                </h1>
                <p className="text-sm sm:text-base text-[#5E544F] leading-relaxed">
                  A safe space to share, connect, learn and support each other throughout your motherhood journey.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setCreateOpen(true)}
                  className="mhc-btn-primary min-h-[44px] px-5 py-2.5 text-sm inline-flex items-center gap-2 whitespace-nowrap cursor-pointer shadow-[var(--shadow-xs)]"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Create a Post</span>
                </button>
              </div>
            </div>

            {/* Welcome Banner */}
            <div className="rounded-2xl bg-white/90 border border-[#E7E0DC] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#F6E1E8] text-[#902C4E] flex items-center justify-center shrink-0">
                  <HeartHandshake className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="space-y-0.5">
                  <p className="text-sm font-bold text-[#1F1A18]">
                    Welcome, {currentUsername} — your voice matters here
                  </p>
                  <p className="text-xs text-[#5E544F]">
                    Ask questions about your trimester, share comforting tips that helped you, or cheer on another expecting mom today.
                  </p>
                </div>
              </div>
              <span className="text-xs font-extrabold text-[#6E4E9E] tabular-nums shrink-0 whitespace-nowrap">
                {totalCount} {totalCount === 1 ? 'community post' : 'community posts'}
              </span>
            </div>

            {/* Search & Sort Row */}
            <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
              <div className="relative flex-1">
                <Search
                  className="w-4 h-4 text-[#756A64] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  aria-label="Search community posts"
                  placeholder="Search questions, morning sickness, baby prep, or moms..."
                  className="mhc-input w-full pl-10 pr-9 py-2.5 text-sm bg-white"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#756A64] hover:text-[#1F1A18] cursor-pointer"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
              </div>

              <div
                role="group"
                aria-label="Sort community posts"
                className="inline-flex items-center p-1 rounded-xl bg-white border border-[#E7E0DC] gap-1 shrink-0 overflow-x-auto"
              >
                {SORT_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const active = sortOption === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setSortOption(opt.value)}
                      className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#902C4E] text-white'
                          : 'text-[#5E544F] hover:bg-[#FAF7F5] hover:text-[#1F1A18]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Category Filter Bar */}
          <nav
            aria-label="Community categories"
            className="flex items-center gap-2 overflow-x-auto pb-1"
          >
            {CATEGORY_TABS.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedCategory(cat)}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-xl border text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#F6E1E8] border-[#902C4E] text-[#7A2442]'
                      : 'bg-white border-[#E7E0DC] text-[#5E544F] hover:bg-[#FBF2F5] hover:text-[#1F1A18]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </nav>

          {/* Main Reddit-Style Two-Column Workspace */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Feed Column */}
            <div className="lg:col-span-8 space-y-4">
              {error && (
                <div
                  role="alert"
                  className="rounded-2xl bg-[#FDECEA] border border-[#F4B4AE] p-4 flex items-center justify-between gap-3 text-sm text-[#912018]"
                >
                  <span>{error}</span>
                  <button
                    type="button"
                    onClick={() => void loadFeed()}
                    className="mhc-btn-secondary px-3 py-1.5 text-xs cursor-pointer"
                  >
                    Retry
                  </button>
                </div>
              )}

              {loading ? (
                <div className="space-y-4" aria-label="Loading community posts">
                  {[1, 2, 3].map((idx) => (
                    <div
                      key={idx}
                      className="bg-white rounded-2xl border border-[#E7E0DC] p-5 flex gap-4 animate-pulse"
                    >
                      <div className="w-10 h-24 rounded-xl bg-[#F3EEEB]" />
                      <div className="flex-1 space-y-3">
                        <div className="h-4 w-48 rounded bg-[#F3EEEB]" />
                        <div className="h-5 w-3/4 rounded bg-[#F3EEEB]" />
                        <div className="h-12 w-full rounded bg-[#F3EEEB]" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : sortedDisplayPosts.length === 0 ? (
                <div className="bg-white rounded-2xl border border-[#E7E0DC] p-8 sm:p-10 text-center space-y-4">
                  <div className="w-12 h-12 rounded-2xl bg-[#F3EFFA] text-[#6E4E9E] flex items-center justify-center mx-auto">
                    <MessageCircle className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <div className="space-y-1">
                    <h2 className="text-lg font-extrabold text-[#1F1A18]">
                      No posts match this filter yet
                    </h2>
                    <p className="text-sm text-[#5E544F] max-w-md mx-auto">
                      Start a supportive conversation in{' '}
                      <span className="font-semibold text-[#902C4E]">
                        {selectedCategory}
                      </span>{' '}
                      or reset your search filters to view all discussions.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    {(selectedCategory !== 'All Posts' || searchQuery) && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCategory('All Posts');
                          setSearchQuery('');
                        }}
                        className="mhc-btn-secondary min-h-[40px] px-4 py-2 text-sm cursor-pointer"
                      >
                        Show All Posts
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setCreateOpen(true)}
                      className="mhc-btn-primary min-h-[40px] px-5 py-2 text-sm inline-flex items-center gap-2 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" aria-hidden="true" />
                      <span>Create First Post</span>
                    </button>
                  </div>
                </div>
              ) : (
                sortedDisplayPosts.map((post) => (
                  <PostCard
                    key={post.id}
                    post={post}
                    voting={Boolean(votingIds[post.id])}
                    onOpenThread={(p) => void openThread(p)}
                    onVote={(id, type) => void handleVote(id, type)}
                    onShare={(p) => void handleShare(p)}
                    onReport={(p) => setReportTarget(p)}
                    onSelectCategory={(cat) => setSelectedCategory(cat as CommunityCategory)}
                  />
                ))
              )}
            </div>

            {/* Right Sidebar — Guidelines, Medical Disclaimer & Quick Prompt */}
            <aside className="lg:col-span-4 space-y-4">
              <div className="bg-white rounded-2xl border border-[#E7E0DC] p-5 space-y-3 shadow-[var(--shadow-xs)]">
                <h2 className="text-base font-extrabold text-[#1F1A18]">
                  Share Your Journey
                </h2>
                <p className="text-xs sm:text-sm text-[#5E544F] leading-relaxed">
                  Whether you are navigating week 8 fatigue or packing your third-trimester hospital bag, another mother has been right where you are.
                </p>
                <button
                  type="button"
                  onClick={() => setCreateOpen(true)}
                  className="mhc-btn-primary w-full min-h-[42px] px-4 py-2 text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Create a Post</span>
                </button>
              </div>

              <div className="rounded-2xl bg-[#FBF2F5] border border-[#EDC3D1] p-5 space-y-2.5">
                <div className="flex items-center gap-2 text-sm font-extrabold text-[#7A2442]">
                  <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Health &amp; Safety Notice</span>
                </div>
                <p className="text-xs sm:text-sm text-[#4A1528] leading-relaxed">
                  Community posts reflect personal experiences, not professional medical advice. Always consult qualified healthcare professionals—such as your OB/GYN, midwife, or ASHA doctor—for symptoms, medications, or medical concerns.
                </p>
              </div>

              <div className="rounded-2xl bg-[#F3EFFA] border border-[#DDD2F2] p-5 space-y-2.5">
                <h3 className="text-sm font-extrabold text-[#4A3768]">
                  Community Kindness Guidelines
                </h3>
                <ul className="text-xs text-[#4A3768] space-y-1.5 leading-relaxed list-disc pl-4">
                  <li>Speak with empathy—every pregnancy journey is unique.</li>
                  <li>Share comfort tips rather than prescribing medicines or dosages.</li>
                  <li>Use the Report button on any post that feels unsafe or misleading.</li>
                </ul>
              </div>
            </aside>
          </div>
        </>
      )}

      <CreatePostModal
        open={createOpen}
        authorName={currentUsername}
        defaultCategory={
          selectedCategory === 'All Posts' ? 'First Trimester' : selectedCategory
        }
        onClose={() => setCreateOpen(false)}
        onPublished={handlePublished}
      />

      <ReportPostModal
        postId={reportTarget?.id ?? null}
        postTitle={reportTarget?.title ?? ''}
        onClose={() => setReportTarget(null)}
        onSubmitted={() =>
          showToast('Report submitted. Thank you for helping keep this community safe.', 'info')
        }
      />
    </div>
  );
};
