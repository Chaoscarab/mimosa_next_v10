'use client';

import type { ListCampaignFormData } from '../types';

interface ListCampaignFormProps {
  formData: ListCampaignFormData;
  onFormChange: (patch: Partial<ListCampaignFormData>) => void;
}

export default function ListCampaignForm({ formData, onFormChange }: ListCampaignFormProps) {
  return (
    <div className="mb-6 space-y-4">
      <div className="p-4 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 rounded-lg">
        <h3 className="text-sm font-medium text-emerald-900 dark:text-emerald-100 mb-2">
          List Campaign Import
        </h3>
        <p className="text-xs text-emerald-800 dark:text-emerald-200">
          Upload a Word document containing LinkedIn profile URLs. The import will create a campaign and queue each profile as a list account.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Campaign Name
          </label>
          <input
            type="text"
            value={formData.campaignName}
            onChange={(e) => onFormChange({ campaignName: e.target.value })}
            placeholder="Optional campaign label"
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Scheduled Date
          </label>
          <input
            type="date"
            value={formData.scheduledDate}
            onChange={(e) => onFormChange({ scheduledDate: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
        <input
          type="checkbox"
          checked={formData.active}
          onChange={(e) => onFormChange({ active: e.target.checked })}
          className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
        />
        Active
      </label>

      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Word Document
        </label>
        <input
          type="file"
          accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          onChange={(e) => onFormChange({ docxFile: e.target.files?.[0] ?? null })}
          className="block w-full text-sm text-gray-700 dark:text-gray-300 file:mr-4 file:rounded-md file:border-0 file:bg-blue-600 file:px-4 file:py-2 file:text-white hover:file:bg-blue-700"
        />
        <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
          LinkedIn profile URLs can be present as visible text or in document hyperlinks.
        </p>
        {formData.docxFile && (
          <p className="mt-1 text-xs text-gray-600 dark:text-gray-300">
            Selected file: {formData.docxFile.name}
          </p>
        )}
      </div>
    </div>
  );
}