'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useSocket } from '@/lib/socket/SocketProvider';
import { v4 as uuidv4 } from 'uuid';
import SNPeopleSearchParamsList from './searchForm/structure/SNPeopleSearch/SNPeopleSearchParamsList';
import CPeopleSearchParamsList from './searchForm/structure/CPeopleSearch/CPeopleSearchParamsList';
import type { ItemProperties } from './searchForm/input_fields/parameterSearch/ParameterItem';
import ParameterDisplay from './searchForm/input_fields/parameterSearch/parameterDisplay';
import StringField from './searchForm/input_fields/stringField';
import BooleanField from './searchForm/input_fields/booleanField';
import MinMaxArr from './searchForm/input_fields/minMaxArr';
import IncludeExcludeString from './searchForm/input_fields/includeExcludeString';
import IncludeExcludeStringSimple from './searchForm/input_fields/includeExcludeStringSimple';
import IdArrayParam from './searchForm/input_fields/idArrayParam';
import ProfileLanguage from './searchForm/input_fields/unique_fields/profileLanguage';
import CompanyType from './searchForm/input_fields/unique_fields/companyType';
import NetworkDistance from './searchForm/input_fields/unique_fields/networkDistance';
import CompanyHeadcount from './searchForm/input_fields/unique_fields/companyHeadcount';
import Seniority from './searchForm/input_fields/unique_fields/seniority';
import ClassicNetworkDistance from './searchForm/input_fields/unique_fields/classicNetworkDistance';
import OpenTo from './searchForm/input_fields/unique_fields/openTo';
import AdvancedKeywords from './searchForm/input_fields/unique_fields/advancedKeywords';

type SearchType = 'sn' | 'classic';

interface SavedSearchOption {
  id: string;
  name: string;
  keywords?: string;
  createdAt?: string;
}

interface SampleResult {
  name?: string;
  headline?: string;
  location?: string;
  [key: string]: unknown;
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

const EMPTY_SEARCH: Record<string, unknown> = {
  name: '',
  keywords: '',
};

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
  const [selectedLoadSearchId, setSelectedLoadSearchId] = useState('');
  const [selectedParams, setSelectedParams] = useState<ItemProperties[]>([]);
  const [searchValues, setSearchValues] = useState<Record<string, unknown>>({ ...EMPTY_SEARCH });
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [isFetchingSample, setIsFetchingSample] = useState(false);
  const [sampleResults, setSampleResults] = useState<SampleResult[]>([]);
  const [sampleError, setSampleError] = useState<string | null>(null);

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
    setSampleError(null);
    setSampleResults([]);
    setSelectedLoadSearchId('');
    setSelectedParams([]);
    setSearchValues({ ...EMPTY_SEARCH });
    loadSavedSearches();
  }, [loadSavedSearches]);

  useEffect(() => {
    const selectedFields = new Set(selectedParams.map((p) => p.field));
    setSearchValues((prev) => {
      const next = { ...prev };
      const paramsList = searchType === 'sn' ? SNPeopleSearchParamsList : CPeopleSearchParamsList;

      paramsList.forEach((param) => {
        if (selectedFields.has(param.field) || param.field === 'name') return;

        if (searchType === 'sn') {
          if (param.type === 'BoolParam') next[param.field] = undefined;
          else if (param.type === 'InExParam') next[param.field] = { include: [], exclude: [] };
          else if (param.type === 'StringsArrParam' || param.type === 'UniqueParam' || param.type === 'MinMaxArr') next[param.field] = [];
          else if (param.type === 'StringParam') next[param.field] = '';
        } else {
          if (param.type === 'StringsArrParam' || param.type === 'UniqueParam') next[param.field] = [];
          else if (param.type === 'StringParam') next[param.field] = '';
        }
      });

      return next;
    });
  }, [searchType, selectedParams]);

  const setField = useCallback((field: string, value: unknown) => {
    setSearchValues((prev) => ({ ...prev, [field]: value }));
  }, []);

  const renderParamInput = useCallback((param: ItemProperties) => {
    const value = searchValues[param.field];
    const sharedIdProps = {
      socket,
      mediaAccountId,
      workspaceId,
      userId,
    };

    if (searchType === 'sn') {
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
        case 'MinMaxArr':
          return (
            <MinMaxArr
              key={param.field}
              label={param.label}
              value={(value as any[]) ?? []}
              onChange={(v) => setField(param.field, v)}
            />
          );
        case 'InExParam':
          if (param.field === 'seniority') {
            return (
              <IncludeExcludeStringSimple
                key={param.field}
                label={param.label}
                value={(value as any) ?? { include: [], exclude: [] }}
                onChange={(v) => setField(param.field, v)}
              />
            );
          }
          return (
            <IncludeExcludeString
              key={param.field}
              label={param.label}
              value={(value as any) ?? { include: [], exclude: [] }}
              onChange={(v) => setField(param.field, v)}
              needs_id={param.needs_id}
              field={param.field}
              {...sharedIdProps}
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
          if (param.field === 'profile_language') return <ProfileLanguage key={param.field} label={param.label} value={(value as any) ?? []} onChange={(v) => setField(param.field, v)} />;
          if (param.field === 'company_type') return <CompanyType key={param.field} label={param.label} value={(value as any) ?? []} onChange={(v) => setField(param.field, v)} />;
          if (param.field === 'network_distance') return <NetworkDistance key={param.field} label={param.label} value={(value as any) ?? []} onChange={(v) => setField(param.field, v)} />;
          if (param.field === 'company_headcount') return <CompanyHeadcount key={param.field} label={param.label} value={(value as any) ?? []} onChange={(v) => setField(param.field, v)} />;
          if (param.field === 'seniority') return <Seniority key={param.field} label={param.label} value={(value as any) ?? { include: [], exclude: [] }} onChange={(v) => setField(param.field, v)} />;
          return null;
        default:
          return null;
      }
    }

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
        if (param.field === 'profile_language') return <ProfileLanguage key={param.field} label={param.label} value={(value as any) ?? []} onChange={(v) => setField(param.field, v)} />;
        if (param.field === 'classic_network_distance') return <ClassicNetworkDistance key={param.field} label={param.label} value={(value as any) ?? []} onChange={(v) => setField(param.field, v)} />;
        if (param.field === 'open_to') return <OpenTo key={param.field} label={param.label} value={(value as any) ?? []} onChange={(v) => setField(param.field, v)} />;
        if (param.field === 'advanced_keywords') return <AdvancedKeywords key={param.field} label={param.label} value={(value as any) ?? {}} onChange={(v) => setField(param.field, v)} />;
        return null;
      default:
        return null;
    }
  }, [searchValues, setField, socket, mediaAccountId, workspaceId, userId, searchType]);

  const handleCreateSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setCreateError(null);
    try {
      const name = (searchValues.name as string)?.trim();
      if (!name) {
        throw new Error('Search name is required');
      }

      const clean: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(searchValues)) {
        if (v === undefined || v === null) continue;
        if (Array.isArray(v) && v.length === 0) continue;

        if (searchType === 'sn' && v && typeof v === 'object' && 'include' in (v as object) && 'exclude' in (v as object)) {
          const ie = v as { include: unknown[]; exclude: unknown[] };
          if (ie.include.length === 0 && ie.exclude.length === 0) continue;
        }

        if (searchType === 'classic' && v && typeof v === 'object' && !Array.isArray(v) && Object.values(v as Record<string, unknown>).every((val) => !val)) {
          continue;
        }

        clean[k] = v;
      }

      const endpoint = searchType === 'sn'
        ? '/api/sn-people-searches'
        : '/api/c-people-searches';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mediaAccountId, ...clean }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to create search');
      }

      const created = await res.json();
      await loadSavedSearches();
      setSelectedSearchId(created.id);
      setShowCreateForm(false);
      setSelectedParams([]);
      setSearchValues({ ...EMPTY_SEARCH });
      setSampleResults([]);
      setSampleError(null);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to create search';
      setCreateError(message);
    } finally {
      setCreating(false);
    }
  };

  const loadSearchForm = async (id: string) => {
    if (!id) return;
    try {
      const endpoint = searchType === 'sn'
        ? `/api/sn-people-searches/${id}`
        : `/api/c-people-searches/${id}`;
      const res = await fetch(endpoint);
      if (!res.ok) return;

      const data = await res.json();
      setSearchValues(data);

      const paramsList = searchType === 'sn' ? SNPeopleSearchParamsList : CPeopleSearchParamsList;
      const nextSelected = paramsList
        .filter((param) => {
          const value = (data as Record<string, unknown>)[param.field];
          if (Array.isArray(value)) return value.length > 0;

          if (searchType === 'sn' && value && typeof value === 'object' && 'include' in (value as object)) {
            const ie = value as { include?: unknown[]; exclude?: unknown[] };
            return (ie.include?.length ?? 0) > 0 || (ie.exclude?.length ?? 0) > 0;
          }

          if (searchType === 'classic' && value && typeof value === 'object' && !Array.isArray(value)) {
            return Object.values(value as Record<string, unknown>).some((v) => !!v);
          }

          if (typeof value === 'boolean') return true;
          return value !== undefined && value !== null && value !== '';
        })
        .map((p) => ({
          label: p.label,
          field: p.field,
          type: p.type,
          needs_id: p.needs_id,
          suggested: p.suggested,
        } as ItemProperties));

      setSelectedParams(nextSelected);
      setCreateError(null);
    } catch {
      setCreateError('Failed to load selected search');
    }
  };

  const getSampleData = () => {
    if (!socket?.connected) {
      setSampleError('Socket not connected — please wait and retry.');
      return;
    }

    setIsFetchingSample(true);
    setSampleError(null);
    setSampleResults([]);

    socket.emit('action:submit', {
      mediaAccountId,
      type: searchType === 'sn' ? 'sn_people_search' : 'c_people_search',
      data: {
        uuid: uuidv4(),
        workspaceId,
        userId,
        searchParams: searchValues,
      },
    });
  };

  useEffect(() => {
    if (!socket) return;

    const handleWorkerEvent = (payload: { id: string; type: string; data: unknown }) => {
      if (payload.id !== mediaAccountId) {
        return;
      }

      const data = payload.data as {
        uuid?: string;
        status?: string;
        data?: PreviewResultData;
        message?: string;
      };

      if (payload.type === 'sn_people_search_response' || payload.type === 'c_people_search_response') {
        if (data.status === 'results') {
          setSampleResults((data.data as { results?: SampleResult[] } | undefined)?.results ?? []);
          setSampleError(null);
          setIsFetchingSample(false);
        } else if (data.status === 'error') {
          setSampleError(data.message ?? 'Failed to fetch sample data');
          setSampleResults([]);
          setIsFetchingSample(false);
        }
        return;
      }

      if (payload.type !== 'preview_connection_request_response') {
        return;
      }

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
          <form onSubmit={handleCreateSearch} className="mt-2 space-y-4 rounded border border-gray-200 bg-gray-50 p-3 dark:border-gray-600 dark:bg-gray-800/40">
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                Load Saved Search
              </label>
              <div className="flex gap-2">
                <select
                  value={selectedLoadSearchId}
                  onChange={(e) => setSelectedLoadSearchId(e.target.value)}
                  className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select a saved search…</option>
                  {savedSearches.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => loadSearchForm(selectedLoadSearchId)}
                  disabled={!selectedLoadSearchId}
                  className="px-3 py-2 text-sm font-medium border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  Load
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                Search Name <span className="text-red-500">*</span>
              </label>
              <StringField
                label=""
                value={(searchValues.name as string) ?? ''}
                onChange={(v) => setField('name', v)}
              />
            </div>

            <ParameterDisplay
              fields={(searchType === 'sn' ? SNPeopleSearchParamsList : CPeopleSearchParamsList) as any}
              selectedParams={selectedParams}
              setSelectedParams={setSelectedParams}
            />

            {selectedParams.length > 0 && (
              <div className="space-y-3 pt-2 border-t border-gray-200 dark:border-gray-600">
                {selectedParams.map((param) => renderParamInput(param))}
              </div>
            )}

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
                type="submit"
                className="flex-1 px-3 py-2 text-sm font-medium text-white bg-green-600 rounded-md hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                disabled={creating || !((searchValues.name as string)?.trim())}
              >
                {creating ? 'Saving…' : 'Save Search'}
              </button>
            </div>

            {createError && <div className="text-xs text-red-600 dark:text-red-400">{createError}</div>}

            {!socketConnected && (
              <p className="text-xs text-amber-500 dark:text-amber-400 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 inline-block" />
                Socket disconnected — sample results unavailable until reconnected.
              </p>
            )}

            {sampleError && (
              <div className="p-3 border border-red-300 dark:border-red-700 bg-red-50 dark:bg-red-900/20 rounded-lg text-xs text-red-700 dark:text-red-300">
                {sampleError}
              </div>
            )}

            {sampleResults.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                  Sample Results ({sampleResults.length})
                </p>
                <div className="max-h-60 overflow-y-auto space-y-1.5 pr-1">
                  {sampleResults.map((r, i) => (
                    <div key={i} className="px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700/40 text-xs">
                      <p className="font-medium text-gray-900 dark:text-white">{r.name ?? 'Unknown'}</p>
                      {r.headline && <p className="text-gray-500 dark:text-gray-400 truncate">{String(r.headline)}</p>}
                      {r.location && <p className="text-gray-400 dark:text-gray-500">{String(r.location)}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}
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