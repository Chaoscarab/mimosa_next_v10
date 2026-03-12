'use client';

import type { PostFormData } from '../types';
import MediaUpload from '../media/MediaUpload';
import type { MediaFileEntry } from '../types';

interface PostFormProps {
  formData: PostFormData;
  mediaFiles: MediaFileEntry[];
  onFormChange: (data: Partial<PostFormData>) => void;
  onMediaChange: (files: MediaFileEntry[]) => void;
}

export default function PostForm({
  formData,
  mediaFiles,
  onFormChange,
  onMediaChange,
}: PostFormProps) {
  return (
    <>
      {/* Title */}
      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
          Post Title <span className="text-gray-400 font-normal">(optional)</span>
        </label>
        <input
          type="text"
          value={formData.title}
          onChange={(e) => onFormChange({ title: e.target.value })}
          placeholder="Enter post title…"
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-colors"
        />
      </div>

      {/* Content */}
      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
          Post Content <span className="text-red-500">*</span>
        </label>
        <textarea
          value={formData.content}
          onChange={(e) => onFormChange({ content: e.target.value })}
          required
          rows={4}
          placeholder="What would you like to share?"
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-colors resize-none"
        />
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
          {formData.content.length} characters
        </p>
      </div>

      {/* External Link */}
      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
          External Link <span className="text-gray-400 font-normal">(optional)</span>
        </label>
        <input
          type="url"
          value={formData.externalLink}
          onChange={(e) => onFormChange({ externalLink: e.target.value })}
          placeholder="https://example.com/article"
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-colors"
        />
      </div>

      {/* Media */}
      <MediaUpload files={mediaFiles} onChange={onMediaChange} />

      {/* Schedule */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Scheduled Date <span className="text-red-500">*</span>
          </label>
          <input
            type="date"
            value={formData.scheduledDate}
            onChange={(e) => onFormChange({ scheduledDate: e.target.value })}
            required
            min={new Date().toISOString().split('T')[0]}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-colors cursor-pointer"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Scheduled Time <span className="text-red-500">*</span>
          </label>
          <input
            type="time"
            value={formData.scheduledTime}
            onChange={(e) => onFormChange({ scheduledTime: e.target.value })}
            required
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-colors cursor-pointer"
          />
        </div>
      </div>
    </>
  );
}
