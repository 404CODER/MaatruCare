import React, { useRef, useState } from 'react';
import { ImagePlus, Loader2, ShieldAlert, Trash2, X } from 'lucide-react';
import {
  COMMUNITY_CATEGORIES,
  type CommunityCategory,
  type CommunityPost,
} from '@/shared/types/community';
import { communityApi } from '../api/communityApi';

interface CreatePostModalProps {
  open: boolean;
  authorName: string;
  defaultCategory?: CommunityCategory;
  onClose: () => void;
  onPublished: (post: CommunityPost) => void;
}

export const CreatePostModal: React.FC<CreatePostModalProps> = ({
  open,
  authorName,
  defaultCategory = 'First Trimester',
  onClose,
  onPublished,
}) => {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<CommunityCategory>(defaultCategory);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [uploadedImageUrl, setUploadedImageUrl] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!open) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Please choose a JPG, PNG, or WebP image.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Please choose an image smaller than 5 MB.');
      return;
    }

    setUploadingImage(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Failed to read selected photo.'));
        reader.readAsDataURL(file);
      });
      setImagePreview(dataUrl);
      const uploaded = await communityApi.uploadImage(file.name, dataUrl);
      setUploadedImageUrl(uploaded.url);
    } catch (err) {
      setImagePreview(null);
      setUploadedImageUrl(null);
      setError(err instanceof Error ? err.message : 'Unable to upload photo.');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmedTitle = title.trim();
    const trimmedContent = content.trim();
    if (trimmedTitle.length < 3) {
      setError('Please enter a post title (at least 3 characters).');
      return;
    }
    if (trimmedContent.length < 5) {
      setError('Please share a short description (at least 5 characters).');
      return;
    }

    setSubmitting(true);
    try {
      const res = await communityApi.createPost({
        title: trimmedTitle,
        content: trimmedContent,
        category,
        imageUrl: uploadedImageUrl,
        username: authorName,
      });
      onPublished(res.post);
      setTitle('');
      setContent('');
      setImagePreview(null);
      setUploadedImageUrl(null);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not publish your post.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-post-heading"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--color-bg-overlay)] overflow-y-auto"
    >
      <div className="w-full max-w-xl bg-white rounded-2xl border border-[#EDC3D1] shadow-[var(--shadow-xl)] overflow-hidden my-auto">
        <div className="px-6 py-4 bg-gradient-to-r from-[#FBF2F5] to-[#F3EFFA] border-b border-[#E7E0DC] flex items-center justify-between gap-4">
          <div>
            <h2 id="create-post-heading" className="text-lg font-extrabold text-[#1F1A18]">
              Create a Post
            </h2>
            <p className="text-xs text-[#5E544F] mt-0.5">
              Posting as <span className="font-semibold text-[#902C4E]">{authorName}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close create post form"
            className="min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center text-[#5E544F] hover:bg-white/80 hover:text-[#1F1A18] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="p-6 space-y-4">
          {error && (
            <div
              role="alert"
              className="rounded-xl bg-[#FDECEA] border border-[#F4B4AE] px-4 py-3 text-xs sm:text-sm font-medium text-[#912018]"
            >
              {error}
            </div>
          )}

          <div>
            <label htmlFor="community-post-category" className="block text-sm font-bold text-[#1F1A18] mb-1.5">
              Category
            </label>
            <select
              id="community-post-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as CommunityCategory)}
              className="mhc-input w-full px-3.5 py-2.5 text-sm font-semibold"
            >
              {COMMUNITY_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="community-post-title" className="block text-sm font-bold text-[#1F1A18] mb-1.5">
              Post title
            </label>
            <input
              id="community-post-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={180}
              required
              placeholder="e.g., Tips for sleeping comfortably in the second trimester?"
              className="mhc-input w-full px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label htmlFor="community-post-content" className="block text-sm font-bold text-[#1F1A18] mb-1.5">
              Post description
            </label>
            <textarea
              id="community-post-content"
              rows={4}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              maxLength={4000}
              required
              placeholder="Share your question, milestone, or experience with other expecting mothers..."
              className="mhc-input w-full px-3.5 py-2.5 text-sm resize-y min-h-[110px]"
            />
          </div>

          <div>
            <span className="block text-sm font-bold text-[#1F1A18] mb-1.5">
              Photo (optional)
            </span>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => void handleFileChange(e)}
              className="hidden"
            />
            {imagePreview ? (
              <div className="relative rounded-xl overflow-hidden border border-[#E7E0DC] bg-[#FAF7F5]">
                <img
                  src={imagePreview}
                  alt="Selected post preview"
                  className="w-full max-h-56 object-cover"
                />
                <button
                  type="button"
                  onClick={() => {
                    setImagePreview(null);
                    setUploadedImageUrl(null);
                    if (fileInputRef.current) fileInputRef.current.value = '';
                  }}
                  className="absolute top-2.5 right-2.5 min-h-[36px] px-3 py-1.5 rounded-lg bg-white/95 border border-[#E7E0DC] text-xs font-bold text-[#912018] inline-flex items-center gap-1.5 shadow-sm hover:bg-white cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  Remove
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={uploadingImage}
                onClick={() => fileInputRef.current?.click()}
                className="w-full min-h-[48px] px-4 py-3 rounded-xl border border-dashed border-[#D5CCC7] bg-[#FDFBFA] hover:bg-[#FBF2F5] hover:border-[#DE96AE] text-sm font-semibold text-[#5E544F] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {uploadingImage ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-[#902C4E]" aria-hidden="true" />
                    <span>Uploading image...</span>
                  </>
                ) : (
                  <>
                    <ImagePlus className="w-4 h-4 text-[#902C4E]" aria-hidden="true" />
                    <span>Upload optional JPG, PNG, or WebP photo</span>
                  </>
                )}
              </button>
            )}
          </div>

          <div className="rounded-xl bg-[#F3EFFA] border border-[#DDD2F2] px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-[#4A3768]">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-[#6E4E9E]" aria-hidden="true" />
            <span>
              Please share personal experiences kindly. Do not recommend specific prescription medicines or dosages; encourage members to check medical questions with their doctor.
            </span>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="mhc-btn-ghost min-h-[42px] px-4 py-2 text-sm cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || uploadingImage}
              className="mhc-btn-primary min-h-[42px] px-5 py-2 text-sm inline-flex items-center gap-2 cursor-pointer"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
              <span>{submitting ? 'Publishing...' : 'Publish Post'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
