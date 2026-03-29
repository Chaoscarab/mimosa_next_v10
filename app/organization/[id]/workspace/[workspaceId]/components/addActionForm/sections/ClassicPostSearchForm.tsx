'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { useSocket } from '@/lib/socket/SocketProvider';
import { v4 as uuidv4 } from 'uuid';
import CPostSearchParamsList from './searchForm/structure/CPostSearch/CPostSearchParamsList';
import type { GetParams } from './searchForm/structure/CPostSearch/CPostSearchParamsList';
import type { ItemProperties } from './searchForm/input_fields/parameterSearch/ParameterItem';
import ParameterDisplay from './searchForm/input_fields/parameterSearch/parameterDisplay';
import SortBy from './searchForm/input_fields/unique_fields/sortBy';
import DatePosted from './searchForm/input_fields/unique_fields/datePosted';
import ContentType from './searchForm/input_fields/unique_fields/contentType';
import PostedBy from './searchForm/input_fields/unique_fields/postedBy';
import Mentioning from './searchForm/input_fields/unique_fields/mentioning';
import Author from './searchForm/input_fields/unique_fields/author';

// ── Types ────────────────────────────────────────────────────────────────────

interface SavedCPostSearch {
  id: string;
  name: string;
  keywords?: string;
  createdAt: string;
}

interface SampleResult {
  text?: string;
  author?: { name?: string; headline?: string; is_company?: boolean };
  date?: string;
  comment_counter?: number;
  reaction_counter?: number;
  share_url?: string;
  [key: string]: unknown;
}

interface ClassicPostSearchFormProps {
  mediaAccountId: string;
  workspaceId: string;
}

// ── Default search form state ────────────────────────────────────────────────
const EMPTY_SEARCH: Record<string, unknown> = {
  name: '',
  keywords: '',
};

// ── Component ────────────────────────────────────────────────────────────────
export default function ClassicPostSearchForm({
  mediaAccountId,
  workspaceId,
}: ClassicPostSearchFormProps) {
  const { data: session } = useSession();
  const socket = useSocket();
  const userId = session?.user?.id ?? '';

  const [selectedParams, setSelectedParams] = useState<ItemProperties[]>([]);
  const [searchValues, setSearchValues] = useState<Record<string, unknown>>({ ...EMPTY_SEARCH });

  // Saved data
  const [savedSearches, setSavedSearches] = useState<SavedCPostSearch[]>([]);
  const [isSavingSearch, setIsSavingSearch] = useState(false);

  // Sample results
  const [isFetchingSample, setIsFetchingSample] = useState(false);
  const [sampleResults, setSampleResults] = useState<SampleResult[]>([]);
  const [sampleError, setSampleError] = useState<string | null>(null);

  // ── Load saved data ──────────────────────────────────────────────────────
  const loadSavedSearches = useCallback(async () => {
    try {
      const res = await fetch(`/api/c-post-searches?mediaAccountId=${mediaAccountId}`);
      if (res.ok) {
        const data = await res.json();
        setSavedSearches(data.cPostSearches ?? []);
      }
    } catch (err) {
      console.error('Error loading classic post searches', err);
    }
  }, [mediaAccountId]);

  useEffect(() => {
    loadSavedSearches();
  }, [loadSavedSearches]);

  // ── Socket listener — v10 worker:event contract ──────────────────────────
  useEffect(() => {
    if (!socket) return;

    const handleWorkerEvent = (payload: { id: string; type: string; data: unknown }) => {
      if (payload.id !== mediaAccountId) return;

      const data = payload.data as any;

      if (payload.type === 'c_post_search_response') {
        if (data.status === 'results') {
          setSampleResults(data.data?.results ?? []);
          setSampleError(null);
          setIsFetchingSample(false);
        } else if (data.status === 'error') {
          setSampleError(data.message ?? 'Failed to fetch sample data');
          setSampleResults([]);
          setIsFetchingSample(false);
        }
      }
    };

    socket.on('worker:event', handleWorkerEvent);
    return () => { socket.off('worker:event', handleWorkerEvent); };
  }, [socket, mediaAccountId]);

  // ── Reset deselected param fields ────────────────────────────────────────
  useEffect(() => {
    const selectedFields = new Set(selectedParams.map((p) => p.field));
    setSearchValues((prev) => {
      const next = { ...prev };
      CPostSearchParamsList.forEach((param) => {
        if (selectedFields.has(param.field) || param.field === 'name') return;
        // Reset to appropriate default based on field
        if (param.field === 'posted_by') next[param.field] = {};
        else if (param.field === 'mentioning') next[param.field] = {};
        else if (param.field === 'author') next[param.field] = {};
        else next[param.field] = undefined;
      });
      return next;
    });
  }, [selectedParams]);

  // ── Field change helper ───────────────────────────────────────────────────
  const setField = useCallback((field: string, value: unknown) => {
    setSearchValues((prev) => ({ ...prev, [field]: value }));
  }, []);

  // ── Build search params for API (extract IDs from ParamObj arrays) ────────
  const buildSearchPayload = useCallback(() => {
    const clean: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(searchValues)) {
      if (v === undefined || v === null || v === '') continue;
      if (k === 'posted_by' || k === 'mentioning' || k === 'author') {
        const obj = v as Record<string, unknown>;
        const mapped: Record<string, unknown> = {};
        for (const [field, val] of Object.entries(obj)) {
          if (Array.isArray(val) && val.length > 0 && typeof val[0] === 'object' && 'id' in val[0]) {
            mapped[field] = val.map((item: { id: string }) => item.id);
          } else if (val !== undefined && val !== null && val !== false) {
            mapped[field] = val;
          }
        }
        if (Object.keys(mapped).length > 0) clean[k] = mapped;
      } else {
        clean[k] = v;
      }
    }
    return clean;
  }, [searchValues]);

  // ── Param input renderer ─────────────────────────────────────────────────
  const renderParamInput = useCallback((param: ItemProperties) => {
    const value = searchValues[param.field];
    const sharedIdProps = {
      mediaAccountId,
      workspaceId,
      userId,
    };

    switch (param.type) {
      case 'UniqueParam':
        if (param.field === 'sort_by') return <SortBy key={param.field} label={param.label} value={(value as any)} onChange={(v) => setField(param.field, v)} />;
        if (param.field === 'date_posted') return <DatePosted key={param.field} label={param.label} value={(value as any)} onChange={(v) => setField(param.field, v)} />;
        if (param.field === 'content_type') return <ContentType key={param.field} label={param.label} value={(value as any)} onChange={(v) => setField(param.field, v)} />;
        if (param.field === 'posted_by') return <PostedBy key={param.field} label={param.label} value={(value as any) ?? {}} onChange={(v) => setField(param.field, v)} {...sharedIdProps} />;
        if (param.field === 'mentioning') return <Mentioning key={param.field} label={param.label} value={(value as any) ?? {}} onChange={(v) => setField(param.field, v)} {...sharedIdProps} />;
        if (param.field === 'author') return <Author key={param.field} label={param.label} value={(value as any) ?? {}} onChange={(v) => setField(param.field, v)} {...sharedIdProps} />;
        return null;
      default:
        return null;
    }
  }, [searchValues, setField, socket, mediaAccountId, workspaceId, userId]);

  // ── Save search ──────────────────────────────────────────────────────────
  const saveSearch = async () => {
    const name = (searchValues.name as string)?.trim();
    if (!name) return;

    const payload = buildSearchPayload();

    setIsSavingSearch(true);
    try {
      const res = await fetch('/api/c-post-searches', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mediaAccountId, ...payload }),
      });
      if (res.ok) {
        await loadSavedSearches();
        setSearchValues({ ...EMPTY_SEARCH });
        setSelectedParams([]);
      }
    } catch (err) {
      console.error('Error saving classic post search', err);
    } finally {
      setIsSavingSearch(false);
    }
  };

  // ── Get sample data ──────────────────────────────────────────────────────
  const getSampleData = () => {
    if (!socket?.connected) {
      setSampleError('Socket not connected — please wait and retry.');
      return;
    }
    setIsFetchingSample(true);
    setSampleError(null);
    setSampleResults([]);

    const uuid = uuidv4();
    const payload = buildSearchPayload();
    socket.emit('action:submit', {
      mediaAccountId,
      type: 'c_post_search',
      data: { uuid, workspaceId, userId, searchParams: payload },
    });
  };

  // ── Load a saved search into the form ────────────────────────────────────
  const loadSearchForm = async (id: string) => {
    if (!id) return;
    try {
      const res = await fetch(`/api/c-post-searches/${id}`);
      if (res.ok) {
        const data = await res.json();
        // Convert stored ID arrays back to ParamObj arrays for posted_by, mentioning, author
        const formData = { ...data };
        for (const objField of ['posted_by', 'mentioning', 'author']) {
          if (formData[objField] && typeof formData[objField] === 'object') {
            const obj = { ...formData[objField] };
            for (const key of ['member', 'company']) {
              if (Array.isArray(obj[key])) {
                obj[key] = obj[key].map((id: string) => ({ id, label: id }));
              }
            }
            formData[objField] = obj;
          }
        }
        setSearchValues(formData);
        const newSelected = CPostSearchParamsList.filter((param) => {
          const v = (data as Record<string, unknown>)[param.field];
          if (Array.isArray(v)) return v.length > 0;
          if (v && typeof v === 'object' && !Array.isArray(v)) {
            return Object.values(v as Record<string, unknown>).some((sv) =>
              sv !== undefined && sv !== null && (!Array.isArray(sv) || sv.length > 0)
            );
          }
          if (typeof v === 'boolean') return true;
          return v !== undefined && v !== null && v !== '';
        }).map((p) => ({ label: p.label, field: p.field, type: p.type, needs_id: p.needs_id, suggested: p.suggested } as ItemProperties));
        setSelectedParams(newSelected);
      }
    } catch (err) {
      console.error('Error loading classic post search form', err);
    }
  };

  const socketConnected = !!socket?.connected;
  const suggestedParams = useMemo(() => CPostSearchParamsList.filter((p) => p.suggested), []);

  // ── Render ───────────────────────────────────────────────────────────────
  return (
    <div className="text-sm">
      <div className="space-y-4">
        {/* Search name */}
        <div>
          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
            Search Name <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={(searchValues.name as string) ?? ''}
            onChange={(e) => setField('name', e.target.value)}
            placeholder="Name this search…"
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* Keywords */}
        <div>
          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
            Keywords
          </label>
          <input
            type="text"
            value={(searchValues.keywords as string) ?? ''}
            onChange={(e) => setField('keywords', e.target.value)}
            placeholder="Search keywords…"
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* Load saved search */}
        {savedSearches.length > 0 && (
          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
              Load Saved Search
            </label>
            <select
              onChange={(e) => { if (e.target.value) loadSearchForm(e.target.value); }}
              defaultValue=""
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Select a saved search…</option>
              {savedSearches.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>
        )}

        {/* Parameter picker */}
        <ParameterDisplay
          fields={CPostSearchParamsList as any}
          selectedParams={selectedParams}
          setSelectedParams={setSelectedParams}
        />

        {/* Active param inputs */}
        {selectedParams.length > 0 && (
          <div className="space-y-3 pt-2 border-t border-gray-200 dark:border-gray-600">
            {selectedParams.map((param) => renderParamInput(param))}
          </div>
        )}

        {/* Sample + Save buttons */}
        <div className="flex gap-2 pt-2">
          <button
            type="button"
            onClick={getSampleData}
            disabled={isFetchingSample || !socketConnected}
            className="flex-1 px-3 py-2 text-sm font-medium border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isFetchingSample ? (
              <span className="flex items-center justify-center gap-2">
                <span className="animate-spin rounded-full h-3.5 w-3.5 border-2 border-blue-500 border-t-transparent" />
                Fetching…
              </span>
            ) : 'Get Sample Results'}
          </button>
          <button
            type="button"
            onClick={saveSearch}
            disabled={isSavingSearch || !((searchValues.name as string)?.trim())}
            className="flex-1 px-3 py-2 text-sm font-medium text-white bg-green-600 rounded-md hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isSavingSearch ? 'Saving…' : 'Save Search'}
          </button>
        </div>

        {/* Socket status hint */}
        {!socketConnected && (
          <p className="text-xs text-amber-500 dark:text-amber-400 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 inline-block" />
            Socket disconnected — sample results unavailable until reconnected.
          </p>
        )}

        {/* Sample error */}
        {sampleError && (
          <div className="p-3 border border-red-300 dark:border-red-700 bg-red-50 dark:bg-red-900/20 rounded-lg text-xs text-red-700 dark:text-red-300">
            {sampleError}
          </div>
        )}

        {/* Sample results */}
        {sampleResults.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">
              Sample Results ({sampleResults.length})
            </p>
            <div className="max-h-80 overflow-y-auto space-y-1.5 pr-1">
              {sampleResults.map((r, i) => (
                <div key={i} className="px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700/40 text-xs">
                  {r.author && (
                    <p className="font-medium text-gray-900 dark:text-white">
                      {r.author.name ?? 'Unknown'}
                      {r.author.is_company && <span className="ml-1 text-gray-400">(Company)</span>}
                    </p>
                  )}
                  {r.author?.headline && <p className="text-gray-500 dark:text-gray-400 truncate text-[11px]">{String(r.author.headline)}</p>}
                  {r.text && <p className="text-gray-300 mt-1 line-clamp-3">{String(r.text)}</p>}
                  <div className="flex gap-3 mt-1 text-gray-400 dark:text-gray-500">
                    {r.date && <span>{String(r.date)}</span>}
                    {r.reaction_counter !== undefined && <span>{r.reaction_counter} reactions</span>}
                    {r.comment_counter !== undefined && <span>{r.comment_counter} comments</span>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
