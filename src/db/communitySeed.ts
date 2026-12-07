import type { CommunityComment, CommunityPost } from '../shared/types/community.ts';

const now = Date.now();
const hoursAgo = (hrs: number) => new Date(now - hrs * 60 * 60 * 1000).toISOString();

export const SEED_COMMUNITY_POSTS: CommunityPost[] = [
  {
    id: 'post-demo-ananya',
    userId: 'demo-ananya',
    username: 'Ananya M.',
    avatarUrl: '/src/assets/images/community_avatar_ananya_1796539308970.jpg',
    title: "I'm 12 weeks pregnant! Any tips for first-time mothers?",
    content:
      "This is my first pregnancy and I'm really excited, but also a little nervous. What are some things I should keep in mind during the first trimester?",
    category: 'First Trimester',
    imageUrl: null,
    upvotes: 18,
    downvotes: 0,
    commentCount: 2,
    isDemo: true,
    createdAt: hoursAgo(5),
    updatedAt: hoursAgo(5),
  },
  {
    id: 'post-demo-priya',
    userId: 'demo-priya',
    username: 'Priya S.',
    avatarUrl: '/src/assets/images/community_avatar_priya_1796539309156.jpg',
    title: 'How do you manage morning sickness?',
    content:
      "I've been experiencing morning sickness recently. I'd love to hear about other women's experiences and what helped them feel more comfortable.",
    category: 'Pregnancy Experience',
    imageUrl: null,
    upvotes: 24,
    downvotes: 0,
    commentCount: 2,
    isDemo: true,
    createdAt: hoursAgo(9),
    updatedAt: hoursAgo(9),
  },
  {
    id: 'post-demo-sneha',
    userId: 'demo-sneha',
    username: 'Sneha R.',
    avatarUrl: '/src/assets/images/community_avatar_sneha_1796539309701.jpg',
    title: 'Things to prepare before the baby arrives?',
    content:
      "I'm entering my third trimester and starting to prepare for my baby's arrival. What are some essential things I should add to my checklist?",
    category: 'Baby Preparation',
    imageUrl: null,
    upvotes: 31,
    downvotes: 0,
    commentCount: 1,
    isDemo: true,
    createdAt: hoursAgo(16),
    updatedAt: hoursAgo(16),
  },
  {
    id: 'post-demo-kavya',
    userId: 'demo-kavya',
    username: 'Kavya N.',
    avatarUrl: '/src/assets/images/community_avatar_kavya_1796539309848.jpg',
    title: 'Feeling anxious about becoming a mother',
    content:
      'There are so many changes happening, and sometimes I feel overwhelmed. How do you manage your emotions during pregnancy?',
    category: 'Mental Wellness',
    imageUrl: null,
    upvotes: 27,
    downvotes: 0,
    commentCount: 1,
    isDemo: true,
    createdAt: hoursAgo(24),
    updatedAt: hoursAgo(24),
  },
];

export const SEED_COMMUNITY_COMMENTS: CommunityComment[] = [
  {
    id: 'cmt-demo-1',
    postId: 'post-demo-ananya',
    parentId: null,
    userId: 'demo-priya',
    username: 'Priya S.',
    avatarUrl: '/src/assets/images/community_avatar_priya_1796539309156.jpg',
    content:
      'Congratulations, Ananya! Rest whenever your body asks for it, keep a small bottle of water near your bed, and write down any questions before each antenatal visit so nothing slips your mind.',
    upvotes: 7,
    createdAt: hoursAgo(4),
  },
  {
    id: 'cmt-demo-2',
    postId: 'post-demo-ananya',
    parentId: 'cmt-demo-1',
    userId: 'demo-ananya',
    username: 'Ananya M.',
    avatarUrl: '/src/assets/images/community_avatar_ananya_1796539308970.jpg',
    content:
      'Keeping a little notebook of questions for my next doctor visit is such a great idea. Thank you!',
    upvotes: 3,
    createdAt: hoursAgo(3),
  },
  {
    id: 'cmt-demo-3',
    postId: 'post-demo-priya',
    parentId: null,
    userId: 'demo-sneha',
    username: 'Sneha R.',
    avatarUrl: '/src/assets/images/community_avatar_sneha_1796539309701.jpg',
    content:
      'Eating 2 plain crackers before getting out of bed and having smaller snacks every two hours helped me a lot. If nausea makes it hard to keep fluids down, definitely check in with your OB/GYN right away.',
    upvotes: 11,
    createdAt: hoursAgo(8),
  },
  {
    id: 'cmt-demo-4',
    postId: 'post-demo-priya',
    parentId: null,
    userId: 'demo-kavya',
    username: 'Kavya N.',
    avatarUrl: '/src/assets/images/community_avatar_kavya_1796539309848.jpg',
    content:
      'Warm lemon water or light roasted snacks in small sips/bites felt much gentler than heavy meals for me during weeks 8 to 13.',
    upvotes: 6,
    createdAt: hoursAgo(6),
  },
  {
    id: 'cmt-demo-5',
    postId: 'post-demo-sneha',
    parentId: null,
    userId: 'demo-priya',
    username: 'Priya S.',
    avatarUrl: '/src/assets/images/community_avatar_priya_1796539309156.jpg',
    content:
      'Pre-washing soft cotton newborn clothes, keeping your hospital folder + IDs in one zip pouch, and packing extra comfortable nursing wear saved us so much last-minute stress!',
    upvotes: 9,
    createdAt: hoursAgo(12),
  },
  {
    id: 'cmt-demo-6',
    postId: 'post-demo-kavya',
    parentId: null,
    userId: 'demo-ananya',
    username: 'Ananya M.',
    avatarUrl: '/src/assets/images/community_avatar_ananya_1796539308970.jpg',
    content:
      'Sending you a big hug. Talking openly with my partner, taking 10 minutes for slow evening breathing, and sharing honestly with my doctor during checkups really lightened that heavy feeling.',
    upvotes: 12,
    createdAt: hoursAgo(18),
  },
];
