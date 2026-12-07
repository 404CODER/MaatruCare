import React, { useState } from 'react';
import { Flag, Loader2, X } from 'lucide-react';
import { COMMUNITY_REPORT_REASONS } from '@/shared/types/community';
import { communityApi } from '../api/communityApi';

interface ReportPostModalProps {
  postId: string | null;
  postTitle: string;
  onClose: () => void;
  onSubmitted: () => void;
}

export const ReportPostModal: React.FC<ReportPostModalProps> = ({
  postId,
  postTitle,
  onClose,
  onSubmitted,
}) => {
  const [reason, setReason] = useState<string>(COMMUNITY_REPORT_REASONS[0]);
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!postId) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await communityApi.reportPost({ postId, reason, details });
      setDetails('');
      onSubmitted();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit report.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-post-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--color-bg-overlay)]"
    >
      <div className="w-full max-w-md bg-white rounded-2xl border border-[#E7E0DC] shadow-[var(--shadow-xl)] overflow-hidden">
        <div className="px-5 py-4 bg-[#FBF2F5] border-b border-[#E7E0DC] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Flag className="w-4 h-4 text-[#902C4E]" aria-hidden="true" />
            <h2 id="report-post-title" className="text-base font-extrabold text-[#1F1A18]">
              Report post
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close report dialog"
            className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-[#5E544F] hover:bg-white cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="p-5 space-y-4">
          <p className="text-xs text-[#5E544F]">
            Reporting: <span className="font-semibold text-[#1F1A18]">"{postTitle}"</span>
          </p>

          {error && (
            <div className="rounded-xl bg-[#FDECEA] border border-[#F4B4AE] px-3.5 py-2.5 text-xs font-medium text-[#912018]">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="report-reason-select" className="block text-sm font-bold text-[#1F1A18] mb-1.5">
              Reason
            </label>
            <select
              id="report-reason-select"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="mhc-input w-full px-3 py-2.5 text-sm font-medium"
            >
              {COMMUNITY_REPORT_REASONS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="report-details" className="block text-sm font-bold text-[#1F1A18] mb-1.5">
              Additional notes (optional)
            </label>
            <textarea
              id="report-details"
              rows={3}
              maxLength={500}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Share brief context to help our moderation team review this post..."
              className="mhc-input w-full px-3 py-2 text-sm resize-y"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="mhc-btn-ghost min-h-[40px] px-4 py-2 text-sm cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="mhc-btn-primary min-h-[40px] px-4 py-2 text-sm inline-flex items-center gap-2 cursor-pointer"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
              <span>{submitting ? 'Submitting...' : 'Submit Report'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
