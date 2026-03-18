'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { ChevronDown, ChevronUp, X, Search } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import { useSocket } from '@/lib/socket/SocketProvider';

import ParameterDisplay from '../input_fields/parameterSearch/parameterDisplay';
import type { ItemProperties } from '../input_fields/parameterSearch/ParameterItem';

// People search params & unique fields
import CPeopleSearchParamsList from '../structure/CPeopleSearch/CPeopleSearchParamsList';
import ProfileLanguage from '../input_fields/unique_fields/profileLanguage';
import ClassicNetworkDistance from '../input_fields/unique_fields/classicNetworkDistance';
import OpenTo from '../input_fields/unique_fields/openTo';
import AdvancedKeywords from '../input_fields/unique_fields/advancedKeywords';

// Company search params & unique fields
import CCompanySearchParamsList from '../structure/CCompanySearch/CCompanySearchParamsList';
import CompanyHeadcount from '../input_fields/unique_fields/companyHeadcount';

// Shared input field types
import BooleanField from '../input_fields/booleanField';
import IdArrayParam from '../input_fields/idArrayParam';

// ── Types ────────────────────────────────────────────────────────────────────

type ParamObj = { id: string; label: string };

interface SavedSearch {
  id: string;
  name: string;
  keywords?: string;
}

interface EntitySearchSelectorProps {
  searchType: 'people' | 'company';
  label: string;
  selected: ParamObj[];
  onSelectionChange: (items: ParamObj[]) => void;
  mediaAccountId: string;
  workspaceId: string;
  userId: string;
}

// ── Component ────────────────────────────────────────────────────────────────

export default function EntitySearchSelector({
  searchType,
  label,
  selected,
  onSelectionChange,
  mediaAccountId,
  workspaceId,
  userId,
}: EntitySearchSelectorProps) {
  const socket = useSocket();

  const [isExpanded, setIsExpanded] = useState(false);

  // Search form state
  const [searchValues, setSearchValues] = useState<Record<string, unknown>>({ keywords: '' });
  const [selectedParams, setSelectedParams] = useState<ItemProperties[]>([]);

  // Saved searches
  const [savedSearches, setSavedSearches] = useState<SavedSearch[]>([]);

  // Results & selection
  const [results, setResults] = useState<any[]>([]);
  const [checkedIds, setCheckedIds] = useState<Set<string>>(new Set());
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  // Config based on search type
  const isPeople = searchType === 'people';
  const paramsList = isPeople ? CPeopleSearchParamsList : CCompanySearchParamsList;
  const socketType = isPeople ? 'c_people_search' : 'c_company_search';
  const responseType = `${socketType}_response`;
  const apiBase = isPeople ? '/api/c-people-searches' : '/api/c-company-searches';
  const savedKey = isPeople ? 'cPeopleSearches' : 'cCompanySearches';

  // ── Load saved searches when panel opens ─────────────────────────────────
  useEffect(() => {
    if (!isExpanded) return;
    (async () => {
      try {
        const res = await fetch(`${apiBase}?mediaAccountId=${encodeURIComponent(mediaAccountId)}`);
        if (res.ok) {
          const data = await res.json();
          setSavedSearches(data[savedKey] ?? []);
        }
      } catch (err) {
        console.error(`Error loading saved ${searchType} searches`, err);
      }
    })();
  }, [isExpanded, apiBase, mediaAccountId, savedKey, searchType]);

  // ── Socket listener for search results ───────────────────────────────────
  useEffect(() => {
    if (!socket || !isExpanded) return;

    const handleWorkerEvent = (payload: { id: string; type: string; data: unknown }) => {
      if (payload.id !== mediaAccountId) return;
      if (payload.type !== responseType) return;

      const data = payload.data as any;
      if (data.status === 'results') {
        setResults(data.data?.results ?? []);
        setSearchError(null);
        setIsSearching(false);
      } else if (data.status === 'error') {
        setSearchError(data.message ?? 'Search failed');
        setResults([]);
        setIsSearching(false);
      }
    };

    socket.on('worker:event', handleWorkerEvent);
    return () => { socket.off('worker:event', handleWorkerEvent); };
  }, [socket, isExpanded, mediaAccountId, responseType]);

  // ── Reset deselected param fields ────────────────────────────────────────
  useEffect(() => {
    const activeFields = new Set(selectedParams.map((p) => p.field));
    setSearchValues((prev) => {
      const next = { ...prev };
      paramsList.forEach((param) => {
        if (activeFields.has(param.field)) return;
        if (param.type === 'StringsArrParam' || param.type === 'UniqueParam') next[param.field] = [];
        else if (param.type === 'StringParam') next[param.field] = '';
        else if (param.type === 'BoolParam') next[param.field] = undefined;
      });
      return next;
    });
  }, [selectedParams, paramsList]);

  // ── Field setter ─────────────────────────────────────────────────────────
  const setField = useCallback((field: string, value: unknown) => {
    setSearchValues((prev) => ({ ...prev, [field]: value }));
  }, []);

  // ── Param input renderer ─────────────────────────────────────────────────
  const renderParamInput = useCallback((param: ItemProperties) => {
    const value = searchValues[param.field];
    const sharedIdProps = { mediaAccountId, workspaceId, userId };

    switch (param.type) {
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
      case 'BoolParam':
        return (
          <BooleanField
            key={param.field}
            label={param.label}
            value={(value as boolean) ?? false}
            onChange={(v) => setField(param.field, v)}
          />
        );
      case 'UniqueParam':
        // People unique fields
        if (param.field === 'profile_language')
          return <ProfileLanguage key={param.field} label={param.label} value={(value as any) ?? []} onChange={(v) => setField(param.field, v)} />;
        if (param.field === 'classic_network_distance')
          return <ClassicNetworkDistance key={param.field} label={param.label} value={(value as any) ?? []} onChange={(v) => setField(param.field, v)} />;
        if (param.field === 'open_to')
          return <OpenTo key={param.field} label={param.label} value={(value as any) ?? []} onChange={(v) => setField(param.field, v)} />;
        if (param.field === 'advanced_keywords')
          return <AdvancedKeywords key={param.field} label={param.label} value={(value as any) ?? {}} onChange={(v) => setField(param.field, v)} />;
        // Company unique fields
        if (param.field === 'company_headcount')
          return <CompanyHeadcount key={param.field} label={param.label} value={(value as any) ?? []} onChange={(v) => setField(param.field, v)} />;
        return null;
      default:
        return null;
    }
  }, [searchValues, setField, mediaAccountId, workspaceId, userId]);

  // ── Run search ───────────────────────────────────────────────────────────
  const runSearch = () => {
    if (!socket?.connected) {
      setSearchError('Socket not connected');
      return;
    }
    setIsSearching(true);
    setSearchError(null);
    setResults([]);
    setCheckedIds(new Set());

    const uuid = uuidv4();
    socket.emit('action:submit', {
      mediaAccountId,
      type: socketType,
      data: { uuid, workspaceId, userId, searchParams: searchValues },
    });
  };

  // ── Load a saved search into the embedded form ───────────────────────────
  const loadSavedSearch = async (id: string) => {
    if (!id) return;
    try {
      const res = await fetch(`${apiBase}/${encodeURIComponent(id)}`);
      if (res.ok) {
        const data = await res.json();
        setSearchValues(data);
        const newSelected = paramsList
          .filter((param) => {
            const v = (data as Record<string, unknown>)[param.field];
            if (Array.isArray(v)) return v.length > 0;
            if (v && typeof v === 'object' && !Array.isArray(v))
              return Object.values(v as Record<string, unknown>).some((val) => !!val);
            if (typeof v === 'boolean') return true;
            return v !== undefined && v !== null && v !== '';
          })
          .map(
            (p) =>
              ({
                label: p.label,
                field: p.field,
                type: p.type,
                needs_id: p.needs_id,
                suggested: p.suggested,
              }) as ItemProperties,
          );
        setSelectedParams(newSelected);
      }
    } catch (err) {
      console.error('Error loading saved search', err);
    }
  };

  // ── Toggle a result checkbox ─────────────────────────────────────────────
  const toggleCheck = (id: string) => {
    setCheckedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // ── Add checked results to the selected array ────────────────────────────
  const addCheckedToSelection = () => {
    const existingIds = new Set(selected.map((s) => s.id));
    const newItems = results
      .filter((r) => checkedIds.has(r.id) && !existingIds.has(r.id))
      .map((r) => ({ id: r.id, label: r.name ?? r.title ?? r.id }));
    onSelectionChange([...selected, ...newItems]);
    setCheckedIds(new Set());
  };

  // ── Remove a previously-selected item ────────────────────────────────────
  const removeSelected = (id: string) => {
    onSelectionChange(selected.filter((s) => s.id !== id));
  };

  // ── Render ───────────────────────────────────────────────────────────────
  return (
    <div className="space-y-2">
      {/* Header toggle */}
      <button
        type="button"
        onClick={() => setIsExpanded(!isExpanded)}
        className="flex items-center gap-2 text-sm font-medium text-gray-200 hover:text-white transition-colors w-full"
      >
        {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        <Search size={14} />
        <span>
          Search {isPeople ? 'People' : 'Companies'} — {label}
        </span>
        {selected.length > 0 && (
          <span className="ml-auto text-xs text-gray-400">{selected.length} selected</span>
        )}
      </button>

      {/* Selected chips */}
      {selected.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {selected.map((item) => (
            <div
              key={item.id}
              className="flex items-center gap-1.5 px-2.5 py-1 bg-gray-700 border border-gray-600 rounded-md text-xs text-gray-200"
            >
              <span>{item.label}</span>
              <X
                size={12}
                className="text-red-400 cursor-pointer hover:text-red-300"
                onClick={() => removeSelected(item.id)}
              />
            </div>
          ))}
        </div>
      )}

      {/* Expanded search panel */}
      {isExpanded && (
        <div className="p-3 border border-gray-600 rounded-lg bg-gray-800 space-y-3">
          {/* Load saved search */}
          {savedSearches.length > 0 && (
            <div>
              <label className="block text-xs text-gray-400 mb-1">
                Load saved {isPeople ? 'people' : 'company'} search
              </label>
              <select
                onChange={(e) => {
                  if (e.target.value) loadSavedSearch(e.target.value);
                }}
                defaultValue=""
                className="w-full px-2 py-1.5 text-xs border border-gray-600 rounded bg-gray-700 text-gray-200 focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="">Select a saved search…</option>
                {savedSearches.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Keywords */}
          <div>
            <label className="block text-xs text-gray-400 mb-1">Keywords</label>
            <input
              type="text"
              value={(searchValues.keywords as string) ?? ''}
              onChange={(e) => setField('keywords', e.target.value)}
              placeholder={`Search ${isPeople ? 'people' : 'companies'}…`}
              className="w-full px-2 py-1.5 text-xs border border-gray-600 rounded bg-gray-700 text-gray-200 placeholder:text-gray-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          {/* Parameter picker */}
          <ParameterDisplay
            fields={paramsList as any}
            selectedParams={selectedParams}
            setSelectedParams={setSelectedParams}
          />

          {/* Active param inputs */}
          {selectedParams.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-gray-700">
              {selectedParams.map((p) => renderParamInput(p))}
            </div>
          )}

          {/* Search button */}
          <button
            type="button"
            onClick={runSearch}
            disabled={isSearching || !socket?.connected}
            className="w-full px-3 py-1.5 text-xs font-medium text-white bg-blue-600 rounded hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isSearching ? (
              <span className="flex items-center justify-center gap-2">
                <span className="animate-spin rounded-full h-3 w-3 border-2 border-white border-t-transparent" />
                Searching…
              </span>
            ) : (
              `Search ${isPeople ? 'People' : 'Companies'}`
            )}
          </button>

          {/* Error */}
          {searchError && <p className="text-xs text-red-400">{searchError}</p>}

          {/* Results */}
          {results.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs text-gray-400 font-medium">
                Results ({results.length}) — check items to add
              </div>
              <div className="max-h-48 overflow-y-auto space-y-1 pr-1">
                {results.map((r: any, i: number) => {
                  const id = r.id ?? `result_${i}`;
                  const displayName = r.name ?? r.title ?? 'Unknown';
                  return (
                    <label
                      key={id}
                      className={`flex items-center gap-2 px-2.5 py-1.5 rounded border cursor-pointer transition-colors text-xs ${
                        checkedIds.has(id)
                          ? 'bg-blue-900/40 border-blue-500 text-white'
                          : 'bg-gray-700 border-gray-600 text-gray-200 hover:bg-gray-600'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checkedIds.has(id)}
                        onChange={() => toggleCheck(id)}
                        className="w-3.5 h-3.5 rounded border-gray-500 text-blue-600 focus:ring-blue-500"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{displayName}</p>
                        {isPeople && r.headline && (
                          <p className="text-gray-400 truncate text-[10px]">{String(r.headline)}</p>
                        )}
                        {!isPeople && r.industry && (
                          <p className="text-gray-400 truncate text-[10px]">{String(r.industry)}</p>
                        )}
                      </div>
                    </label>
                  );
                })}
              </div>
              {checkedIds.size > 0 && (
                <button
                  type="button"
                  onClick={addCheckedToSelection}
                  className="w-full px-3 py-1.5 text-xs font-medium text-white bg-green-600 rounded hover:bg-green-700 transition-colors"
                >
                  Add {checkedIds.size} Selected
                </button>
              )}
            </div>
          )}

          {/* Idle hint */}
          {!isSearching && results.length === 0 && !searchError && (
            <p className="text-xs text-gray-500 text-center py-2">
              Configure params and run a search to see results
            </p>
          )}
        </div>
      )}
    </div>
  );
}
