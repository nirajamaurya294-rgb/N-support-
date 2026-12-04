import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  ImagePlus,
  Link2,
  Send,
  Video,
  X,
} from 'lucide-react';
import { POST_CATEGORIES, type PostCategory } from '../types';
import { detectSocialPlatform } from '../utils/platformDetector';
import { validateCreatePostInput } from '../utils/feedLogic';
import { compressImageFileToDataUrl } from '../services/firestoreService';
import { PlatformIcon } from './PlatformIcon';

interface CreatePostScreenProps {
  allowExternalLinks: boolean;
  isSuspended: boolean;
  initialUrl?: string;
  initialTitle?: string;
  initialDescription?: string;
  onPublish: (payload: {
    title: string;
    description: string;
    externalUrl: string;
    mediaUrl: string;
    mediaType: 'none' | 'image' | 'video';
    category: PostCategory;
  }) => Promise<void>;
  onCancel: () => void;
}

const SAMPLE_LINKS = [
  { label: 'Instagram Reel', url: 'https://www.instagram.com/reel/C8xYz12345/' },
  { label: 'YouTube Video', url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' },
  { label: 'Facebook Video', url: 'https://www.facebook.com/watch/?v=102938475610' },
  { label: 'WhatsApp Link', url: 'https://chat.whatsapp.com/NSupportCreatorsHub2026' },
];

export const CreatePostScreen: React.FC<CreatePostScreenProps> = ({
  allowExternalLinks,
  isSuspended,
  initialUrl = '',
  initialTitle = '',
  initialDescription = '',
  onPublish,
  onCancel,
}) => {
  const [title, setTitle] = useState(initialTitle);
  const [description, setDescription] = useState(initialDescription);
  const [externalUrl, setExternalUrl] = useState(initialUrl);
  const [category, setCategory] = useState<PostCategory>('Creator');
  const [mediaUrl, setMediaUrl] = useState('');
  const [mediaType, setMediaType] = useState<'none' | 'image' | 'video'>('none');
  const [mediaName, setMediaName] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [mediaError, setMediaError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const detection = detectSocialPlatform(externalUrl);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setMediaError('');

    if (file.type.startsWith('image/')) {
      try {
        const compressed = await compressImageFileToDataUrl(file, 1200, 420000);
        setMediaUrl(compressed);
        setMediaType('image');
        setMediaName(file.name);
      } catch (err) {
        setMediaError(err instanceof Error ? err.message : 'Unable to process image.');
      }
      return;
    }

    if (file.type.startsWith('video/')) {
      if (file.size > 15 * 1024 * 1024) {
        setMediaError('Please select a video clip under 15 MB.');
        return;
      }
      const blobUrl = URL.createObjectURL(file);
      setMediaUrl(blobUrl);
      setMediaType('video');
      setMediaName(file.name);
      return;
    }

    setMediaError('Only photo (JPG/PNG/WebP) or video (MP4/WebM) files are supported.');
  };

  const clearMedia = () => {
    if (mediaType === 'video' && mediaUrl.startsWith('blob:')) {
      URL.revokeObjectURL(mediaUrl);
    }
    setMediaUrl('');
    setMediaType('none');
    setMediaName('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSuspended) {
      setErrors({ form: 'Your account is currently suspended and cannot publish new posts.' });
      return;
    }

    if (!allowExternalLinks && externalUrl.trim()) {
      setErrors({ externalUrl: 'External link sharing is currently paused by administrators.' });
      return;
    }

    const validation = validateCreatePostInput({
      title,
      description,
      externalUrl,
      category,
      hasMedia: mediaType !== 'none' && Boolean(mediaUrl),
    });

    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      await onPublish({
        title: title.trim(),
        description: description.trim(),
        externalUrl: externalUrl.trim(),
        mediaUrl,
        mediaType,
        category,
      });
      setTitle('');
      setDescription('');
      setExternalUrl('');
      clearMedia();
    } catch (err) {
      setErrors({
        form: err instanceof Error ? err.message : 'Could not publish post. Try again.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      aria-labelledby="create-post-heading"
      className="rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#131926] p-5 sm:p-6"
    >
      <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
        <div>
          <h1
            id="create-post-heading"
            className="font-display text-xl font-bold text-slate-950 dark:text-white"
          >
            Share a Post
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Paste any Instagram, YouTube, Facebook, WhatsApp, or web link — or upload your own media.
          </p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-xl px-3 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 min-h-[40px]"
        >
          Cancel
        </button>
      </div>

      {errors.form && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-700 dark:text-red-300"
        >
          {errors.form}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-5">
        {/* Post Title */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label
              htmlFor="post-title"
              className="text-sm font-semibold text-slate-800 dark:text-slate-200"
            >
              Post Title
            </label>
            <span className="font-mono-num text-xs text-slate-400">{title.length}/140</span>
          </div>
          <input
            id="post-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={140}
            placeholder="Give your post or shared link a clear headline"
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F17] px-3.5 py-2.5 text-sm text-slate-950 dark:text-white placeholder:text-slate-400 focus:border-blue-500 focus:outline-none min-h-[46px]"
          />
          {errors.title && (
            <p className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">
              {errors.title}
            </p>
          )}
        </div>

        {/* Social Media Link Input + Live Smart Platform Detection */}
        <div>
          <label
            htmlFor="post-link"
            className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1.5"
          >
            Paste Social Media or Website Link
          </label>
          <div className="relative">
            <Link2 className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              id="post-link"
              type="url"
              value={externalUrl}
              onChange={(e) => setExternalUrl(e.target.value)}
              maxLength={2048}
              disabled={!allowExternalLinks}
              placeholder="https://www.instagram.com/reel/... or youtube.com/watch?v=..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F17] pl-10 pr-10 py-2.5 text-sm text-slate-950 dark:text-white placeholder:text-slate-400 focus:border-blue-500 focus:outline-none min-h-[46px] disabled:opacity-50"
            />
            {externalUrl && (
              <button
                type="button"
                onClick={() => setExternalUrl('')}
                aria-label="Clear link"
                className="absolute right-2 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Quick-fill sample buttons for testing */}
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-400">Quick fill:</span>
            {SAMPLE_LINKS.map((sample) => (
              <button
                key={sample.label}
                type="button"
                onClick={() => setExternalUrl(sample.url)}
                className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline py-1"
              >
                {sample.label}
              </button>
            ))}
          </div>

          {errors.externalUrl && (
            <p className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">
              {errors.externalUrl}
            </p>
          )}

          {/* Live Smart Platform Detection Panel */}
          {externalUrl.trim() && detection.isValidUrl && (
            <div
              data-testid="detected-platform-preview"
              className="mt-3 rounded-xl border border-blue-200/80 dark:border-blue-900/60 bg-blue-50/60 dark:bg-blue-950/25 p-3.5 flex items-start gap-3"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white dark:bg-[#131926] border border-slate-200 dark:border-slate-700">
                <PlatformIcon platform={detection.platform} className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span className="text-sm font-bold text-slate-950 dark:text-white">
                    {detection.contentLabel} detected
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    · {detection.platformName}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                  {detection.androidPackage
                    ? `Opens directly in the ${detection.platformName} app on Android (${detection.androidPackage}) with automatic browser fallback.`
                    : 'Opens directly in the device mobile browser outside N SUPPORT.'}
                </p>
                <a
                  href={detection.universalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                >
                  <span>Verify link target</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          )}
        </div>

        {/* Description */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label
              htmlFor="post-description"
              className="text-sm font-semibold text-slate-800 dark:text-slate-200"
            >
              Description
            </label>
            <span className="font-mono-num text-xs text-slate-400">{description.length}/1200</span>
          </div>
          <textarea
            id="post-description"
            rows={4}
            maxLength={1200}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Share context, key takeaways, or add #hashtags..."
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F17] px-3.5 py-2.5 text-sm text-slate-950 dark:text-white placeholder:text-slate-400 focus:border-blue-500 focus:outline-none resize-y"
          />
          {errors.description && (
            <p className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">
              {errors.description}
            </p>
          )}
        </div>

        {/* Upload Photo or Video */}
        <div>
          <span className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1.5">
            Upload Photo or Video (optional preview)
          </span>
          <input
            ref={fileInputRef}
            id="post-media-upload"
            type="file"
            accept="image/*,video/*"
            onChange={handleFileChange}
            className="sr-only"
          />

          {mediaType === 'none' ? (
            <label
              htmlFor="post-media-upload"
              className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#0B0F17] px-4 py-6 text-center hover:border-blue-500 dark:hover:border-blue-500 transition-colors"
            >
              <div className="flex items-center gap-3 text-slate-500 dark:text-slate-400">
                <ImagePlus className="h-5 w-5" />
                <Video className="h-5 w-5" />
              </div>
              <span className="mt-2 text-sm font-semibold text-slate-800 dark:text-slate-200">
                Choose Photo or Video
              </span>
              <span className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                JPG, PNG, WebP (auto-optimized) or MP4 / WebM up to 15 MB
              </span>
            </label>
          ) : (
            <div className="relative rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-900">
              {mediaType === 'image' ? (
                <img
                  src={mediaUrl}
                  alt="Uploaded media preview"
                  className="w-full max-h-64 object-cover"
                />
              ) : (
                <video src={mediaUrl} controls className="w-full max-h-64 bg-black" />
              )}
              <div className="flex items-center justify-between px-3.5 py-2 bg-white dark:bg-[#131926] border-t border-slate-200 dark:border-slate-800">
                <span className="text-xs text-slate-600 dark:text-slate-300 truncate">
                  {mediaName}
                </span>
                <button
                  type="button"
                  onClick={clearMedia}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 dark:text-red-400 hover:underline min-h-[36px] px-2"
                >
                  <X className="h-3.5 w-3.5" />
                  Remove
                </button>
              </div>
            </div>
          )}

          {mediaError && (
            <p className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">
              {mediaError}
            </p>
          )}
        </div>

        {/* Category Selection */}
        <div>
          <span className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-2">
            Post Category
          </span>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Post Category">
            {POST_CATEGORIES.map((cat) => {
              const selected = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setCategory(cat)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors min-h-[40px] whitespace-nowrap ${
                    selected
                      ? 'bg-slate-950 dark:bg-blue-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {/* Submit */}
        <div className="pt-2 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 min-h-[46px]"
          >
            Discard
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 px-6 py-2.5 text-sm font-semibold text-white transition-colors min-h-[46px] whitespace-nowrap"
          >
            <Send className="h-4 w-4" />
            <span>{submitting ? 'Sharing...' : 'Share Post'}</span>
          </button>
        </div>
      </form>
    </section>
  );
};
