'use client';

import React from 'react';

interface WorkerControlsProps {
  mediaAccountId: string;
  workerStatus?: string;
  onStart: (mediaAccountId: string) => void;
  onPause: (mediaAccountId: string) => void;
  onResume: (mediaAccountId: string) => void;
  onStop: (mediaAccountId: string) => void;
}

export default function WorkerControls({
  mediaAccountId,
  workerStatus,
  onStart,
  onPause,
  onResume,
  onStop,
}: WorkerControlsProps) {
  const isRunning = workerStatus === 'running';
  const isPaused = workerStatus === 'paused';
  const isIdle = workerStatus === 'idle';
  const isStopped =
    !workerStatus ||
    workerStatus === 'process shutdown' ||
    workerStatus === 'shutting_down';

  return (
    <div className="flex items-center space-x-1">
      {/* Play / Resume */}
      <button
        onClick={() => {
          if (isStopped) onStart(mediaAccountId);
          else if (isPaused) onResume(mediaAccountId);
        }}
        disabled={isRunning || isIdle}
        className={`p-1.5 rounded-md transition-all ${
          isRunning || isIdle
            ? 'bg-gray-100 dark:bg-gray-700 text-gray-400 dark:text-gray-600 cursor-not-allowed'
            : 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 hover:bg-green-200 dark:hover:bg-green-900/50'
        }`}
        title={
          isStopped
            ? 'Start worker'
            : isPaused
            ? 'Resume worker'
            : 'Worker is running'
        }
      >
        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
          <path d="M8 5v14l11-7z" />
        </svg>
      </button>

      {/* Pause */}
      <button
        onClick={() => onPause(mediaAccountId)}
        disabled={!isRunning && !isIdle}
        className={`p-1.5 rounded-md transition-all ${
          !isRunning && !isIdle
            ? 'bg-gray-100 dark:bg-gray-700 text-gray-400 dark:text-gray-600 cursor-not-allowed'
            : 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-600 dark:text-yellow-400 hover:bg-yellow-200 dark:hover:bg-yellow-900/50'
        }`}
        title={isRunning || isIdle ? 'Pause worker' : 'Worker is not running'}
      >
        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
          <path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z" />
        </svg>
      </button>

      {/* Stop */}
      <button
        onClick={() => onStop(mediaAccountId)}
        disabled={isStopped}
        className={`p-1.5 rounded-md transition-all ${
          isStopped
            ? 'bg-gray-100 dark:bg-gray-700 text-gray-400 dark:text-gray-600 cursor-not-allowed'
            : 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 hover:bg-red-200 dark:hover:bg-red-900/50'
        }`}
        title={isStopped ? 'Worker is stopped' : 'Stop worker'}
      >
        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
          <path d="M6 6h12v12H6z" />
        </svg>
      </button>
    </div>
  );
}
