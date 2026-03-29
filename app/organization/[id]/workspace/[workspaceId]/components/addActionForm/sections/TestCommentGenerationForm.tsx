'use client';

import { useState, useEffect, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { useSocket } from '@/lib/socket/SocketProvider';
import { v4 as uuidv4 } from 'uuid';
import { getVoiceContext } from '@/global_actions/database/voiceContextCRUD';

// ── Types ────────────────────────────────────────────────────────────────────

interface SavedPostEngagementSearch {
  id: string;
  name: string;
  keywords?: string;
  isActive: boolean;
}

interface PostResult {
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

interface RankedPost {
  index: number;
  score: number;
  reason: string;
}

interface VoiceContextData {
  styleSummary?: string | null;
  backgroundSummary?: string | null;
}

interface TestCommentGenerationFormProps {
  mediaAccountId: string;
  workspaceId: string;
}

// ── Component ────────────────────────────────────────────────────────────────
export default function TestCommentGenerationForm({
  mediaAccountId,
  workspaceId,
}: TestCommentGenerationFormProps) {
  const { data: session } = useSession();
  const socket = useSocket();
  const userId = session?.user?.id ?? '';

  // Saved searches
  const [savedSearches, setSavedSearches] = useState<SavedPostEngagementSearch[]>([]);
  const [selectedSearchId, setSelectedSearchId] = useState('');

  // Voice context / brand profile
  const [voiceContext, setVoiceContext] = useState<VoiceContextData | null>(null);
  const [voiceError, setVoiceError] = useState<string | null>(null);

  // Intent
  const [intent, setIntent] = useState('');

  // Post sample
  const [isFetchingSample, setIsFetchingSample] = useState(false);
  const [samplePosts, setSamplePosts] = useState<PostResult[]>([]);
  const [sampleError, setSampleError] = useState<string | null>(null);

  // Ranking
  const [isRanking, setIsRanking] = useState(false);
  const [rankedPosts, setRankedPosts] = useState<RankedPost[]>([]);
  const [rankError, setRankError] = useState<string | null>(null);

  // Comment generation
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedComment, setGeneratedComment] = useState<string | null>(null);
  const [commentError, setCommentError] = useState<string | null>(null);
  const [commentTargetPost, setCommentTargetPost] = useState<PostResult | null>(null);

  // ── Load saved post engagement searches ──────────────────────────────────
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

  // ── Load voice context ───────────────────────────────────────────────────
  const loadVoiceContext = useCallback(async () => {
    try {
      const { result, error } = await getVoiceContext(mediaAccountId);
      if (error) {
        setVoiceError(error);
        return;
      }
      if (!result?.styleSummary || !result?.backgroundSummary) {
        setVoiceError('Brand profile not found. Please generate one in the Voice Context form first.');
        return;
      }
      setVoiceContext({ styleSummary: result.styleSummary, backgroundSummary: result.backgroundSummary });
      setVoiceError(null);
    } catch {
      setVoiceError('Failed to load brand profile.');
    }
  }, [mediaAccountId]);

  useEffect(() => {
    loadSavedSearches();
    loadVoiceContext();
  }, [loadSavedSearches, loadVoiceContext]);

  // ── Socket listeners ─────────────────────────────────────────────────────
  useEffect(() => {
    if (!socket) return;

    const handleWorkerEvent = (payload: { id: string; type: string; data: unknown }) => {
      if (payload.id !== mediaAccountId) return;
      const data = payload.data as any;

      // Post search results
      if (payload.type === 'c_post_search_response') {
        if (data.status === 'results') {
          setSamplePosts(data.data?.results ?? []);
          setSampleError(null);
          setIsFetchingSample(false);
        } else if (data.status === 'error') {
          setSampleError(data.message ?? 'Failed to fetch sample posts');
          setSamplePosts([]);
          setIsFetchingSample(false);
        }
      }

      // Rank response
      if (payload.type === 'test_rank_posts_response') {
        if (data.status === 'success') {
          setRankedPosts(data.ranked ?? []);
          setRankError(null);
          setIsRanking(false);
        } else if (data.status === 'error') {
          setRankError(data.message ?? 'Ranking failed');
          setIsRanking(false);
        }
      }

      // Comment generation response
      if (payload.type === 'test_generate_comment_response') {
        if (data.status === 'success') {
          setGeneratedComment(data.comment ?? '');
          setCommentError(null);
          setIsGenerating(false);
        } else if (data.status === 'error') {
          setCommentError(data.message ?? 'Comment generation failed');
          setIsGenerating(false);
        }
      }
    };

    socket.on('worker:event', handleWorkerEvent);
    return () => { socket.off('worker:event', handleWorkerEvent); };
  }, [socket, mediaAccountId]);

  // ── Get sample posts from selected search ────────────────────────────────
  const getSamplePosts = async () => {
    if (!socket?.connected || !selectedSearchId) return;

    setIsFetchingSample(true);
    setSampleError(null);
    setSamplePosts([]);
    setRankedPosts([]);
    setGeneratedComment(null);
    setCommentTargetPost(null);

    // Load the saved search params
    try {
      const res = await fetch(`/api/post-engagement-searches/${selectedSearchId}`);
      if (!res.ok) {
        setSampleError('Failed to load search parameters');
        setIsFetchingSample(false);
        return;
      }
      const searchData = await res.json();

      // Clean up form metadata and extract IDs from sub-objects
      const clean: Record<string, unknown> = {};
      const excludeKeys = new Set(['id', 'mediaAccountId', 'createdAt', 'updatedAt', 'isActive', 'formState']);
      for (const [k, v] of Object.entries(searchData)) {
        if (excludeKeys.has(k)) continue;
        if (v === undefined || v === null || v === '') continue;
        clean[k] = v;
      }

      const uuid = uuidv4();
      socket.emit('action:submit', {
        mediaAccountId,
        type: 'c_post_search',
        data: { uuid, workspaceId, userId, searchParams: clean },
      });
    } catch {
      setSampleError('Error loading search parameters');
      setIsFetchingSample(false);
    }
  };

  // ── Rank posts by relevance ──────────────────────────────────────────────
  const rankPosts = () => {
    if (!socket?.connected || samplePosts.length === 0 || !voiceContext?.backgroundSummary || !intent.trim()) return;

    setIsRanking(true);
    setRankError(null);
    setRankedPosts([]);
    setGeneratedComment(null);
    setCommentTargetPost(null);

    const uuid = uuidv4();
    socket.emit('action:submit', {
      mediaAccountId,
      type: 'test_rank_posts',
      data: {
        uuid,
        workspaceId,
        userId,
        posts: samplePosts,
        backgroundSummary: voiceContext.backgroundSummary,
        intent: intent.trim(),
      },
    });
  };

  // ── Generate comment on top-ranked post ──────────────────────────────────
  const generateComment = () => {
    if (!socket?.connected || rankedPosts.length === 0 || !voiceContext) return;

    const topRanked = rankedPosts[0];
    const post = samplePosts[topRanked.index];
    if (!post) return;

    setIsGenerating(true);
    setCommentError(null);
    setGeneratedComment(null);
    setCommentTargetPost(post);

    const uuid = uuidv4();
    socket.emit('action:submit', {
      mediaAccountId,
      type: 'test_generate_comment',
      data: {
        uuid,
        workspaceId,
        userId,
        post,
        styleSummary: voiceContext.styleSummary,
        backgroundSummary: voiceContext.backgroundSummary,
        intent: intent.trim(),
      },
    });
  };

  // ── Download result as text file ─────────────────────────────────────────
  const downloadResult = () => {
    if (!commentTargetPost || !generatedComment) return;

    const authorName = commentTargetPost.author?.name || 'Unknown';
    const authorHeadline = commentTargetPost.author?.headline || '';
    const postText = commentTargetPost.text || '';

    const content =
`=== TEST COMMENT GENERATION RESULT ===
Generated: ${new Date().toISOString()}
Intent: ${intent}

=== ORIGINAL POST ===
Author: ${authorName} (${authorHeadline})
${commentTargetPost.share_url ? `URL: ${commentTargetPost.share_url}` : ''}

${postText}

=== GENERATED COMMENT ===
${generatedComment}
`;

    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `test-comment-${Date.now()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const socketConnected = !!socket?.connected;
  const canGetSample = socketConnected && !!selectedSearchId;
  const canRank = socketConnected && samplePosts.length > 0 && !!voiceContext?.backgroundSummary && !!intent.trim();
  const canGenerate = socketConnected && rankedPosts.length > 0 && !!voiceContext;

  // ── Render ───────────────────────────────────────────────────────────────
  return (
    <div className="text-sm space-y-4">
      <p className="text-xs text-gray-500 dark:text-gray-400">
        Test the LLM comment generation quality. Select a post engagement search, fetch sample posts,
        then let the LLM rank and generate a comment in your brand voice.
      </p>

      {/* Voice context status */}
      {voiceError ? (
        <div className="p-3 bg-amber-900/20 border border-amber-600 rounded-lg text-xs text-amber-400">
          {voiceError}
        </div>
      ) : voiceContext ? (
        <div className="p-3 bg-green-900/20 border border-green-700 rounded-lg text-xs text-green-400">
          Brand profile loaded (style + background summaries available)
        </div>
      ) : null}

      {/* Select saved search */}
      <div>
        <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
          Post Engagement Search
        </label>
        <select
          value={selectedSearchId}
          onChange={(e) => setSelectedSearchId(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">Select a saved search…</option>
          {savedSearches.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name} {s.isActive ? '(Active)' : ''}
            </option>
          ))}
        </select>
      </div>

      {/* Intent */}
      <div>
        <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
          Engagement Intent
        </label>
        <textarea
          value={intent}
          onChange={(e) => setIntent(e.target.value)}
          placeholder="Describe the goal of your engagement, e.g. 'Build rapport with SaaS founders to generate consulting leads'"
          rows={3}
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
        />
      </div>

      {/* Get Sample button */}
      <button
        type="button"
        onClick={getSamplePosts}
        disabled={!canGetSample || isFetchingSample}
        className="w-full px-3 py-2 text-sm font-medium border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {isFetchingSample ? (
          <span className="flex items-center justify-center gap-2">
            <span className="animate-spin rounded-full h-3.5 w-3.5 border-2 border-blue-500 border-t-transparent" />
            Fetching Posts…
          </span>
        ) : 'Get Sample Posts'}
      </button>

      {sampleError && (
        <p className="text-xs text-red-500">{sampleError}</p>
      )}

      {/* Sample results */}
      {samplePosts.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-xs font-medium text-gray-400">
            {samplePosts.length} posts fetched
          </h4>
          <div className="max-h-48 overflow-y-auto space-y-2 border border-gray-600 rounded-lg p-2 bg-gray-800/50">
            {samplePosts.map((post, i) => (
              <div key={post.id || i} className="p-2 bg-gray-700/50 rounded text-xs">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-medium text-gray-200">{post.author?.name || 'Unknown'}</span>
                  {post.author?.headline && (
                    <span className="text-gray-500 truncate text-[10px]">{post.author.headline}</span>
                  )}
                </div>
                <p className="text-gray-300 line-clamp-2">{post.text}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Rank + Test button */}
      {samplePosts.length > 0 && (
        <button
          type="button"
          onClick={rankPosts}
          disabled={!canRank || isRanking}
          className="w-full px-3 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {isRanking ? (
            <span className="flex items-center justify-center gap-2">
              <span className="animate-spin rounded-full h-3.5 w-3.5 border-2 border-white border-t-transparent" />
              Ranking Posts…
            </span>
          ) : 'Rank Posts by Relevance'}
        </button>
      )}

      {rankError && (
        <p className="text-xs text-red-500">{rankError}</p>
      )}

      {/* Ranked results */}
      {rankedPosts.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-xs font-medium text-gray-400">
            Posts ranked by relevance
          </h4>
          <div className="max-h-64 overflow-y-auto space-y-2 border border-gray-600 rounded-lg p-2 bg-gray-800/50">
            {rankedPosts.map((rp, rank) => {
              const post = samplePosts[rp.index];
              if (!post) return null;
              return (
                <div key={rp.index} className="p-2 bg-gray-700/50 rounded text-xs">
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-medium text-gray-200">
                      #{rank + 1} — {post.author?.name || 'Unknown'}
                    </span>
                    <span className="text-blue-400 font-mono text-[10px]">
                      Score: {rp.score}/10
                    </span>
                  </div>
                  <p className="text-gray-300 line-clamp-2 mb-1">{post.text}</p>
                  <p className="text-gray-500 italic text-[10px]">{rp.reason}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Generate comment button */}
      {rankedPosts.length > 0 && (
        <button
          type="button"
          onClick={generateComment}
          disabled={!canGenerate || isGenerating}
          className="w-full px-3 py-2 text-sm font-medium text-white bg-purple-600 rounded-md hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {isGenerating ? (
            <span className="flex items-center justify-center gap-2">
              <span className="animate-spin rounded-full h-3.5 w-3.5 border-2 border-white border-t-transparent" />
              Generating Comment…
            </span>
          ) : `Generate Comment on #1 Post (${samplePosts[rankedPosts[0]?.index]?.author?.name || 'Top Post'})`}
        </button>
      )}

      {commentError && (
        <p className="text-xs text-red-500">{commentError}</p>
      )}

      {/* Generated comment result */}
      {generatedComment && commentTargetPost && (
        <div className="space-y-3 p-3 border border-gray-600 rounded-lg bg-gray-800/50">
          <h4 className="text-xs font-medium text-gray-300">Generated Comment</h4>

          <div className="p-2 bg-gray-700/50 rounded text-xs">
            <p className="text-gray-400 mb-1 text-[10px]">
              On post by <span className="text-gray-300 font-medium">{commentTargetPost.author?.name}</span>:
            </p>
            <p className="text-gray-400 line-clamp-2 mb-2 italic">{commentTargetPost.text}</p>
            <div className="border-t border-gray-600 pt-2">
              <p className="text-gray-200 whitespace-pre-wrap">{generatedComment}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={downloadResult}
            className="w-full px-3 py-2 text-sm font-medium border border-green-600 text-green-400 rounded-md hover:bg-green-900/20 transition-colors"
          >
            Download as Text File
          </button>
        </div>
      )}

      {/* Socket status */}
      {!socketConnected && (
        <p className="text-xs text-amber-500 dark:text-amber-400 flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500 inline-block" />
          Socket disconnected — features unavailable until reconnected.
        </p>
      )}
    </div>
  );
}
