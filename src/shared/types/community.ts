export const COMMUNITY_CATEGORIES = [
  'First Trimester',
  'Second Trimester',
  'Third Trimester',
  'Pregnancy Experience',
  'Nutrition & Wellness',
  'Mental Wellness',
  'Baby Preparation',
  'Questions & Advice',
] as const;

export type CommunityCategory = (typeof COMMUNITY_CATEGORIES)[number];

export type CommunitySortOption = 'latest' | 'most_upvoted' | 'most_discussed';

export type CommunityVoteType = 'up' | 'down';

export const COMMUNITY_REPORT_REASONS = [
  'Unverified or unsafe medical claim',
  'Disrespectful or unkind language',
  'Spam or promotional content',
  'Personal privacy concern',
  'Other',
] as const;

export type CommunityReportReason = (typeof COMMUNITY_REPORT_REASONS)[number];

export interface CommunityPost {
  id: string;
  userId: string;
  username: string;
  avatarUrl: string | null;
  title: string;
  content: string;
  category: CommunityCategory;
  imageUrl: string | null;
  upvotes: number;
  downvotes: number;
  commentCount: number;
  isDemo: boolean;
  createdAt: string;
  updatedAt: string;
  userVote?: CommunityVoteType | null;
}

export interface CommunityComment {
  id: string;
  postId: string;
  parentId: string | null;
  userId: string;
  username: string;
  avatarUrl: string | null;
  content: string;
  upvotes: number;
  createdAt: string;
  userLiked?: boolean;
}

export interface CommunityVote {
  id: string;
  postId: string;
  userId: string;
  voteType: CommunityVoteType;
  createdAt: string;
}

export interface CommunityCommentLike {
  id: string;
  commentId: string;
  userId: string;
  createdAt: string;
}

export interface CommunityReport {
  id: string;
  postId: string;
  reporterUserId: string;
  reason: string;
  details: string;
  createdAt: string;
}

export type CommunityRealtimeEvent =
  | { type: 'connected'; timestamp: string }
  | { type: 'post:created'; post: CommunityPost }
  | {
      type: 'post:updated';
      postId: string;
      upvotes: number;
      downvotes: number;
      commentCount: number;
    }
  | { type: 'comment:created'; comment: CommunityComment; commentCount: number }
  | { type: 'comment:liked'; commentId: string; postId: string; upvotes: number };
