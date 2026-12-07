import React, { useState } from 'react';
import { ImageOff } from 'lucide-react';
import ananyaAvatar from '@/assets/images/community_avatar_ananya_1796539308970.jpg';
import priyaAvatar from '@/assets/images/community_avatar_priya_1796539309156.jpg';
import snehaAvatar from '@/assets/images/community_avatar_sneha_1796539309701.jpg';
import kavyaAvatar from '@/assets/images/community_avatar_kavya_1796539309848.jpg';

import supabaseConfig from '../../../supabase-config.json';

const SUPABASE_ORIGIN = (() => {
  const raw =
    (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ||
    supabaseConfig.url?.trim() ||
    '';
  try {
    return raw ? new URL(raw).origin : null;
  } catch {
    return null;
  }
})();

const AVATAR_MAP: Record<string, string> = {
  '/src/assets/images/community_avatar_ananya_1796539308970.jpg': ananyaAvatar,
  '/src/assets/images/community_avatar_priya_1796539309156.jpg': priyaAvatar,
  '/src/assets/images/community_avatar_sneha_1796539309701.jpg': snehaAvatar,
  '/src/assets/images/community_avatar_kavya_1796539309848.jpg': kavyaAvatar,
};

export function resolveCommunityImageUrl(rawUrl?: string | null): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  if (AVATAR_MAP[trimmed]) return AVATAR_MAP[trimmed];
  if (trimmed.startsWith('/api/community/images/') && !trimmed.includes('..') && !trimmed.includes('\\')) {
    return trimmed;
  }
  if (SUPABASE_ORIGIN && /^https:\/\//i.test(trimmed)) {
    if (
      trimmed.includes('..') ||
      trimmed.includes('\\') ||
      /%2e%2e/i.test(trimmed) ||
      /%5c/i.test(trimmed)
    ) {
      return null;
    }
    try {
      const parsed = new URL(trimmed);
      const decodedPath = decodeURIComponent(parsed.pathname);
      if (
        parsed.protocol === 'https:' &&
        parsed.origin === SUPABASE_ORIGIN &&
        parsed.pathname.startsWith('/storage/v1/object/public/community-images/') &&
        !decodedPath.includes('..') &&
        !decodedPath.includes('\\')
      ) {
        return trimmed;
      }
    } catch {
      return null;
    }
  }
  return null;
}

export function formatRelativeTime(isoDate: string): string {
  const ts = new Date(isoDate).getTime();
  if (!Number.isFinite(ts)) return 'just now';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 45) return 'just now';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(ts).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  });
}

const AVATAR_TONES = [
  'bg-[#F6E1E8] text-[#7A2442]',
  'bg-[#EDE6FA] text-[#533882]',
  'bg-[#F9EEDB] text-[#785118]',
  'bg-[#E6F3EC] text-[#1D5E3C]',
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'M';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export const CommunityAvatar: React.FC<{
  src?: string | null;
  username: string;
  size?: 'sm' | 'md';
}> = ({ src, username, size = 'md' }) => {
  const [failed, setFailed] = useState(false);
  const resolved = resolveCommunityImageUrl(src);
  const dim = size === 'sm' ? 'w-7 h-7 text-[11px]' : 'w-9 h-9 text-xs';

  const hash = username.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const tone = AVATAR_TONES[hash % AVATAR_TONES.length];

  if (!resolved || failed) {
    return (
      <div
        aria-hidden="true"
        className={`${dim} rounded-full ${tone} font-bold flex items-center justify-center shrink-0 border border-white shadow-xs`}
      >
        {getInitials(username)}
      </div>
    );
  }

  return (
    <img
      src={resolved}
      alt={`${username} avatar`}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${dim} rounded-full object-cover shrink-0 border border-[#EDC3D1]`}
    />
  );
};

export const CommunityPostImage: React.FC<{
  src: string;
  alt: string;
}> = ({ src, alt }) => {
  const [failed, setFailed] = useState(false);
  const resolved = resolveCommunityImageUrl(src);

  if (!resolved || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className="w-full h-44 rounded-xl bg-gradient-to-br from-[#FBF2F5] to-[#F3EFFA] border border-[#E7E0DC] flex flex-col items-center justify-center gap-2 text-[#756A64]"
      >
        <ImageOff className="w-6 h-6 opacity-60" aria-hidden="true" />
        <span className="text-xs font-medium">Uploaded image unavailable</span>
      </div>
    );
  }

  return (
    <div className="rounded-xl overflow-hidden border border-[#E7E0DC] bg-[#FAF7F5]">
      <img
        src={resolved}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full max-h-[420px] object-cover block"
      />
    </div>
  );
};
