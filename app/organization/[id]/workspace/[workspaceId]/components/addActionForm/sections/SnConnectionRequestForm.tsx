'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { useSocket } from '@/lib/socket/SocketProvider';
import { v4 as uuidv4 } from 'uuid';

import SNPeopleSearchParamsList from './searchForm/structure/SNPeopleSearch/SNPeopleSearchParamsList';
import type { GetParams } from './searchForm/structure/SNPeopleSearch/SNPeopleSearchParamsList';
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
import Message from './searchForm/input_fields/message';

// ── Types ────────────────────────────────────────────────────────────────────

type ActiveTab = 'schedule' | 'message' | 'peopleSearch';

interface ScheduleFormData {
  selectedDate: string;
  selectedMessageId: string;
  selectedMessageBId: string;
  useMessageB: boolean;
  selectedPeopleSearchId: string;
}

interface SavedMessage {
  id: string;
  name: string;
  messageText: string;
  wordCount: number;
  createdAt: string;
}

interface SavedSNPeopleSearch {
  id: string;
  name: string;
  keywords?: string;
  createdAt: string;
}

interface SampleResult {
  name?: string;
  headline?: string;
  location?: string;
  [key: string]: unknown;
}

interface SnConnectionRequestFormProps {
  mediaAccountId: string;
  workspaceId: string;
  llmMode?: boolean;
  /** Called on successful action schedule */
  onScheduled?: () => void;
}

// ── Default search form state ────────────────────────────────────────────────
const EMPTY_SEARCH: Record<string, unknown> = {
  name: '',
  keywords: '',
};

// ── Component ────────────────────────────────────────────────────────────────
export default function SnConnectionRequestForm({
  mediaAccountId,
  workspaceId,
  llmMode = false,
  onScheduled,
}: SnConnectionRequestFormProps) {
  const { data: session } = useSession();
  const socket = useSocket(); // shared v10 socket
  const userId = session?.user?.id ?? '';

  const [activeTab, setActiveTab] = useState<ActiveTab>('schedule');
  const [selectedParams, setSelectedParams] = useState<ItemProperties[]>([]);
  const [searchValues, setSearchValues] = useState<Record<string, unknown>>({ ...EMPTY_SEARCH });

  // Saved data
  const [savedMessages, setSavedMessages] = useState<SavedMessage[]>([]);
  const [savedSearches, setSavedSearches] = useState<SavedSNPeopleSearch[]>([]);

  // Schedule form
  const [scheduleForm, setScheduleForm] = useState<ScheduleFormData>({
    selectedDate: '',
    selectedMessageId: '',
    selectedMessageBId: '',
    useMessageB: false,
    selectedPeopleSearchId: '',
  });
  const [isScheduling, setIsScheduling] = useState(false);
  const [isSavingSearch, setIsSavingSearch] = useState(false);
  const [selectedLoadSearchId, setSelectedLoadSearchId] = useState('');

  // Sample results
  const [isFetchingSample, setIsFetchingSample] = useState(false);
  const [sampleResults, setSampleResults] = useState<SampleResult[]>([]);
  const [sampleError, setSampleError] = useState<string | null>(null);

  // ── Load saved data ──────────────────────────────────────────────────────
  const loadSavedMessages = useCallback(async () => {
    try {
      const res = await fetch(`/api/connection-messages?mediaAccountId=${mediaAccountId}`);
      if (res.ok) {
        const data = await res.json();
        setSavedMessages(data.connectionMessages ?? []);
      }
    } catch (err) {
      console.error('Error loading messages', err);
    }
  }, [mediaAccountId]);

  const loadSavedSearches = useCallback(async () => {
    try {
      const res = await fetch(`/api/sn-people-searches?mediaAccountId=${mediaAccountId}`);
      if (res.ok) {
        const data = await res.json();
        setSavedSearches(data.snPeopleSearches ?? []);
      }
    } catch (err) {
      console.error('Error loading SN people searches', err);
    }
  }, [mediaAccountId]);

  useEffect(() => {
    if (!llmMode) {
      loadSavedMessages();
    }
    loadSavedSearches();
  }, [loadSavedMessages, loadSavedSearches, llmMode]);

  // ── Socket listener — v10 worker:event contract ──────────────────────────
  useEffect(() => {
    if (!socket) return;

    const handleWorkerEvent = (payload: { id: string; type: string; data: unknown }) => {
      if (payload.id !== mediaAccountId) return;

      const data = payload.data as any;

      if (payload.type === 'sn_people_search_response') {
        if (data.status === 'results') {
          setSampleResults(data.data?.results ?? []);
          setSampleError(null);
          setIsFetchingSample(false);
        } else if (data.status === 'error') {
          setSampleError(data.message ?? 'Failed to fetch sample data');
          setSampleResults([]);
          setIsFetchingSample(false);
        }
        // 'searching' → stay in loading state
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
      SNPeopleSearchParamsList.forEach((param) => {
        if (selectedFields.has(param.field) || param.field === 'name') return;
        if (param.type === 'BoolParam') next[param.field] = undefined;
        else if (param.type === 'InExParam') next[param.field] = { include: [], exclude: [] };
        else if (param.type === 'StringsArrParam' || param.type === 'UniqueParam' || param.type === 'MinMaxArr') next[param.field] = [];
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
  }, [searchValues, setField, socket, mediaAccountId, workspaceId, userId]);

  // ── Save search ──────────────────────────────────────────────────────────
  const saveSearch = async () => {
    const name = (searchValues.name as string)?.trim();
    if (!name) return;

    // Strip undefined / empty values
    const clean: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(searchValues)) {
      if (v === undefined || v === null) continue;
      if (Array.isArray(v) && v.length === 0) continue;
      if (v && typeof v === 'object' && 'include' in (v as object) && 'exclude' in (v as object)) {
        const ie = v as { include: unknown[]; exclude: unknown[] };
        if (ie.include.length === 0 && ie.exclude.length === 0) continue;
      }
      clean[k] = v;
    }

    setIsSavingSearch(true);
    try {
      const res = await fetch('/api/sn-people-searches', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mediaAccountId, ...clean }),
      });
      if (res.ok) {
        await loadSavedSearches();
        setSearchValues({ ...EMPTY_SEARCH });
        setSelectedParams([]);
        setActiveTab('schedule');
      }
    } catch (err) {
      console.error('Error saving SN people search', err);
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
    // v10 action:submit envelope
    socket.emit('action:submit', {
      mediaAccountId,
      type: 'sn_people_search',
      data: { uuid, workspaceId, userId, searchParams: searchValues },
    });
  };

  // ── Load a saved search into the form ────────────────────────────────────
  const loadSearchForm = async (id: string) => {
    if (!id) return;
    try {
      const res = await fetch(`/api/sn-people-searches/${id}`);
      if (res.ok) {
        const data = await res.json();
        setSearchValues(data);
        const newSelected = SNPeopleSearchParamsList.filter((param) => {
          const v = (data as Record<string, unknown>)[param.field];
          if (Array.isArray(v)) return v.length > 0;
          if (v && typeof v === 'object' && 'include' in (v as object)) {
            const ie = v as { include: unknown[]; exclude: unknown[] };
            return ie.include.length > 0 || ie.exclude.length > 0;
          }
          if (typeof v === 'boolean') return true;
          return v !== undefined && v !== null && v !== '';
        }).map((p) => ({ label: p.label, field: p.field, type: p.type, needs_id: p.needs_id, suggested: p.suggested } as ItemProperties));
        setSelectedParams(newSelected);
      }
    } catch (err) {
      console.error('Error loading SN people search form', err);
    }
  };

  // ── Schedule action ──────────────────────────────────────────────────────
  const scheduleAction = async () => {
    if (!scheduleForm.selectedDate || !scheduleForm.selectedPeopleSearchId) return;
    if (!llmMode && !scheduleForm.selectedMessageId) return;

    setIsScheduling(true);
    try {
      const res = await fetch(llmMode ? '/api/llm-connection-requests' : '/api/connection-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mediaAccountId,
          peopleSearchId: scheduleForm.selectedPeopleSearchId,
          scheduledDate: new Date(scheduleForm.selectedDate).toISOString(),
          isActive: true,
          searchType: 'sn',
          ...(llmMode
            ? {}
            : {
                connectionMessageId: scheduleForm.selectedMessageId,
                connectionMessageBId: scheduleForm.useMessageB && scheduleForm.selectedMessageBId ? scheduleForm.selectedMessageBId : null,
                useMessageB: scheduleForm.useMessageB && !!scheduleForm.selectedMessageBId,
              }),
        }),
      });
      if (res.ok) {
        setScheduleForm({ selectedDate: '', selectedMessageId: '', selectedMessageBId: '', useMessageB: false, selectedPeopleSearchId: '' });
        onScheduled?.();
      }
    } catch (err) {
      console.error('Error scheduling connection request action', err);
    } finally {
      setIsScheduling(false);
    }
  };

  const socketConnected = !!socket?.connected;
  const suggestedParams = useMemo(() => SNPeopleSearchParamsList.filter((p) => p.suggested), []);

  // ── Render ───────────────────────────────────────────────────────────────
  return (
    <div className="text-sm">
      {/* Tab bar */}
      <div className="flex border-b border-gray-200 dark:border-gray-600 mb-4">
        {((llmMode ? ['schedule', 'peopleSearch'] : ['schedule', 'message', 'peopleSearch']) as ActiveTab[]).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`flex-1 px-4 py-2.5 font-medium transition-colors capitalize text-sm ${
              activeTab === tab
                ? 'text-blue-600 border-b-2 border-blue-600 dark:text-blue-400 dark:border-blue-400'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'
            }`}
          >
            {tab === 'peopleSearch' ? 'People Search' : tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      {/* ── Schedule tab ──────────────────────────────────────────────────── */}
      {activeTab === 'schedule' && (
        <div className="space-y-4">
          {/* People search picker */}
          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
              Saved People Search <span className="text-red-500">*</span>
            </label>
            <select
              value={scheduleForm.selectedPeopleSearchId}
              onChange={(e) => {
                setScheduleForm((p) => ({ ...p, selectedPeopleSearchId: e.target.value }));
                if (e.target.value) loadSearchForm(e.target.value);
              }}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Select a people search…</option>
              {savedSearches.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>

          {!llmMode && (
            <>
              {/* Message picker */}
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Connection Message (A) <span className="text-red-500">*</span>
                </label>
                <select
                  value={scheduleForm.selectedMessageId}
                  onChange={(e) => setScheduleForm((p) => ({ ...p, selectedMessageId: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select a message template…</option>
                  {savedMessages.map((m) => (
                    <option key={m.id} value={m.id}>{m.name} ({m.wordCount} words)</option>
                  ))}
                </select>
              </div>

              {/* A/B Toggle */}
              <div className="flex items-center gap-2">
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={scheduleForm.useMessageB}
                    onChange={(e) => setScheduleForm((p) => ({ ...p, useMessageB: e.target.checked, selectedMessageBId: e.target.checked ? p.selectedMessageBId : '' }))}
                    className="sr-only peer"
                  />
                  <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-600 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all dark:after:border-gray-500 peer-checked:bg-blue-600" />
                </label>
                <span className="text-xs font-medium text-gray-700 dark:text-gray-300">Enable A/B Split Testing</span>
              </div>

              {/* Message B picker (only shown when A/B is enabled) */}
              {scheduleForm.useMessageB && (
                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Connection Message (B) <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={scheduleForm.selectedMessageBId}
                    onChange={(e) => setScheduleForm((p) => ({ ...p, selectedMessageBId: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Select a message template (B)…</option>
                    {savedMessages.filter((m) => m.id !== scheduleForm.selectedMessageId).map((m) => (
                      <option key={m.id} value={m.id}>{m.name} ({m.wordCount} words)</option>
                    ))}
                  </select>
                </div>
              )}
            </>
          )}

          {/* Date */}
          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
              Scheduled Date <span className="text-red-500">*</span>
            </label>
            <input
              type="datetime-local"
              value={scheduleForm.selectedDate}
              onChange={(e) => setScheduleForm((p) => ({ ...p, selectedDate: e.target.value }))}
              min={new Date().toISOString().slice(0, 16)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
            />
          </div>

          <button
            type="button"
            onClick={scheduleAction}
            disabled={
              isScheduling
              || !scheduleForm.selectedDate
              || !scheduleForm.selectedPeopleSearchId
              || (!llmMode && !scheduleForm.selectedMessageId)
              || (!llmMode && scheduleForm.useMessageB && !scheduleForm.selectedMessageBId)
            }
            className="w-full px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isScheduling ? 'Scheduling…' : llmMode ? 'Schedule LLM Outreach' : 'Schedule Connection Request'}
          </button>
        </div>
      )}

      {/* ── Message tab ───────────────────────────────────────────────────── */}
      {!llmMode && activeTab === 'message' && (
        <Message mediaAccountId={mediaAccountId} onMessageSaved={loadSavedMessages} />
      )}

      {/* ── People Search tab ─────────────────────────────────────────────── */}
      {activeTab === 'peopleSearch' && (
        <div className="space-y-4">
          {/* Load saved search */}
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

          {/* Parameter picker */}
          <ParameterDisplay
            fields={SNPeopleSearchParamsList as any}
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
                    {r.headline && <p className="text-gray-500 dark:text-gray-400 truncate">{String(r.headline)}</p>}
                    {r.location && <p className="text-gray-400 dark:text-gray-500">{String(r.location)}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
