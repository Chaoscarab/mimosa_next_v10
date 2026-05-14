'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useSocket } from '@/lib/socket/SocketProvider';
import { v4 as uuidv4 } from 'uuid';

type SearchType = 'sn' | 'classic';

interface SavedSearchOption {
  id: string;
  name: string;
  keywords?: string;
  createdAt?: string;
}

interface PreviewProfile {
  first_name?: string | null;
  last_name?: string | null;
  headline?: string | null;
  location?: string | null;
  occupation?: string | null;
  summary?: string | null;
  current_company?: string | null;
}

interface PreviewResultData {
  success: boolean;
  searchType: SearchType;
  savedSearch?: { id: string; name: string | null };
  profilesScanned?: number;
  selectedProfileId?: string;
  ownProfile?: PreviewProfile | null;
  targetProfile?: PreviewProfile | null;
  generatedMessage?: string | null;
  documentText?: string | null;
  message?: string;
}

interface LLMConnectionPreviewFormProps {
  mediaAccountId: string;
  workspaceId: string;
}

function sanitizeFileName(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'preview';
}

function ProfileCard({ title, profile }: { title: string; profile?: PreviewProfile | null }) {
  return (
    <div className="rounded-lg border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700/40 p-3">
      <p className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">{title}</p>
      {profile ? (
        <div className="mt-2 space-y-1 text-xs text-gray-700 dark:text-gray-200">
          <p className="font-medium text-gray-900 dark:text-white">
            {[profile.first_name, profile.last_name].filter(Boolean).join(' ') || 'Unknown'}
          </p>
          {profile.headline && <p>{profile.headline}</p>}
          {profile.current_company && <p>Company: {profile.current_company}</p>}
          {profile.location && <p>Location: {profile.location}</p>}
          {profile.occupation && <p>Occupation: {profile.occupation}</p>}
          {profile.summary && <p className="whitespace-pre-wrap text-gray-600 dark:text-gray-300">{profile.summary}</p>}
        </div>
      ) : (
        <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">No profile data returned.</p>
      )}
    </div>
  );
}

export default function LLMConnectionPreviewForm({
  mediaAccountId,
  workspaceId,
}: LLMConnectionPreviewFormProps) {
  const { data: session } = useSession();
  const socket = useSocket();
  const userId = session?.user?.id ?? '';

  const [searchType, setSearchType] = useState<SearchType>('sn');
  const [savedSearches, setSavedSearches] = useState<SavedSearchOption[]>([]);
  const [selectedSearchId, setSelectedSearchId] = useState('');
  const [loadingSearches, setLoadingSearches] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<PreviewResultData | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newSearchName, setNewSearchName] = useState('');
  const [newSearchKeywords, setNewSearchKeywords] = useState('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const loadSavedSearches = useCallback(async () => {
    setLoadingSearches(true);
    setError(null);
    try {
      const endpoint = searchType === 'sn'
        ? `/api/sn-people-searches?mediaAccountId=${mediaAccountId}`
        : `/api/c-people-searches?mediaAccountId=${mediaAccountId}`;
      const res = await fetch(endpoint);
      if (!res.ok) {
        throw new Error('Failed to load saved searches');
      }

      const data = await res.json();
      const items = searchType === 'sn'
        ? (data.snPeopleSearches ?? [])
        : (data.cPeopleSearches ?? []);
      setSavedSearches(items);
    } catch (loadError) {
      setSavedSearches([]);
      setError(loadError instanceof Error ? loadError.message : 'Failed to load saved searches');
    } finally {
      setLoadingSearches(false);
    }
  }, [mediaAccountId, searchType]);

  useEffect(() => {
    setSelectedSearchId('');
    setPreview(null);
    setShowCreateForm(false);
    setCreateError(null);
    loadSavedSearches();
  }, [loadSavedSearches]);

  const handleCreateSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setCreateError(null);
    try {
      const endpoint = searchType === 'sn'
        ? '/api/sn-people-searches'
        : '/api/c-people-searches';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mediaAccountId,
          name: newSearchName,
          keywords: newSearchKeywords,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to create search');
      }

      const created = await res.json();
      setSavedSearches((prev) => [created, ...prev]);
      setSelectedSearchId(created.id);
      setShowCreateForm(false);
      setNewSearchName('');
      setNewSearchKeywords('');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to create search';
      setCreateError(message);
    } finally {
      setCreating(false);
    }
  };

  useEffect(() => {
    if (!socket) return;

    const handleWorkerEvent = (payload: { id: string; type: string; data: unknown }) => {
      if (payload.id !== mediaAccountId || payload.type !== 'preview_connection_request_response') {
        return;
      }

      const data = payload.data as {
        uuid?: string;
        status?: string;
        data?: PreviewResultData;
        message?: string;
      };

      if (data.status === 'processing') {
        setIsGenerating(true);
        setError(null);
        return;
      }

      if (data.status === 'results') {
        setPreview(data.data ?? null);
        setError(null);
        setIsGenerating(false);
        return;
      }

      if (data.status === 'error') {
        setError(data.message ?? 'Preview generation failed');
        setIsGenerating(false);
      }
    };

    socket.on('worker:event', handleWorkerEvent);
    return () => {
      socket.off('worker:event', handleWorkerEvent);
    };
  }, [socket, mediaAccountId]);

  const generatePreview = () => {
    if (!socket?.connected) {
      setError('Socket not connected — please wait and retry.');
      return;
    }

    if (!selectedSearchId || !userId) {
      setError('Select a saved search before generating a preview.');
      return;
    }

    setIsGenerating(true);
    setError(null);
    setPreview(null);

    socket.emit('action:submit', {
      mediaAccountId,
      type: 'preview_connection_request',
      data: {
        uuid: uuidv4(),
        workspaceId,
        userId,
        searchType,
        peopleSearchId: selectedSearchId,
      },
    });
  };

  const downloadPreview = () => {
    if (!preview?.documentText) return;

    const selectedSearch = savedSearches.find((item) => item.id === selectedSearchId);
    const fileName = `llm-connection-preview-${searchType}-${sanitizeFileName(selectedSearch?.name ?? 'search')}.txt`;
    const blob = new Blob([preview.documentText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.click();
    URL.revokeObjectURL(url);
  };

  const socketConnected = !!socket?.connected;
  const selectedSearch = useMemo(
    () => savedSearches.find((item) => item.id === selectedSearchId) ?? null,
    [savedSearches, selectedSearchId]
  );

  return (
    <div className="space-y-4 text-sm">
      <div>
        <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">
          Search Type
        </label>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setSearchType('sn')}
            className={`rounded-md border px-3 py-2 text-left text-sm transition-colors ${
              searchType === 'sn'
                ? 'border-blue-500 bg-blue-50 text-blue-700 dark:bg-blue-900/20 dark:text-blue-300'
                : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-200 dark:hover:bg-gray-600'
            }`}
          >
            Sales Navigator
          </button>
          <button
            type="button"
            onClick={() => setSearchType('classic')}
            className={`rounded-md border px-3 py-2 text-left text-sm transition-colors ${
              searchType === 'classic'
                ? 'border-blue-500 bg-blue-50 text-blue-700 dark:bg-blue-900/20 dark:text-blue-300'
                : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-200 dark:hover:bg-gray-600'
            }`}
          >
            Classic Search
          </button>
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
          Saved Search <span className="text-red-500">*</span>
        </label>
        <select
          value={selectedSearchId}
          onChange={(event) => setSelectedSearchId(event.target.value)}
          className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
          disabled={loadingSearches}
        >
          <option value="">{loadingSearches ? 'Loading searches…' : 'Select a saved search…'}</option>
          {savedSearches.map((search) => (
            <option key={search.id} value={search.id}>
              {search.name}
            </option>
          ))}
        </select>
        <div className="mt-2">
          <button
            type="button"
            className="text-xs text-blue-600 underline dark:text-blue-400"
            onClick={() => setShowCreateForm((v) => !v)}
          >
            {showCreateForm ? 'Cancel' : `Create new ${searchType === 'sn' ? 'Sales Navigator' : 'Classic'} search`}
          </button>
        </div>
        {showCreateForm && (
          <form onSubmit={handleCreateSearch} className="mt-2 space-y-2 rounded border border-gray-200 bg-gray-50 p-3 dark:border-gray-600 dark:bg-gray-800/40">
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">Name</label>
              <input
                className="w-full rounded border border-gray-300 px-2 py-1 text-sm dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                value={newSearchName}
                onChange={e => setNewSearchName(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">Keywords</label>
              <input
                className="w-full rounded border border-gray-300 px-2 py-1 text-sm dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                value={newSearchKeywords}
                onChange={e => setNewSearchKeywords(e.target.value)}
              />
            </div>
            {createError && <div className="text-xs text-red-600 dark:text-red-400">{createError}</div>}
            <button
              type="submit"
              className="rounded bg-blue-600 px-3 py-1 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
              disabled={creating || !newSearchName}
            >
              {creating ? 'Creating…' : 'Create Search'}
            </button>
          </form>
        )}
      </div>

      <div className="rounded-lg border border-gray-200 bg-gray-50 p-3 text-xs text-gray-600 dark:border-gray-600 dark:bg-gray-700/30 dark:text-gray-300">
        Runs one LLM preview only: fetches the first eligible profile from the selected search, loads that profile, generates a connection request note, and returns a downloadable text file without sending anything to LinkedIn.
      </div>

      <button
        type="button"
        onClick={generatePreview}
        disabled={isGenerating || !selectedSearchId || !socketConnected}
        className="w-full rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isGenerating ? 'Generating Preview…' : 'Generate LLM Preview'}
      </button>

      {!socketConnected && (
        <p className="text-xs text-amber-500 dark:text-amber-400">
          Socket disconnected — preview generation is unavailable until reconnected.
        </p>
      )}

      {error && (
        <div className="rounded-lg border border-red-300 bg-red-50 p-3 text-xs text-red-700 dark:border-red-700 dark:bg-red-900/20 dark:text-red-300">
          {error}
        </div>
      )}

      {preview && (
        <div className="space-y-4 rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-600 dark:bg-gray-800/60">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">Preview Result</p>
              <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                {selectedSearch?.name ?? preview.savedSearch?.name ?? 'Saved Search'}
              </h3>
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                Search type: {preview.searchType === 'sn' ? 'Sales Navigator' : 'Classic'}
                {typeof preview.profilesScanned === 'number' ? ` • Eligible scanned: ${preview.profilesScanned}` : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={downloadPreview}
              disabled={!preview.documentText}
              className="rounded-md border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-200 dark:hover:bg-gray-600"
            >
              Download .txt
            </button>
          </div>

          {preview.generatedMessage ? (
            <>
              <div className="grid gap-3 md:grid-cols-2">
                <ProfileCard title="Sender" profile={preview.ownProfile} />
                <ProfileCard title="Target" profile={preview.targetProfile} />
              </div>

              <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 dark:border-blue-800 dark:bg-blue-900/20">
                <p className="text-xs font-medium uppercase tracking-wide text-blue-700 dark:text-blue-300">
                  Generated Connection Request
                </p>
                <p className="mt-2 whitespace-pre-wrap text-sm text-gray-900 dark:text-white">
                  {preview.generatedMessage}
                </p>
              </div>
            </>
          ) : (
            <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-700 dark:bg-amber-900/20 dark:text-amber-200">
              {preview.message ?? 'No eligible profile was found for this preview.'}
            </div>
          )}
        </div>
      )}
    </div>
  );
}