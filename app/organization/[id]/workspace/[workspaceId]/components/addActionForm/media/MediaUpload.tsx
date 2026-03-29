'use client';

import { useRef, useState } from 'react';
import type { MediaFileEntry } from '../types';

interface MediaUploadProps {
  files: MediaFileEntry[];
  onChange: (files: MediaFileEntry[]) => void;
}

export default function MediaUpload({ files, onChange }: MediaUploadProps) {
  const [isDragOver, setIsDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const processFiles = (raw: File[]) => {
    const next: MediaFileEntry[] = [];
    for (const file of raw) {
      if (file.size > 300 * 1024 * 1024) {
        alert(`"${file.name}" exceeds the 300 MB limit.`);
        continue;
      }
      const isImage = file.type.startsWith('image/');
      const isVideo = file.type.startsWith('video/');
      if (!isImage && !isVideo) {
        alert(`"${file.name}" is not a supported image or video file.`);
        continue;
      }
      next.push({ file, preview: URL.createObjectURL(file), type: isImage ? 'image' : 'video' });
    }
    onChange([...files, ...next]);
  };

  const remove = (index: number) => {
    URL.revokeObjectURL(files[index].preview);
    onChange(files.filter((_, i) => i !== index));
  };

  return (
    <div className="mb-4">
      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
        Media Files
      </label>

      {/* Drop zone */}
      <div
        onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
        onDragLeave={(e) => { e.preventDefault(); setIsDragOver(false); }}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragOver(false);
          processFiles(Array.from(e.dataTransfer.files));
        }}
        onClick={() => inputRef.current?.click()}
        className={`relative border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${
          isDragOver
            ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
            : 'border-gray-300 dark:border-gray-600 hover:border-gray-400 dark:hover:border-gray-500'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept="image/*,video/*"
          className="hidden"
          onChange={(e) => e.target.files && processFiles(Array.from(e.target.files))}
        />
        <svg className="w-8 h-8 mx-auto text-gray-400 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
            d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Drag &amp; drop or <span className="text-blue-500 underline">browse</span>
        </p>
        <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">Images and videos up to 300 MB</p>
      </div>

      {/* Previews */}
      {files.length > 0 && (
        <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-4">
          {files.map((mf, i) => (
            <div key={i} className="relative group rounded-lg overflow-hidden border border-gray-200 dark:border-gray-600">
              {mf.type === 'image' ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={mf.preview} alt={mf.file.name} className="w-full h-24 object-cover" />
              ) : (
                <video src={mf.preview} className="w-full h-24 object-cover" muted />
              )}
              <button
                type="button"
                onClick={() => remove(i)}
                className="absolute top-1 right-1 p-0.5 rounded-full bg-red-600 text-white opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
              <p className="text-xs text-gray-500 dark:text-gray-400 truncate px-1 py-0.5">{mf.file.name}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
