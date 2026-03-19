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
        <div className="flex items-center gap-2">
          <span
            className={`flex items-center gap-1 px-2 py-2 rounded-l-md border border-r-0 text-xs font-medium select-none ${
              formData.externalLink && /^https?:\/\/(www\.)?amazon\./i.test(formData.externalLink)
                ? 'border-orange-400 bg-orange-50 text-orange-700 dark:border-orange-500 dark:bg-orange-900/30 dark:text-orange-300'
                : 'border-gray-300 bg-gray-50 text-gray-400 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-500'
            }`}
            title="Amazon URL detected"
          >
            <input
              type="checkbox"
              checked={!!formData.externalLink && /^https?:\/\/(www\.)?amazon\./i.test(formData.externalLink)}
              readOnly
              className="w-3 h-3 accent-orange-500 pointer-events-none"
            />
            Amazon
          </span>
          <input
            type="url"
            value={formData.externalLink}
            onChange={(e) => onFormChange({ externalLink: e.target.value })}
            placeholder="https://example.com/article"
            className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-colors"
          />
          <button
            type="button"
            disabled={!formData.externalLink || !/^https?:\/\/(www\.)?amazon\./i.test(formData.externalLink)}
            onClick={() => {
              try {
                const parsed = new URL(formData.externalLink);
                const dpMatch = parsed.pathname.match(/\/dp\/([A-Z0-9]{10})/i);
                if (dpMatch) {
                  onFormChange({ externalLink: `${parsed.origin}/dp/${dpMatch[1]}` });
                }
              } catch { /* invalid URL, ignore */ }
            }}
            className="px-3 py-2 rounded-r-md border border-l-0 border-gray-300 dark:border-gray-600 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-orange-50 hover:text-orange-600 dark:hover:bg-orange-900/30 dark:hover:text-orange-300 disabled:opacity-40 disabled:cursor-not-allowed transition-colors text-xs font-medium whitespace-nowrap"
            title="Normalize Amazon link to clean /dp/ format"
          >
            Normalize
          </button>
        </div>
      </div>

      {/* Media */}
      <MediaUpload files={mediaFiles} onChange={onMediaChange} />

      {/* Schedule */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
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
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Timezone <span className="text-red-500">*</span>
          </label>
          <select
            value={formData.timezone}
            onChange={(e) => onFormChange({ timezone: e.target.value })}
            required
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-colors cursor-pointer"
          >
            <optgroup label="US Timezones">
              <option value="America/New_York">Eastern (ET)</option>
              <option value="America/Chicago">Central (CT)</option>
              <option value="America/Denver">Mountain (MT)</option>
              <option value="America/Los_Angeles">Pacific (PT)</option>
              <option value="America/Anchorage">Alaska (AKT)</option>
              <option value="Pacific/Honolulu">Hawaii (HT)</option>
            </optgroup>
            <optgroup label="Europe">
              <option value="Europe/London">London (GMT/BST)</option>
              <option value="Europe/Paris">Paris (CET/CEST)</option>
              <option value="Europe/Berlin">Berlin (CET/CEST)</option>
              <option value="Europe/Amsterdam">Amsterdam (CET/CEST)</option>
              <option value="Europe/Madrid">Madrid (CET/CEST)</option>
              <option value="Europe/Rome">Rome (CET/CEST)</option>
              <option value="Europe/Zurich">Zurich (CET/CEST)</option>
              <option value="Europe/Stockholm">Stockholm (CET/CEST)</option>
              <option value="Europe/Moscow">Moscow (MSK)</option>
            </optgroup>
            <optgroup label="Asia / Pacific">
              <option value="Asia/Dubai">Dubai (GST)</option>
              <option value="Asia/Kolkata">India (IST)</option>
              <option value="Asia/Singapore">Singapore (SGT)</option>
              <option value="Asia/Shanghai">China (CST)</option>
              <option value="Asia/Tokyo">Tokyo (JST)</option>
              <option value="Asia/Seoul">Seoul (KST)</option>
              <option value="Australia/Sydney">Sydney (AEST)</option>
              <option value="Pacific/Auckland">Auckland (NZST)</option>
            </optgroup>
            <optgroup label="Americas">
              <option value="America/Toronto">Toronto (ET)</option>
              <option value="America/Vancouver">Vancouver (PT)</option>
              <option value="America/Mexico_City">Mexico City (CST)</option>
              <option value="America/Sao_Paulo">São Paulo (BRT)</option>
              <option value="America/Argentina/Buenos_Aires">Buenos Aires (ART)</option>
              <option value="America/Bogota">Bogotá (COT)</option>
            </optgroup>
            <optgroup label="Africa / Middle East">
              <option value="Africa/Cairo">Cairo (EET)</option>
              <option value="Africa/Johannesburg">Johannesburg (SAST)</option>
              <option value="Africa/Lagos">Lagos (WAT)</option>
              <option value="Asia/Jerusalem">Jerusalem (IST)</option>
            </optgroup>
          </select>
        </div>
      </div>
    </>
  );
}
