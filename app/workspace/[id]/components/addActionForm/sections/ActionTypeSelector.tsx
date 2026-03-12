'use client';

import type { ActionType } from '../types';

interface ActionOption {
  value: ActionType;
  label: string;
  description: string;
  disabled?: boolean;
}

const ACTION_OPTIONS: ActionOption[] = [
  { value: 'post',          label: 'Create Post',                   description: 'Schedule a social media post' },
  { value: 'snconnection',  label: 'SN Connection Request',         description: 'Sales Navigator targeted LinkedIn connection campaign' },
  { value: 'connection',    label: 'Basic Connection Request',      description: 'Simple LinkedIn connection request via socket' },
  { value: 'voicecontext',  label: 'Voice Context',                 description: 'Define your writing voice for AI-generated comments' },
  { value: 'testaction',    label: 'Test Action',                   description: 'Create a test action for debugging' },
  { value: 'invitetest',    label: 'Test LinkedIn Invite',          description: 'Test LinkedIn invitation via socket' },
];

interface ActionTypeSelectorProps {
  value: ActionType;
  onChange: (type: ActionType) => void;
}

export default function ActionTypeSelector({ value, onChange }: ActionTypeSelectorProps) {
  return (
    <div className="mb-6">
      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
        Select Action Type
      </label>
      <div className="grid grid-cols-1 gap-3">
        {ACTION_OPTIONS.map((option) => (
          <button
            key={option.value}
            type="button"
            disabled={option.disabled}
            onClick={() => !option.disabled && onChange(option.value)}
            className={`p-4 border rounded-lg text-left transition-colors ${
              value === option.value
                ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                : option.disabled
                ? 'border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700/50 opacity-50 cursor-not-allowed'
                : 'border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500 hover:bg-gray-50 dark:hover:bg-gray-700/30 cursor-pointer'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-gray-900 dark:text-white">
                {option.label}
              </span>
              {value === option.value && (
                <svg className="w-4 h-4 text-blue-500" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" />
                </svg>
              )}
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{option.description}</p>
          </button>
        ))}
      </div>
    </div>
  );
}
