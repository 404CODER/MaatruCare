import React from 'react';
import {
  ArrowBigDown,
  ArrowBigUp,
  Flag,
  MessageSquare,
  Share2,
} from 'lucide-react';
import type { CommunityPost, CommunityVoteType } from '@/shared/types/community';
import {
  CommunityAvatar,
  CommunityPostImage,
  formatRelativeTime,
} from '../utils/communityImages';

interface PostCardProps {
  post: CommunityPost;
  voting?: boolean;
  onOpenThread: (post: CommunityPost) => void;
  onVote: (postId: string, voteType: CommunityVoteType) => void;
  onShare: (post: CommunityPost) => void;
  onReport: (post: CommunityPost) => void;
  onSelectCategory?: (category: string) => void;
}

export const PostCard: React.FC<PostCardProps> = ({
  post,
  voting = false,
  onOpenThread,
  onVote,
  onShare,
  onReport,
  onSelectCategory,
}) => {
  const netScore = post.upvotes - post.downvotes;
  const upActive = post.userVote === 'up';
  const downActive = post.userVote === 'down';

  return (
    <article className="bg-white rounded-2xl border border-[#E7E0DC] hover:border-[#DE96AE] transition-colors shadow-[var(--shadow-xs)] overflow-hidden">
      <div className="flex items-stretch">
        {/* Reddit-style Left Vote Column */}
        <div
          aria-label="Post voting"
          className="w-12 sm:w-14 shrink-0 bg-[#FDF7F9] border-r border-[#F3EEEB] py-3 flex flex-col items-center justify-start gap-1"
        >
          <button
            type="button"
            disabled={voting}
            aria-label={`Upvote post: ${post.title}`}
            aria-pressed={upActive}
            onClick={() => onVote(post.id, 'up')}
            className={`min-h-[38px] min-w-[38px] rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
              upActive
                ? 'bg-[#902C4E] text-white'
                : 'text-[#5E544F] hover:bg-[#F6E1E8] hover:text-[#902C4E]'
            }`}
          >
            <ArrowBigUp className={`w-5 h-5 ${upActive ? 'fill-current' : ''}`} aria-hidden="true" />
          </button>

          <span
            className={`text-xs sm:text-sm font-extrabold tabular-nums select-none py-0.5 ${
              upActive
                ? 'text-[#902C4E]'
                : downActive
                  ? 'text-[#5B3E8C]'
                  : 'text-[#1F1A18]'
            }`}
          >
            {netScore}
          </span>

          <button
            type="button"
            disabled={voting}
            aria-label={`Downvote post: ${post.title}`}
            aria-pressed={downActive}
            onClick={() => onVote(post.id, 'down')}
            className={`min-h-[38px] min-w-[38px] rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
              downActive
                ? 'bg-[#5B3E8C] text-white'
                : 'text-[#5E544F] hover:bg-[#EDE6FA] hover:text-[#5B3E8C]'
            }`}
          >
            <ArrowBigDown className={`w-5 h-5 ${downActive ? 'fill-current' : ''}`} aria-hidden="true" />
          </button>
        </div>

        {/* Main Post Content */}
        <div className="flex-1 min-w-0 p-4 sm:p-5 space-y-3">
          {/* Author & Quiet Unboxed Metadata */}
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#5E544F]">
            <CommunityAvatar src={post.avatarUrl} username={post.username} size="sm" />
            <span className="font-bold text-[#1F1A18]">{post.username}</span>
            <span aria-hidden="true" className="text-[#A89D97]">
              ·
            </span>
            <time dateTime={post.createdAt}>{formatRelativeTime(post.createdAt)}</time>
            <span aria-hidden="true" className="text-[#A89D97]">
              ·
            </span>
            {onSelectCategory ? (
              <button
                type="button"
                onClick={() => onSelectCategory(post.category)}
                className="font-bold text-[#6E4E9E] hover:text-[#902C4E] hover:underline transition-colors cursor-pointer"
              >
                {post.category}
              </button>
            ) : (
              <span className="font-bold text-[#6E4E9E]">{post.category}</span>
            )}
          </div>

          {/* Clickable Title & Summary */}
          <button
            type="button"
            onClick={() => onOpenThread(post)}
            className="block w-full text-left group cursor-pointer space-y-1.5"
          >
            <h2 className="text-base sm:text-lg font-extrabold text-[#1F1A18] group-hover:text-[#902C4E] transition-colors leading-snug text-balance">
              {post.title}
            </h2>
            <p className="text-sm text-[#463E3A] leading-relaxed line-clamp-3">
              {post.content}
            </p>
          </button>

          {post.imageUrl && (
            <button
              type="button"
              onClick={() => onOpenThread(post)}
              className="block w-full text-left cursor-pointer"
              aria-label={`View image for ${post.title}`}
            >
              <CommunityPostImage src={post.imageUrl} alt={post.title} />
            </button>
          )}

          {/* Action Row */}
          <div className="pt-1 flex flex-wrap items-center gap-2 sm:gap-3 text-xs font-bold text-[#5E544F]">
            <button
              type="button"
              onClick={() => onOpenThread(post)}
              className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#FAF7F5] hover:bg-[#FBF2F5] hover:text-[#902C4E] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <MessageSquare className="w-4 h-4" aria-hidden="true" />
              <span className="tabular-nums">
                {post.commentCount} {post.commentCount === 1 ? 'Comment' : 'Comments'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onShare(post)}
              className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#FAF7F5] hover:bg-[#F3EFFA] hover:text-[#5B3E8C] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Share2 className="w-4 h-4" aria-hidden="true" />
              <span>Share</span>
            </button>

            <button
              type="button"
              onClick={() => onReport(post)}
              className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#FAF7F5] hover:bg-[#FDECEA] hover:text-[#B42318] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ml-auto"
            >
              <Flag className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Report</span>
            </button>
          </div>
        </div>
      </div>
    </article>
  );
};
