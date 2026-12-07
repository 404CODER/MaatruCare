import React, { useMemo, useState } from 'react';
import {
  ArrowBigDown,
  ArrowBigUp,
  ArrowLeft,
  CornerDownRight,
  Flag,
  Heart,
  Loader2,
  MessageSquare,
  Send,
  Share2,
  ShieldAlert,
} from 'lucide-react';
import type {
  CommunityComment,
  CommunityPost,
  CommunityVoteType,
} from '@/shared/types/community';
import {
  CommunityAvatar,
  CommunityPostImage,
  formatRelativeTime,
} from '../utils/communityImages';

interface PostDetailViewProps {
  post: CommunityPost;
  comments: CommunityComment[];
  loadingComments: boolean;
  currentUsername: string;
  onBack: () => void;
  onVote: (postId: string, voteType: CommunityVoteType) => void;
  onShare: (post: CommunityPost) => void;
  onReport: (post: CommunityPost) => void;
  onSubmitComment: (content: string, parentId?: string | null) => Promise<void>;
  onToggleCommentLike: (commentId: string) => void;
}

interface CommentNode extends CommunityComment {
  replies: CommentNode[];
}

function buildCommentTree(flat: CommunityComment[]): CommentNode[] {
  const byId = new Map<string, CommentNode>();
  const roots: CommentNode[] = [];

  for (const c of flat) {
    byId.set(c.id, { ...c, replies: [] });
  }
  for (const node of byId.values()) {
    if (node.parentId && byId.has(node.parentId)) {
      byId.get(node.parentId)!.replies.push(node);
    } else {
      roots.push(node);
    }
  }
  return roots;
}

export const PostDetailView: React.FC<PostDetailViewProps> = ({
  post,
  comments,
  loadingComments,
  currentUsername,
  onBack,
  onVote,
  onShare,
  onReport,
  onSubmitComment,
  onToggleCommentLike,
}) => {
  const [commentText, setCommentText] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [commentError, setCommentError] = useState<string | null>(null);

  const [replyingToId, setReplyingToId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [submittingReply, setSubmittingReply] = useState(false);

  const commentTree = useMemo(() => buildCommentTree(comments), [comments]);

  const netScore = post.upvotes - post.downvotes;
  const upActive = post.userVote === 'up';
  const downActive = post.userVote === 'down';

  const handleMainComment = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = commentText.trim();
    if (!trimmed) return;
    setCommentError(null);
    setSubmittingComment(true);
    try {
      await onSubmitComment(trimmed, null);
      setCommentText('');
    } catch (err) {
      setCommentError(err instanceof Error ? err.message : 'Unable to add comment.');
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleReplySubmit = async (e: React.FormEvent, parentId: string) => {
    e.preventDefault();
    const trimmed = replyText.trim();
    if (!trimmed) return;
    setCommentError(null);
    setSubmittingReply(true);
    try {
      await onSubmitComment(trimmed, parentId);
      setReplyText('');
      setReplyingToId(null);
    } catch (err) {
      setCommentError(err instanceof Error ? err.message : 'Unable to post reply.');
    } finally {
      setSubmittingReply(false);
    }
  };

  const renderCommentNode = (node: CommentNode, depth = 0) => {
    const isReplyingHere = replyingToId === node.id;
    return (
      <div
        key={node.id}
        className={depth > 0 ? 'ml-4 sm:ml-8 pl-3.5 sm:pl-4 border-l border-[#E7E0DC] mt-3' : 'pt-4 first:pt-0'}
      >
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#5E544F]">
            <CommunityAvatar src={node.avatarUrl} username={node.username} size="sm" />
            <span className="font-bold text-[#1F1A18]">{node.username}</span>
            <span aria-hidden="true" className="text-[#A89D97]">
              ·
            </span>
            <time dateTime={node.createdAt}>{formatRelativeTime(node.createdAt)}</time>
          </div>

          <p className="text-sm text-[#1F1A18] leading-relaxed pl-9">
            {node.content}
          </p>

          <div className="flex items-center gap-2 pl-9">
            <button
              type="button"
              onClick={() => onToggleCommentLike(node.id)}
              aria-pressed={Boolean(node.userLiked)}
              className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                node.userLiked
                  ? 'bg-[#F6E1E8] text-[#902C4E]'
                  : 'bg-[#FAF7F5] text-[#5E544F] hover:bg-[#FBF2F5] hover:text-[#902C4E]'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${node.userLiked ? 'fill-current' : ''}`} aria-hidden="true" />
              <span className="tabular-nums">{node.upvotes}</span>
              <span>Helpful</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setReplyingToId(isReplyingHere ? null : node.id);
                setReplyText('');
              }}
              className="min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-bold bg-[#FAF7F5] text-[#5E544F] hover:bg-[#F3EFFA] hover:text-[#5B3E8C] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <CornerDownRight className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isReplyingHere ? 'Cancel' : 'Reply'}</span>
            </button>
          </div>

          {isReplyingHere && (
            <form
              onSubmit={(e) => void handleReplySubmit(e, node.id)}
              className="pl-9 pt-2 flex flex-col sm:flex-row gap-2"
            >
              <input
                type="text"
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                maxLength={2000}
                placeholder={`Reply to ${node.username}...`}
                className="mhc-input flex-1 px-3 py-2 text-sm"
                autoFocus
              />
              <button
                type="submit"
                disabled={submittingReply || !replyText.trim()}
                className="mhc-btn-primary min-h-[38px] px-4 py-1.5 text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
              >
                {submittingReply ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Send className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>Reply</span>
              </button>
            </form>
          )}
        </div>

        {node.replies.length > 0 && (
          <div className="space-y-2">
            {node.replies.map((reply) => renderCommentNode(reply, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-5 mhc-fade-up">
      <div>
        <button
          type="button"
          onClick={onBack}
          className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[#E7E0DC] bg-white hover:bg-[#FBF2F5] hover:border-[#EDC3D1] text-sm font-bold text-[#1F1A18] inline-flex items-center gap-2 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 text-[#902C4E]" aria-hidden="true" />
          <span>Back to Community</span>
        </button>
      </div>

      {/* Main Post Thread Header Card */}
      <article className="bg-white rounded-2xl border border-[#E7E0DC] shadow-[var(--shadow-sm)] overflow-hidden">
        <div className="flex items-stretch">
          <div className="w-12 sm:w-14 shrink-0 bg-[#FDF7F9] border-r border-[#F3EEEB] py-4 flex flex-col items-center gap-1">
            <button
              type="button"
              aria-label="Upvote post"
              aria-pressed={upActive}
              onClick={() => onVote(post.id, 'up')}
              className={`min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                upActive
                  ? 'bg-[#902C4E] text-white'
                  : 'text-[#5E544F] hover:bg-[#F6E1E8] hover:text-[#902C4E]'
              }`}
            >
              <ArrowBigUp className={`w-5 h-5 ${upActive ? 'fill-current' : ''}`} aria-hidden="true" />
            </button>

            <span className="text-sm font-extrabold tabular-nums text-[#1F1A18]">
              {netScore}
            </span>

            <button
              type="button"
              aria-label="Downvote post"
              aria-pressed={downActive}
              onClick={() => onVote(post.id, 'down')}
              className={`min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                downActive
                  ? 'bg-[#5B3E8C] text-white'
                  : 'text-[#5E544F] hover:bg-[#EDE6FA] hover:text-[#5B3E8C]'
              }`}
            >
              <ArrowBigDown className={`w-5 h-5 ${downActive ? 'fill-current' : ''}`} aria-hidden="true" />
            </button>
          </div>

          <div className="flex-1 min-w-0 p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-[#5E544F]">
              <CommunityAvatar src={post.avatarUrl} username={post.username} />
              <span className="font-bold text-[#1F1A18]">{post.username}</span>
              <span aria-hidden="true" className="text-[#A89D97]">
                ·
              </span>
              <time dateTime={post.createdAt}>{formatRelativeTime(post.createdAt)}</time>
              <span aria-hidden="true" className="text-[#A89D97]">
                ·
              </span>
              <span className="font-bold text-[#6E4E9E]">{post.category}</span>
            </div>

            <h1 className="text-xl sm:text-2xl font-extrabold text-[#1F1A18] leading-snug text-balance">
              {post.title}
            </h1>

            <p className="text-sm sm:text-base text-[#3A3330] leading-relaxed whitespace-pre-line">
              {post.content}
            </p>

            {post.imageUrl && <CommunityPostImage src={post.imageUrl} alt={post.title} />}

            <div className="pt-2 border-t border-[#F3EEEB] flex flex-wrap items-center gap-3 text-xs font-bold text-[#5E544F]">
              <span className="inline-flex items-center gap-1.5 text-[#1F1A18]">
                <MessageSquare className="w-4 h-4 text-[#902C4E]" aria-hidden="true" />
                <span className="tabular-nums">
                  {post.commentCount} {post.commentCount === 1 ? 'Comment' : 'Comments'}
                </span>
              </span>

              <button
                type="button"
                onClick={() => onShare(post)}
                className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#FAF7F5] hover:bg-[#F3EFFA] hover:text-[#5B3E8C] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Share2 className="w-4 h-4" aria-hidden="true" />
                <span>Share</span>
              </button>

              <button
                type="button"
                onClick={() => onReport(post)}
                className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#FAF7F5] hover:bg-[#FDECEA] hover:text-[#B42318] inline-flex items-center gap-1.5 transition-colors cursor-pointer ml-auto"
              >
                <Flag className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Report</span>
              </button>
            </div>
          </div>
        </div>
      </article>

      {/* Safety Disclaimer Reminder */}
      <div className="rounded-xl bg-[#FBF2F5] border border-[#EDC3D1] px-4 py-3 flex items-start gap-2.5 text-xs sm:text-sm text-[#631D36]">
        <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-[#902C4E]" aria-hidden="true" />
        <p>
          Community replies share personal pregnancy experiences and peer encouragement—not professional medical advice. Always consult your doctor or midwife for clinical concerns.
        </p>
      </div>

      {/* Add Comment + Live Nested Discussion */}
      <section aria-label="Comments and replies" className="bg-white rounded-2xl border border-[#E7E0DC] p-5 sm:p-6 space-y-5 shadow-[var(--shadow-xs)]">
        <form onSubmit={(e) => void handleMainComment(e)} className="space-y-3">
          <label htmlFor="community-new-comment" className="block text-sm font-bold text-[#1F1A18]">
            Join the conversation as <span className="text-[#902C4E]">{currentUsername}</span>
          </label>
          <textarea
            id="community-new-comment"
            rows={3}
            maxLength={2000}
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            placeholder="Share what helped you, offer encouragement, or ask a follow-up question..."
            className="mhc-input w-full px-3.5 py-2.5 text-sm resize-y"
          />
          {commentError && (
            <p className="text-xs font-semibold text-[#B42318]" role="alert">
              {commentError}
            </p>
          )}
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submittingComment || !commentText.trim()}
              className="mhc-btn-primary min-h-[40px] px-5 py-2 text-sm inline-flex items-center gap-2 cursor-pointer"
            >
              {submittingComment ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <Send className="w-4 h-4" aria-hidden="true" />
              )}
              <span>{submittingComment ? 'Posting...' : 'Post Comment'}</span>
            </button>
          </div>
        </form>

        <div className="border-t border-[#E7E0DC] pt-5">
          {loadingComments ? (
            <div className="py-6 flex items-center justify-center gap-2 text-sm text-[#5E544F]">
              <Loader2 className="w-4 h-4 animate-spin text-[#902C4E]" aria-hidden="true" />
              <span>Loading discussion...</span>
            </div>
          ) : commentTree.length === 0 ? (
            <div className="py-8 text-center space-y-1.5">
              <p className="text-sm font-bold text-[#1F1A18]">No comments yet</p>
              <p className="text-xs text-[#5E544F]">
                Be the first mother to share supportive thoughts on this post.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#F3EEEB] space-y-4">
              {commentTree.map((node) => renderCommentNode(node, 0))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
