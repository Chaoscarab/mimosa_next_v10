'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { useSocket } from '@/lib/socket/SocketProvider';
import { v4 as uuidv4 } from 'uuid';

import CCompanySearchParamsList from './searchForm/structure/CCompanySearch/CCompanySearchParamsList';
import type { GetParams } from './searchForm/structure/CCompanySearch/CCompanySearchParamsList';
import type { ItemProperties } from './searchForm/input_fields/parameterSearch/ParameterItem';
import ParameterDisplay from './searchForm/input_fields/parameterSearch/parameterDisplay';
import StringField from './searchForm/input_fields/stringField';
import BooleanField from './searchForm/input_fields/booleanField';
import IdArrayParam from './searchForm/input_fields/idArrayParam';
import CompanyHeadcount from './searchForm/input_fields/unique_fields/companyHeadcount';

// ── Types ────────────────────────────────────────────────────────────────────

interface SavedCCompanySearch {
  id: string;
  name: string;
  keywords?: string;
  createdAt: string;
}

interface SampleResult {
  name?: string;
  industry?: string;
  location?: string;
  summary?: string;
  followers_count?: number;
  job_offers_count?: number;
  [key: string]: unknown;
}

interface ClassicCompanySearchFormProps {
  mediaAccountId: string;
  workspaceId: string;
}

// ── Default search form state ────────────────────────────────────────────────
const EMPTY_SEARCH: Record<string, unknown> = {
  name: '',
  keywords: '',
};

// ── Component ────────────────────────────────────────────────────────────────
export default function ClassicCompanySearchForm({
  mediaAccountId,
  workspaceId,
}: ClassicCompanySearchFormProps) {
  const { data: session } = useSession();
  const socket = useSocket();
  const userId = session?.user?.id ?? '';

  const [selectedParams, setSelectedParams] = useState<ItemProperties[]>([]);
  const [searchValues, setSearchValues] = useState<Record<string, unknown>>({ ...EMPTY_SEARCH });

  // Saved data
  const [savedSearches, setSavedSearches] = useState<SavedCCompanySearch[]>([]);
  const [isSavingSearch, setIsSavingSearch] = useState(false);

  // Sample results
  const [isFetchingSample, setIsFetchingSample] = useState(false);
  const [sampleResults, setSampleResults] = useState<SampleResult[]>([]);
  const [sampleError, setSampleError] = useState<string | null>(null);

  // ── Load saved data ──────────────────────────────────────────────────────
  const loadSavedSearches = useCallback(async () => {
    try {
      const res = await fetch(`/api/c-company-searches?mediaAccountId=${mediaAccountId}`);
      if (res.ok) {
        const data = await res.json();
        setSavedSearches(data.cCompanySearches ?? []);
      }
    } catch (err) {
      console.error('Error loading classic company searches', err);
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

      if (payload.type === 'c_company_search_response') {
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
      CCompanySearchParamsList.forEach((param) => {
        if (selectedFields.has(param.field) || param.field === 'name') return;
        if (param.type === 'BoolParam') next[param.field] = undefined;
        else if (param.type === 'StringsArrParam' || param.type === 'UniqueParam') next[param.field] = [];
        else if (param.type === 'StringParam') next[param.field] = '';
      });
      return next;
    });
  }, [selectedParams]);

  // ── Field change helper ───────────────────────────────────────────────────
  const setField = useCallback((field: string, value: unknown) => {
    setSearchValues((prev) => ({ ...prev, [field]: value }));
  }, []);

  // ── Param input renderer ─────────────────────────────────────────────────
  const renderParamInput = useCallback((param: ItemProperties) => {
    const value = searchValues[param.field];
    const sharedIdProps = {
      socket,
      mediaAccountId,
      workspaceId,
      userId,
    };

    switch (param.type) {
      case 'StringParam':
        return (
          <StringField
            key={param.field}
            label={param.label}
            value={(value as string) ?? ''}
            onChange={(v) => setField(param.field, v)}
          />
        );
      case 'BoolParam':
        return (
          <BooleanField
            key={param.field}
            label={param.label}
            value={value === undefined ? undefined : Boolean(value)}
            onChange={(v) => setField(param.field, v)}
          />
        );
      case 'StringsArrParam':
        return (
          <IdArrayParam
            key={param.field}
            label={param.label}
            value={(value as any[]) ?? []}
            onChange={(v) => setField(param.field, v)}
            needs_id={param.needs_id}
            field={param.field}
            {...sharedIdProps}
          />
        );
      case 'UniqueParam':
        if (param.field === 'company_headcount') return <CompanyHeadcount key={param.field} label={param.label} value={(value as any) ?? []} onChange={(v) => setField(param.field, v)} />;
        return null;
      default:
        return null;
    }
  }, [searchValues, setField, socket, mediaAccountId, workspaceId, userId]);

  // ── Save search ──────────────────────────────────────────────────────────
  const saveSearch = async () => {
    const name = (searchValues.name as string)?.trim();
    if (!name) return;

    const clean: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(searchValues)) {
      if (v === undefined || v === null) continue;
      if (Array.isArray(v) && v.length === 0) continue;
      clean[k] = v;
    }

    setIsSavingSearch(true);
    try {
      const res = await fetch('/api/c-company-searches', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mediaAccountId, ...clean }),
      });
      if (res.ok) {
        await loadSavedSearches();
        setSearchValues({ ...EMPTY_SEARCH });
        setSelectedParams([]);
      }
    } catch (err) {
      console.error('Error saving classic company search', err);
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
    socket.emit('action:submit', {
      mediaAccountId,
      type: 'c_company_search',
      data: { uuid, workspaceId, userId, searchParams: searchValues },
    });
  };

  // ── Load a saved search into the form ────────────────────────────────────
  const loadSearchForm = async (id: string) => {
    if (!id) return;
    try {
      const res = await fetch(`/api/c-company-searches/${id}`);
      if (res.ok) {
        const data = await res.json();
        setSearchValues(data);
        const newSelected = CCompanySearchParamsList.filter((param) => {
          const v = (data as Record<string, unknown>)[param.field];
          if (Array.isArray(v)) return v.length > 0;
          if (typeof v === 'boolean') return true;
          return v !== undefined && v !== null && v !== '';
        }).map((p) => ({ label: p.label, field: p.field, type: p.type, needs_id: p.needs_id, suggested: p.suggested } as ItemProperties));
        setSelectedParams(newSelected);
      }
    } catch (err) {
      console.error('Error loading classic company search form', err);
    }
  };

  const socketConnected = !!socket?.connected;
  const suggestedParams = useMemo(() => CCompanySearchParamsList.filter((p) => p.suggested), []);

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
          fields={CCompanySearchParamsList as any}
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
            <div className="max-h-60 overflow-y-auto space-y-1.5 pr-1">
              {sampleResults.map((r, i) => (
                <div key={i} className="px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700/40 text-xs">
                  <p className="font-medium text-gray-900 dark:text-white">{r.name ?? 'Unknown'}</p>
                  {r.industry && <p className="text-gray-500 dark:text-gray-400">{String(r.industry)}</p>}
                  {r.location && <p className="text-gray-400 dark:text-gray-500">{String(r.location)}</p>}
                  {(r.followers_count !== undefined || r.job_offers_count !== undefined) && (
                    <p className="text-gray-400 dark:text-gray-500">
                      {r.followers_count !== undefined && `${r.followers_count.toLocaleString()} followers`}
                      {r.followers_count !== undefined && r.job_offers_count !== undefined && ' · '}
                      {r.job_offers_count !== undefined && `${r.job_offers_count} job offers`}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
