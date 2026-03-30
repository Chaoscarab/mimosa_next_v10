'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { useSocket } from '@/lib/socket/SocketProvider';
import { v4 as uuidv4 } from 'uuid';
import { getVoiceContext } from '@/global_actions/database/voiceContextCRUD';

import CPostSearchParamsList from './searchForm/structure/CPostSearch/CPostSearchParamsList';
import type { GetParams } from './searchForm/structure/CPostSearch/CPostSearchParamsList';
import type { ItemProperties } from './searchForm/input_fields/parameterSearch/ParameterItem';
import ParameterDisplay from './searchForm/input_fields/parameterSearch/parameterDisplay';
import EntitySearchSelector from './searchForm/elements/EntitySearchSelector';

// ── Types ────────────────────────────────────────────────────────────────────

type ParamObj = { id: string; label: string };

interface SavedPostEngagementSearch {
  id: string;
  name: string;
  keywords?: string;
  isActive: boolean;
  createdAt: string;
}

interface PostSearchResult {
  type?: string;
  id?: string;
  text?: string;
  date?: string;
  comment_counter?: number;
  reaction_counter?: number;
  repost_counter?: number;
  share_url?: string;
  author?: {
    name?: string;
    headline?: string;
    public_identifier?: string;
    is_company?: boolean;
  };
  [key: string]: unknown;
}

interface PostEngagementFormProps {
  mediaAccountId: string;
  workspaceId: string;
  onScheduled?: () => void;
}

interface SeriesComment {
  postId: string;
  rating: number;
  authorId: string;
  comment: string | null;
  error: string | null;
}

// ── Default search form state ────────────────────────────────────────────────
const EMPTY_SEARCH: Record<string, unknown> = {
  name: '',
  keywords: '',
};

// ── Unique param renderers (sort_by, date_posted, content_type, posted_by, mentioning, author) ─
function SortByField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="space-y-1">
      <label className="block text-xs font-medium text-gray-400">Sort by</label>
      <select
        value={value || ''}
        onChange={(e) => onChange(e.target.value || '')}
        className="w-full px-2 py-1.5 text-xs border border-gray-600 rounded bg-gray-700 text-gray-200 focus:outline-none focus:ring-1 focus:ring-blue-500"
      >
        <option value="">Default</option>
        <option value="relevance">Relevance</option>
        <option value="date">Date</option>
      </select>
    </div>
  );
}

function DatePostedField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="space-y-1">
      <label className="block text-xs font-medium text-gray-400">Date posted</label>
      <select
        value={value || ''}
        onChange={(e) => onChange(e.target.value || '')}
        className="w-full px-2 py-1.5 text-xs border border-gray-600 rounded bg-gray-700 text-gray-200 focus:outline-none focus:ring-1 focus:ring-blue-500"
      >
        <option value="">Any time</option>
        <option value="past_day">Past day</option>
        <option value="past_week">Past week</option>
        <option value="past_month">Past month</option>
      </select>
    </div>
  );
}

function ContentTypeField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="space-y-1">
      <label className="block text-xs font-medium text-gray-400">Content type</label>
      <select
        value={value || ''}
        onChange={(e) => onChange(e.target.value || '')}
        className="w-full px-2 py-1.5 text-xs border border-gray-600 rounded bg-gray-700 text-gray-200 focus:outline-none focus:ring-1 focus:ring-blue-500"
      >
        <option value="">All</option>
        <option value="videos">Videos</option>
        <option value="images">Images</option>
        <option value="live_videos">Live Videos</option>
        <option value="collaborative_articles">Collaborative Articles</option>
        <option value="documents">Documents</option>
      </select>
    </div>
  );
}

// ── "Posted By" sub-component with embedded people/company search ────────
function PostedByField({
  value,
  onChange,
  mediaAccountId,
  workspaceId,
  userId,
}: {
  value: Record<string, unknown>;
  onChange: (v: Record<string, unknown>) => void;
  mediaAccountId: string;
  workspaceId: string;
  userId: string;
}) {
  const postedBy = value || {};
  const memberIds = ((postedBy.member as ParamObj[]) ?? []);
  const companyIds = ((postedBy.company as ParamObj[]) ?? []);

  const setPostedByField = (field: string, val: unknown) => {
    onChange({ ...postedBy, [field]: val });
  };

  return (
    <div className="space-y-3 p-3 border border-gray-600 rounded-lg bg-gray-800/50">
      <label className="block text-xs font-medium text-gray-300">Posted By</label>

      {/* Boolean toggles */}
      <div className="flex flex-wrap gap-3">
        {[
          { field: 'me', label: 'Me' },
          { field: 'first_connections', label: '1st Connections' },
          { field: 'people_you_follow', label: 'People You Follow' },
        ].map(({ field, label }) => (
          <label key={field} className="flex items-center gap-1.5 text-xs text-gray-300 cursor-pointer">
            <input
              type="checkbox"
              checked={!!postedBy[field]}
              onChange={(e) => setPostedByField(field, e.target.checked || undefined)}
              className="w-3.5 h-3.5 rounded border-gray-500 text-blue-600 focus:ring-blue-500"
            />
            {label}
          </label>
        ))}
      </div>

      {/* People search selector for member IDs */}
      <EntitySearchSelector
        searchType="people"
        label="Members"
        selected={memberIds}
        onSelectionChange={(items) => setPostedByField('member', items)}
        mediaAccountId={mediaAccountId}
        workspaceId={workspaceId}
        userId={userId}
      />

      {/* Company search selector for company IDs */}
      <EntitySearchSelector
        searchType="company"
        label="Companies"
        selected={companyIds}
        onSelectionChange={(items) => setPostedByField('company', items)}
        mediaAccountId={mediaAccountId}
        workspaceId={workspaceId}
        userId={userId}
      />
    </div>
  );
}

function MentioningField({
  value,
  onChange,
  mediaAccountId,
  workspaceId,
  userId,
}: {
  value: Record<string, unknown>;
  onChange: (v: Record<string, unknown>) => void;
  mediaAccountId: string;
  workspaceId: string;
  userId: string;
}) {
  const mentioning = value || {};
  const memberIds = ((mentioning.member as ParamObj[]) ?? []);
  const companyIds = ((mentioning.company as ParamObj[]) ?? []);

  const setMentioningField = (field: string, val: unknown) => {
    onChange({ ...mentioning, [field]: val });
  };

  return (
    <div className="space-y-3 p-3 border border-gray-600 rounded-lg bg-gray-800/50">
      <label className="block text-xs font-medium text-gray-300">Mentioning</label>
      <EntitySearchSelector
        searchType="people"
        label="Members"
        selected={memberIds}
        onSelectionChange={(items) => setMentioningField('member', items)}
        mediaAccountId={mediaAccountId}
        workspaceId={workspaceId}
        userId={userId}
      />
      <EntitySearchSelector
        searchType="company"
        label="Companies"
        selected={companyIds}
        onSelectionChange={(items) => setMentioningField('company', items)}
        mediaAccountId={mediaAccountId}
        workspaceId={workspaceId}
        userId={userId}
      />
    </div>
  );
}

function AuthorField({
  value,
  onChange,
  mediaAccountId,
  workspaceId,
  userId,
}: {
  value: Record<string, unknown>;
  onChange: (v: Record<string, unknown>) => void;
  mediaAccountId: string;
  workspaceId: string;
  userId: string;
}) {
  const author = value || {};
  const memberIds = ((author.member as ParamObj[]) ?? []);
  const companyIds = ((author.company as ParamObj[]) ?? []);

  const setAuthorField = (field: string, val: unknown) => {
    onChange({ ...author, [field]: val });
  };

  return (
    <div className="space-y-3 p-3 border border-gray-600 rounded-lg bg-gray-800/50">
      <label className="block text-xs font-medium text-gray-300">Author</label>
      <EntitySearchSelector
        searchType="people"
        label="Members"
        selected={memberIds}
        onSelectionChange={(items) => setAuthorField('member', items)}
        mediaAccountId={mediaAccountId}
        workspaceId={workspaceId}
        userId={userId}
      />
      <EntitySearchSelector
        searchType="company"
        label="Companies"
        selected={companyIds}
        onSelectionChange={(items) => setAuthorField('company', items)}
        mediaAccountId={mediaAccountId}
        workspaceId={workspaceId}
        userId={userId}
      />
    </div>
  );
}

// ── Main Component ───────────────────────────────────────────────────────────
export default function PostEngagementForm({
  mediaAccountId,
  workspaceId,
  onScheduled,
}: PostEngagementFormProps) {
  const { data: session } = useSession();
  const socket = useSocket();
  const userId = session?.user?.id ?? '';

  // Form state
  const [selectedParams, setSelectedParams] = useState<ItemProperties[]>([]);
  const [searchValues, setSearchValues] = useState<Record<string, unknown>>({ ...EMPTY_SEARCH });

  // Saved searches
  const [savedSearches, setSavedSearches] = useState<SavedPostEngagementSearch[]>([]);
  const [selectedSavedId, setSelectedSavedId] = useState('');
  const [loadedSearchId, setLoadedSearchId] = useState<string | null>(null);
  const [loadedSearchName, setLoadedSearchName] = useState<string | null>(null);

  // Active checkbox
  const [isActive, setIsActive] = useState(false);

  // Saving
  const [isSaving, setIsSaving] = useState(false);

  // Sample results
  const [isFetchingSample, setIsFetchingSample] = useState(false);
  const [sampleResults, setSampleResults] = useState<PostSearchResult[]>([]);
  const [sampleError, setSampleError] = useState<string | null>(null);

  // Update confirmation modal
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [pendingSave, setPendingSave] = useState(false);

  // AI suggestion state
  const [aiIntent, setAiIntent] = useState('');
  const [isAiSuggesting, setIsAiSuggesting] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState<string | null>(null);
  const [aiEntitySearches, setAiEntitySearches] = useState<Array<{ field: string; searchType: string; searchTerms: string[] }>>([]);
  const [aiPhase1Suggestions, setAiPhase1Suggestions] = useState<Record<string, unknown> | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  // Series state
  const [seriesIntent, setSeriesIntent] = useState('');
  const [isSeriesRunning, setIsSeriesRunning] = useState(false);
  const [seriesStatus, setSeriesStatus] = useState<string | null>(null);
  const [seriesPosts, setSeriesPosts] = useState<PostSearchResult[]>([]);
  const [seriesComments, setSeriesComments] = useState<SeriesComment[]>([]);
  const [seriesError, setSeriesError] = useState<string | null>(null);
  const [allowStories, setAllowStories] = useState(false);

  // Voice context (needed for series)
  const [voiceContext, setVoiceContext] = useState<{ styleSummary: string; backgroundSummary: string } | null>(null);

  // ── Load saved searches ──────────────────────────────────────────────────
  const loadSavedSearches = useCallback(async () => {
    try {
      const res = await fetch(`/api/post-engagement-searches?mediaAccountId=${mediaAccountId}`);
      if (res.ok) {
        const data = await res.json();
        setSavedSearches(data.postEngagementSearches ?? []);
      }
    } catch (err) {
      console.error('Error loading post engagement searches', err);
    }
  }, [mediaAccountId]);

  useEffect(() => {
    loadSavedSearches();
    // Load voice context for series feature
    getVoiceContext(mediaAccountId).then(({ result }) => {
      if (result?.styleSummary && result?.backgroundSummary) {
        setVoiceContext({ styleSummary: result.styleSummary, backgroundSummary: result.backgroundSummary });
      }
    }).catch(() => {});
  }, [loadSavedSearches, mediaAccountId]);

  // ── Socket listener for post search results + AI suggestions ───────────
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

      if (payload.type === 'ai_post_search_suggest_response') {
        if (data.status === 'processing') return;

        if (data.status === 'error') {
          setAiError(data.message ?? 'AI suggestion failed');
          setIsAiSuggesting(false);
          return;
        }

        if (data.status === 'success' && data.phase === 1) {
          const suggestions = data.suggestions as Record<string, unknown> | null;
          setAiPhase1Suggestions(suggestions);
          setAiEntitySearches(data.entitySearches ?? []);
          setAiAnalysis(data.analysis ?? null);
          setAiError(null);

          // Apply non-entity fields to the form immediately
          if (suggestions) {
            applyAiSuggestions(suggestions);
          }
          setIsAiSuggesting(false);
        }

        if (data.status === 'success' && data.phase === 2) {
          const finalParams = data.finalParams as Record<string, unknown> | null;
          if (data.analysis) {
            setAiAnalysis((prev) => (prev ? prev + '\n\n--- Entity Selection ---\n' + data.analysis : data.analysis));
          }
          if (finalParams) {
            applyAiSuggestions(finalParams);
          }
          setIsAiSuggesting(false);
        }
      }

      if (payload.type === 'series_post_search_response') {
        if (data.status === 'processing') {
          setSeriesStatus(data.message ?? `${data.phase ?? 'processing'}…`);
          return;
        }

        if (data.status === 'error') {
          setSeriesError(data.message ?? 'Series search failed');
          setIsSeriesRunning(false);
          setSeriesStatus(null);
          return;
        }

        if (data.status === 'success' && data.phase === 'complete') {
          setSeriesPosts(data.posts ?? []);
          setSeriesComments(data.comments ?? []);
          setSeriesError(null);
          setIsSeriesRunning(false);
          setSeriesStatus(null);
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
        if (param.field === 'sort_by' || param.field === 'date_posted' || param.field === 'content_type') {
          next[param.field] = '';
        } else {
          next[param.field] = undefined;
        }
      });
      return next;
    });
  }, [selectedParams]);

  // ── Field change helper ───────────────────────────────────────────────────
  const setField = useCallback((field: string, value: unknown) => {
    setSearchValues((prev) => ({ ...prev, [field]: value }));
  }, []);

  // ── Build save payload (preserves {id,label} objects for human-readable storage) ──
  const buildSearchPayload = useCallback(() => {
    const clean: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(searchValues)) {
      if (v === undefined || v === null || v === '') continue;
      if (k === 'posted_by' || k === 'mentioning' || k === 'author') {
        const obj = v as Record<string, unknown>;
        const mapped: Record<string, unknown> = {};
        for (const [field, val] of Object.entries(obj)) {
          if (val !== undefined && val !== null && val !== false) {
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

  // ── Build API search payload (extracts IDs from ParamObj arrays for the search API) ──
  const buildSearchApiPayload = useCallback(() => {
    const clean: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(searchValues)) {
      if (v === undefined || v === null || v === '') continue;
      if (k === 'posted_by' || k === 'mentioning' || k === 'author') {
        const obj = v as Record<string, unknown>;
        const mapped: Record<string, unknown> = {};
        for (const [field, val] of Object.entries(obj)) {
          if (Array.isArray(val) && val.length > 0 && typeof val[0] === 'object' && 'id' in val[0]) {
            mapped[field] = val.map((item: ParamObj) => item.id);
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

  // ── Apply AI suggestions to form ──────────────────────────────────────────
  const applyAiSuggestions = useCallback((suggestions: Record<string, unknown>) => {
    setSearchValues((prev) => {
      const next = { ...prev };
      for (const [key, value] of Object.entries(suggestions)) {
        if (value === undefined || value === null) continue;
        if (key === 'name' || key === 'keywords' || key === 'sort_by' || key === 'date_posted' || key === 'content_type') {
          next[key] = value;
        } else if (key === 'posted_by' || key === 'mentioning' || key === 'author') {
          const obj = value as Record<string, unknown>;
          const mapped: Record<string, unknown> = {};
          for (const [field, val] of Object.entries(obj)) {
            if (Array.isArray(val) && val.length > 0 && typeof val[0] === 'object' && 'id' in val[0]) {
              mapped[field] = val as ParamObj[];
            } else if (typeof val === 'boolean') {
              mapped[field] = val || undefined;
            }
          }
          if (Object.keys(mapped).length > 0) {
            next[key] = { ...((prev[key] as Record<string, unknown>) ?? {}), ...mapped };
          }
        }
      }
      return next;
    });

    // Activate corresponding parameter chips
    const paramsToActivate = CPostSearchParamsList.filter((param) => {
      const v = suggestions[param.field];
      if (v && typeof v === 'object' && !Array.isArray(v)) return Object.keys(v as object).length > 0;
      return v !== undefined && v !== null && v !== '';
    });
    setSelectedParams((prev) => {
      const existing = new Set(prev.map((p) => p.field));
      const toAdd = paramsToActivate.filter((p) => !existing.has(p.field)).map((p) => ({
        label: p.label, field: p.field, type: p.type, needs_id: p.needs_id, suggested: p.suggested,
      } as ItemProperties));
      return toAdd.length > 0 ? [...prev, ...toAdd] : prev;
    });
  }, []);

  // ── Request AI suggestion via socket ────────────────────────────────────
  const requestAiSuggestion = useCallback(() => {
    if (!socket?.connected || !aiIntent.trim()) return;
    setIsAiSuggesting(true);
    setAiError(null);
    setAiAnalysis(null);
    setAiEntitySearches([]);
    setAiPhase1Suggestions(null);

    socket.emit('action:submit', {
      mediaAccountId,
      type: 'ai_post_search_suggest',
      data: {
        uuid: uuidv4(),
        workspaceId,
        userId,
        intentDescription: aiIntent.trim(),
      },
    });
  }, [socket, mediaAccountId, workspaceId, userId, aiIntent]);

  // ── Download AI analysis as text file ───────────────────────────────────
  const downloadAnalysis = useCallback(() => {
    if (!aiAnalysis) return;
    const blob = new Blob([aiAnalysis], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ai-search-analysis-${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }, [aiAnalysis]);

  // ── Start series: multi-page search + rank + comment ────────────────────
  const startSeries = useCallback(() => {
    if (!socket?.connected || !voiceContext || !seriesIntent.trim()) return;
    setIsSeriesRunning(true);
    setSeriesError(null);
    setSeriesStatus('Starting series…');
    setSeriesPosts([]);
    setSeriesComments([]);

    const payload = buildSearchApiPayload();

    socket.emit('action:submit', {
      mediaAccountId,
      type: 'series_post_search',
      data: {
        uuid: uuidv4(),
        workspaceId,
        userId,
        searchParams: payload,
        backgroundSummary: voiceContext.backgroundSummary,
        styleSummary: voiceContext.styleSummary,
        intent: seriesIntent.trim(),
        allowStories,
      },
    });
  }, [socket, mediaAccountId, workspaceId, userId, voiceContext, seriesIntent, allowStories, buildSearchApiPayload]);

  // ── Download per-post report ────────────────────────────────────────────
  const downloadPostReport = useCallback((postId: string) => {
    const post = seriesPosts.find(p => p.id === postId);
    const commentData = seriesComments.find(c => c.postId === postId);
    if (!post || !commentData) return;

    const lines = [
      `POST ENGAGEMENT REPORT`,
      `Generated: ${new Date().toISOString()}`,
      ``,
      `── Post Details ──`,
      `Author: ${post.author?.name ?? 'Unknown'}`,
      `Headline: ${post.author?.headline ?? ''}`,
      `Date: ${post.date ?? 'N/A'}`,
      `Reactions: ${post.reaction_counter ?? 0}  Comments: ${post.comment_counter ?? 0}  Reposts: ${post.repost_counter ?? 0}`,
      ``,
      `── Post Content ──`,
      post.text ?? '(no text)',
      ``,
      `── AI Rating ──`,
      `Score: ${commentData.rating}/10`,
      `Author ID: ${commentData.authorId}`,
      ``,
      `── Generated Comment ──`,
      commentData.comment ?? '(comment generation failed)',
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `post-report-${postId.replace(/[^a-zA-Z0-9]/g, '_').slice(0, 40)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }, [seriesPosts, seriesComments]);

  // ── Param input renderer ─────────────────────────────────────────────────
  const renderParamInput = useCallback((param: ItemProperties) => {
    const value = searchValues[param.field];

    switch (param.field) {
      case 'sort_by':
        return <SortByField key={param.field} value={(value as string) ?? ''} onChange={(v) => setField(param.field, v)} />;
      case 'date_posted':
        return <DatePostedField key={param.field} value={(value as string) ?? ''} onChange={(v) => setField(param.field, v)} />;
      case 'content_type':
        return <ContentTypeField key={param.field} value={(value as string) ?? ''} onChange={(v) => setField(param.field, v)} />;
      case 'posted_by':
        return (
          <PostedByField
            key={param.field}
            value={(value as Record<string, unknown>) ?? {}}
            onChange={(v) => setField(param.field, v)}
            mediaAccountId={mediaAccountId}
            workspaceId={workspaceId}
            userId={userId}
          />
        );
      case 'mentioning':
        return (
          <MentioningField
            key={param.field}
            value={(value as Record<string, unknown>) ?? {}}
            onChange={(v) => setField(param.field, v)}
            mediaAccountId={mediaAccountId}
            workspaceId={workspaceId}
            userId={userId}
          />
        );
      case 'author':
        return (
          <AuthorField
            key={param.field}
            value={(value as Record<string, unknown>) ?? {}}
            onChange={(v) => setField(param.field, v)}
            mediaAccountId={mediaAccountId}
            workspaceId={workspaceId}
            userId={userId}
          />
        );
      default:
        return null;
    }
  }, [searchValues, setField, mediaAccountId, workspaceId, userId]);

  // ── Get sample data (post search) ────────────────────────────────────────
  const getSampleData = () => {
    if (!socket?.connected) {
      setSampleError('Socket not connected — please wait and retry.');
      return;
    }
    setIsFetchingSample(true);
    setSampleError(null);
    setSampleResults([]);

    const uuid = uuidv4();
    const payload = buildSearchApiPayload();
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
      const res = await fetch(`/api/post-engagement-searches/${id}`);
      if (res.ok) {
        const data = await res.json();
        // Normalize legacy data: convert plain string arrays to {id, label} objects
        const formData = { ...data };
        for (const objField of ['posted_by', 'mentioning', 'author']) {
          if (formData[objField] && typeof formData[objField] === 'object') {
            const obj = { ...formData[objField] };
            for (const key of ['member', 'company']) {
              if (Array.isArray(obj[key]) && obj[key].length > 0 && typeof obj[key][0] === 'string') {
                obj[key] = obj[key].map((id: string) => ({ id, label: id }));
              }
            }
            formData[objField] = obj;
          }
        }
        setSearchValues(formData);
        setIsActive(data.isActive ?? false);
        setLoadedSearchId(data.id);
        setLoadedSearchName(data.name);

        const newSelected = CPostSearchParamsList.filter((param) => {
          const v = (data as Record<string, unknown>)[param.field];
          if (v && typeof v === 'object' && !Array.isArray(v)) return Object.keys(v as object).length > 0;
          return v !== undefined && v !== null && v !== '';
        }).map((p) => ({ label: p.label, field: p.field, type: p.type, needs_id: p.needs_id, suggested: p.suggested } as ItemProperties));
        setSelectedParams(newSelected);
      }
    } catch (err) {
      console.error('Error loading post engagement search form', err);
    }
  };

  // ── Save or update search ────────────────────────────────────────────────
  const doSave = async (forceCreate = false) => {
    const name = (searchValues.name as string)?.trim();
    if (!name) return;

    const payload = buildSearchPayload();

    // Check if this is an update (loaded search with unchanged name)
    const isUpdate = !forceCreate && loadedSearchId && loadedSearchName === name;

    if (isUpdate && !pendingSave) {
      setShowUpdateModal(true);
      return;
    }

    setIsSaving(true);
    try {
      const url = isUpdate
        ? `/api/post-engagement-searches/${loadedSearchId}`
        : '/api/post-engagement-searches';
      const method = isUpdate ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(isUpdate ? {} : { mediaAccountId }),
          ...payload,
          isActive,
        }),
      });

      if (res.ok) {
        const savedData = await res.json();
        await loadSavedSearches();

        // If active, notify the worker via websocket
        if (isActive && socket?.connected) {
          socket.emit('action:submit', {
            mediaAccountId,
            type: 'post_engagement_task_update',
            data: {
              uuid: uuidv4(),
              workspaceId,
              userId,
              postEngagementSearchId: savedData.id,
              isUpdate: !!isUpdate,
            },
          });
        }

        // Reset form
        setSearchValues({ ...EMPTY_SEARCH });
        setSelectedParams([]);
        setLoadedSearchId(null);
        setLoadedSearchName(null);
        setIsActive(false);
        setPendingSave(false);
        onScheduled?.();
      }
    } catch (err) {
      console.error('Error saving post engagement search', err);
    } finally {
      setIsSaving(false);
    }
  };

  // ── Modal confirm handler ────────────────────────────────────────────────
  const confirmUpdate = () => {
    setShowUpdateModal(false);
    setPendingSave(true);
  };

  useEffect(() => {
    if (pendingSave) {
      doSave();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingSave]);

  const socketConnected = !!socket?.connected;

  // ── Render ───────────────────────────────────────────────────────────────
  return (
    <div className="text-sm space-y-4">
      {/* Saved searches dropdown + Load button */}
      <div>
        <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
          Load Saved Search
        </label>
        <div className="flex gap-2">
          <select
            value={selectedSavedId}
            onChange={(e) => setSelectedSavedId(e.target.value)}
            className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">Select a saved search…</option>
            {savedSearches.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} {s.isActive ? '(Active)' : ''}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => loadSearchForm(selectedSavedId)}
            disabled={!selectedSavedId}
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
          placeholder="Name this post engagement search…"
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

      {/* AI Suggestion Section */}
      <div className="p-3 border border-purple-300 dark:border-purple-700 rounded-lg bg-purple-50 dark:bg-purple-900/20 space-y-2">
        <label className="block text-xs font-medium text-purple-700 dark:text-purple-300">
          AI Search Suggestions
        </label>
        <div className="flex gap-2">
          <textarea
            value={aiIntent}
            onChange={(e) => setAiIntent(e.target.value)}
            placeholder="Describe the posts you want to find… e.g. 'Posts from SaaS founders about AI product launches in the last week'"
            rows={2}
            className="flex-1 px-3 py-2 border border-purple-300 dark:border-purple-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none"
          />
          <button
            type="button"
            onClick={requestAiSuggestion}
            disabled={isAiSuggesting || !aiIntent.trim() || !socketConnected}
            className="px-4 py-2 text-sm font-medium text-white bg-purple-600 rounded-md hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors self-end"
          >
            {isAiSuggesting ? (
              <span className="flex items-center gap-1.5">
                <span className="animate-spin rounded-full h-3.5 w-3.5 border-2 border-white border-t-transparent" />
                Thinking…
              </span>
            ) : 'AI Suggest'}
          </button>
        </div>

        {aiError && (
          <p className="text-xs text-red-600 dark:text-red-400">{aiError}</p>
        )}

        {aiAnalysis && (
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-purple-600 dark:text-purple-400">AI Analysis</span>
              <button
                type="button"
                onClick={downloadAnalysis}
                className="text-xs text-purple-600 dark:text-purple-400 hover:underline"
              >
                Download
              </button>
            </div>
            <div className="max-h-32 overflow-y-auto p-2 bg-white dark:bg-gray-800 rounded border border-purple-200 dark:border-purple-700 text-xs text-gray-700 dark:text-gray-300 whitespace-pre-wrap">
              {aiAnalysis}
            </div>
          </div>
        )}

        {aiEntitySearches.length > 0 && !isAiSuggesting && (
          <p className="text-xs text-purple-600 dark:text-purple-400">
            Entity lookups needed: {aiEntitySearches.map(e => `${e.field} (${e.searchTerms.join(', ')})`).join('; ')}
          </p>
        )}
      </div>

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
          onClick={() => doSave(false)}
          disabled={isSaving || !((searchValues.name as string)?.trim())}
          className="flex-1 px-3 py-2 text-sm font-medium text-white bg-green-600 rounded-md hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {isSaving ? 'Saving…' : (loadedSearchId && loadedSearchName === (searchValues.name as string)?.trim() ? 'Update Search' : 'Save Search')}
        </button>
      </div>

      {/* Active checkbox */}
      <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300 cursor-pointer">
        <input
          type="checkbox"
          checked={isActive}
          onChange={(e) => setIsActive(e.target.checked)}
          className="w-4 h-4 rounded border-gray-300 dark:border-gray-600 text-blue-600 focus:ring-blue-500"
        />
        Activate immediately
        <span className="text-xs text-gray-500 dark:text-gray-400">(worker will begin post engagement when saved)</span>
      </label>

      {/* ── Series Section ──────────────────────────────────────────────── */}
      <div className="p-3 border border-amber-300 dark:border-amber-700 rounded-lg bg-amber-50 dark:bg-amber-900/20 space-y-2">
        <label className="block text-xs font-medium text-amber-700 dark:text-amber-300">
          Series — Multi-Page Search + AI Comments
        </label>

        {!voiceContext && (
          <p className="text-xs text-amber-600 dark:text-amber-400">
            Brand profile required. Please generate one in the Voice Context form first.
          </p>
        )}

        <div className="flex gap-2">
          <textarea
            value={seriesIntent}
            onChange={(e) => setSeriesIntent(e.target.value)}
            placeholder="Describe your engagement intent… e.g. 'Comment on posts about sales automation to build authority in RevOps'"
            rows={2}
            className="flex-1 px-3 py-2 border border-amber-300 dark:border-amber-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 resize-none"
          />
          <button
            type="button"
            onClick={startSeries}
            disabled={isSeriesRunning || !seriesIntent.trim() || !socketConnected || !voiceContext}
            className="px-4 py-2 text-sm font-medium text-white bg-amber-600 rounded-md hover:bg-amber-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors self-end"
          >
            {isSeriesRunning ? (
              <span className="flex items-center gap-1.5">
                <span className="animate-spin rounded-full h-3.5 w-3.5 border-2 border-white border-t-transparent" />
                Running…
              </span>
            ) : 'Series'}
          </button>
        </div>

        <label className="flex items-center gap-2 text-xs text-amber-700 dark:text-amber-300 cursor-pointer">
          <input
            type="checkbox"
            checked={allowStories}
            onChange={(e) => setAllowStories(e.target.checked)}
            className="w-3.5 h-3.5 rounded border-amber-400 dark:border-amber-600 text-amber-600 focus:ring-amber-500"
          />
          Allow fabricated stories / anecdotes in comments
        </label>

        {seriesStatus && isSeriesRunning && (
          <p className="text-xs text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
            <span className="animate-spin rounded-full h-3 w-3 border-2 border-amber-500 border-t-transparent" />
            {seriesStatus}
          </p>
        )}

        {seriesError && (
          <p className="text-xs text-red-600 dark:text-red-400">{seriesError}</p>
        )}

        {seriesComments.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-medium text-amber-700 dark:text-amber-300 uppercase tracking-wide">
              Series Results — {seriesComments.length} qualifying post{seriesComments.length !== 1 ? 's' : ''}
            </p>
            <div className="max-h-96 overflow-y-auto space-y-2 pr-1">
              {seriesComments.map((sc) => {
                const post = seriesPosts.find(p => p.id === sc.postId);
                return (
                  <div key={sc.postId} className="px-3 py-2 rounded-lg border border-amber-200 dark:border-amber-700 bg-white dark:bg-gray-800 text-xs space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-gray-900 dark:text-white">
                          {post?.author?.name ?? 'Unknown Author'}
                          {post?.author?.is_company && <span className="ml-1 text-gray-400">(Company)</span>}
                        </p>
                        {post?.author?.headline && (
                          <p className="text-gray-500 dark:text-gray-400 text-[10px] truncate">{post.author.headline}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className={`px-1.5 py-0.5 rounded font-semibold ${
                          sc.rating >= 9 ? 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400'
                            : sc.rating >= 8 ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400'
                            : 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400'
                        }`}>
                          {sc.rating}/10
                        </span>
                        <button
                          type="button"
                          onClick={() => downloadPostReport(sc.postId)}
                          className="text-amber-600 dark:text-amber-400 hover:underline text-[10px]"
                        >
                          Download
                        </button>
                      </div>
                    </div>
                    {post?.text && (
                      <p className="text-gray-600 dark:text-gray-300 line-clamp-2">{post.text}</p>
                    )}
                    {sc.comment && (
                      <div className="p-2 bg-amber-50 dark:bg-amber-900/20 rounded border border-amber-200 dark:border-amber-700 text-gray-700 dark:text-gray-300">
                        <span className="text-[10px] font-medium text-amber-600 dark:text-amber-400 uppercase">Generated Comment:</span>
                        <p className="mt-0.5">{sc.comment}</p>
                      </div>
                    )}
                    {sc.error && (
                      <p className="text-red-500 text-[10px]">Comment failed: {sc.error}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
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
              <div key={r.id ?? i} className="px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700/40 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 dark:text-white">
                      {r.author?.name ?? 'Unknown Author'}
                      {r.author?.is_company && <span className="ml-1 text-gray-400">(Company)</span>}
                    </p>
                    {r.author?.headline && (
                      <p className="text-gray-500 dark:text-gray-400 text-[10px] truncate">{r.author.headline}</p>
                    )}
                  </div>
                  <span className="text-gray-400 dark:text-gray-500 shrink-0">{r.date ?? ''}</span>
                </div>
                {r.text && (
                  <p className="mt-1 text-gray-600 dark:text-gray-300 line-clamp-3">{r.text}</p>
                )}
                <div className="flex gap-3 mt-1.5 text-gray-400 dark:text-gray-500">
                  {r.reaction_counter != null && <span>{r.reaction_counter} reactions</span>}
                  {r.comment_counter != null && <span>{r.comment_counter} comments</span>}
                  {r.repost_counter != null && <span>{r.repost_counter} reposts</span>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Update Confirmation Modal ─────────────────────────────────────── */}
      {showUpdateModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60]">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-sm w-full mx-4 p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
              Update Existing Search?
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
              A search named &ldquo;{loadedSearchName}&rdquo; already exists. Do you want to update it with the current values?
            </p>
            <div className="flex gap-3 justify-end">
              <button
                type="button"
                onClick={() => { setShowUpdateModal(false); setPendingSave(false); }}
                className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmUpdate}
                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 transition-colors"
              >
                Yes, Update
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
