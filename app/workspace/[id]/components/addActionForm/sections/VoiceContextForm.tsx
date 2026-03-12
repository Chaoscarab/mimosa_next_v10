'use client';

import { useState, useEffect, useCallback } from 'react';
import type { Socket } from 'socket.io-client';
import type { VoiceContextFormData, VoiceContextSummaryResponse } from '../types';
import { upsertVoiceContext } from '@/global_actions/database/voiceContextCRUD';
import { getVoiceContext } from '@/global_actions/database/voiceContextCRUD';

// ── Socket event contract ────────────────────────────────────────────────────
// Emit:  action:submit  { mediaAccountId, type: 'generate_voice_summary', data: { uuid, workspaceId, textSample1, textSample2, textSample3 } }
// Recv:  worker:event   { id: mediaAccountId, type: 'voice_summary_response', data: VoiceContextSummaryResponse }

const MAX_WORDS = 300;

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

interface VoiceContextFormProps {
  socket: Socket | null;
  mediaAccountId: string;
  workspaceId: string;
  onSaved?: () => void;
}

export default function VoiceContextForm({
  socket,
  mediaAccountId,
  workspaceId,
  onSaved,
}: VoiceContextFormProps) {
  const [formData, setFormData] = useState<VoiceContextFormData>({
    textSample1: '',
    textSample2: '',
    textSample3: '',
    styleSummary: '',
  });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loadingExisting, setLoadingExisting] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [summaryResponse, setSummaryResponse] = useState<VoiceContextSummaryResponse | null>(null);

  // ── Load existing voice context on mount ──────────────────────────────────
  useEffect(() => {
    (async () => {
      try {
        const { result } = await getVoiceContext(mediaAccountId);
        if (result) {
          setFormData({
            textSample1: result.textSample1 || '',
            textSample2: result.textSample2 || '',
            textSample3: result.textSample3 || '',
            styleSummary: result.styleSummary || '',
          });
        }
      } catch {
        // No existing context — start fresh
      } finally {
        setLoadingExisting(false);
      }
    })();
  }, [mediaAccountId]);

  // ── Listen for voice_summary_response via the shared worker:event channel ──
  useEffect(() => {
    if (!socket) return;

    const handler = (payload: { id: string; type: string; data: VoiceContextSummaryResponse }) => {
      if (payload.id !== mediaAccountId) return;
      if (payload.type !== 'voice_summary_response') return;

      const response = payload.data;
      setSummaryResponse(response);

      if (response.status === 'success' && response.summary) {
        setFormData((prev) => ({ ...prev, styleSummary: response.summary! }));
      }
      if (response.status === 'error') {
        setError(response.message || 'Failed to generate style summary.');
      }
      setLoading(false);
    };

    socket.on('worker:event', handler);
    return () => { socket.off('worker:event', handler); };
  }, [socket, mediaAccountId]);

  const handleFieldChange = (field: keyof VoiceContextFormData, value: string) => {
    setError(null);
    setSuccess(null);
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  // ── Get Style Summary (sends to worker via socket) ────────────────────────
  const handleGetSummary = useCallback(() => {
    setError(null);
    setSuccess(null);

    if (!formData.textSample1.trim() || !formData.textSample2.trim() || !formData.textSample3.trim()) {
      setError('All three text samples are required to generate a style summary.');
      return;
    }

    for (const [idx, sample] of [formData.textSample1, formData.textSample2, formData.textSample3].entries()) {
      if (countWords(sample) > MAX_WORDS) {
        setError(`Text sample ${idx + 1} exceeds the ${MAX_WORDS} word limit.`);
        return;
      }
    }

    if (!socket?.connected) {
      setError('Socket not connected — please wait and retry.');
      return;
    }

    const uuid = `voicectx_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    socket.emit('action:submit', {
      mediaAccountId,
      type: 'generate_voice_summary',
      data: {
        uuid,
        workspaceId,
        textSample1: formData.textSample1.trim(),
        textSample2: formData.textSample2.trim(),
        textSample3: formData.textSample3.trim(),
      },
    });

    setSummaryResponse({ uuid, status: 'pending', message: 'Generating style summary…' });
    setLoading(true);
  }, [socket, mediaAccountId, workspaceId, formData]);

  // ── Save voice context to database ────────────────────────────────────────
  const handleSave = useCallback(async () => {
    setError(null);
    setSuccess(null);

    if (!formData.textSample1.trim() || !formData.textSample2.trim() || !formData.textSample3.trim()) {
      setError('All three text samples are required.');
      return;
    }

    if (!formData.styleSummary.trim()) {
      setError('Please generate a style summary first before saving.');
      return;
    }

    setSaving(true);
    try {
      const { result, error: saveError } = await upsertVoiceContext({
        mediaAccountId,
        textSample1: formData.textSample1.trim(),
        textSample2: formData.textSample2.trim(),
        textSample3: formData.textSample3.trim(),
        styleSummary: formData.styleSummary.trim(),
      });

      if (saveError) {
        setError(typeof saveError === 'string' ? saveError : 'Failed to save voice context.');
      } else {
        setSuccess('Voice context saved successfully!');
        onSaved?.();
      }
    } catch {
      setError('An unexpected error occurred while saving.');
    } finally {
      setSaving(false);
    }
  }, [mediaAccountId, formData, onSaved]);

  if (loadingExisting) {
    return (
      <div className="mb-6 p-4 border border-gray-200 dark:border-gray-600 rounded-lg">
        <p className="text-sm text-gray-500 dark:text-gray-400">Loading voice context…</p>
      </div>
    );
  }

  const wordCounts = [
    countWords(formData.textSample1),
    countWords(formData.textSample2),
    countWords(formData.textSample3),
  ];

  return (
    <div className="mb-6 p-4 border-2 border-purple-500 rounded-lg bg-purple-50 dark:bg-purple-900/10">
      <h3 className="text-sm font-semibold text-purple-700 dark:text-purple-300 uppercase tracking-wide mb-3">
        Voice Context
      </h3>
      <p className="text-xs text-gray-600 dark:text-gray-400 mb-4">
        Provide three writing samples (max {MAX_WORDS} words each) to define your writing voice.
        The AI will analyze them and generate a style summary used for comment generation.
      </p>

      {/* Text sample fields */}
      {(['textSample1', 'textSample2', 'textSample3'] as const).map((field, idx) => (
        <div key={field} className="mb-4">
          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
            Text Sample {idx + 1} <span className="text-red-500">*</span>
            <span className={`float-right font-normal ${
              wordCounts[idx] > MAX_WORDS ? 'text-red-500' : 'text-gray-400 dark:text-gray-500'
            }`}>
              {wordCounts[idx]}/{MAX_WORDS} words
            </span>
          </label>
          <textarea
            value={formData[field]}
            onChange={(e) => handleFieldChange(field, e.target.value)}
            placeholder={`Paste a writing sample (e.g., a LinkedIn post, email, article excerpt)…`}
            rows={5}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-colors resize-y"
          />
        </div>
      ))}

      {/* Get Style Summary button */}
      <button
        type="button"
        onClick={handleGetSummary}
        disabled={loading || !socket?.connected}
        className="w-full px-4 py-2 text-sm font-medium text-white bg-purple-600 rounded-md hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors mb-4"
      >
        {loading ? 'Generating Summary…' : 'Get Style Summary'}
      </button>

      {/* Style Summary display/edit */}
      {(formData.styleSummary || summaryResponse) && (
        <div className="mb-4">
          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
            Style Summary
            {summaryResponse?.status === 'pending' && (
              <span className="ml-2 text-yellow-600 dark:text-yellow-400 font-normal">
                Generating…
              </span>
            )}
          </label>
          <textarea
            value={formData.styleSummary}
            onChange={(e) => handleFieldChange('styleSummary', e.target.value)}
            placeholder="Style summary will appear here after generation…"
            rows={8}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-colors resize-y"
          />
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Success */}
      {success && (
        <div className="mb-4 p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg text-xs text-green-700 dark:text-green-300">
          {success}
        </div>
      )}

      {/* Save button */}
      <button
        type="button"
        onClick={handleSave}
        disabled={saving || !formData.styleSummary.trim()}
        className="w-full px-4 py-2 text-sm font-medium text-white bg-green-600 rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {saving ? 'Saving…' : 'Save Voice Context'}
      </button>
    </div>
  );
}
