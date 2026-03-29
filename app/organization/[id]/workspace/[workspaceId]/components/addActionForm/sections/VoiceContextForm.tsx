'use client';

import { useState, useEffect, useCallback } from 'react';
import type { Socket } from 'socket.io-client';
import type { VoiceContextFormData, VoiceContextSummaryResponse } from '../types';
import { upsertVoiceContext } from '@/global_actions/database/voiceContextCRUD';
import { getVoiceContext } from '@/global_actions/database/voiceContextCRUD';

// ── Socket event contract ────────────────────────────────────────────────────
// Emit:  action:submit  { mediaAccountId, type: 'generate_voice_summary', data: { uuid, workspaceId, ...allFields } }
// Recv:  worker:event   { id: mediaAccountId, type: 'voice_summary_response', data: VoiceContextSummaryResponse }

const MAX_WORDS = 2000;

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

// ── Test data from chatbot_workflow.txt ───────────────────────────────────────
const TEST_DATA: VoiceContextFormData = {
  role: `I specialize in two equally important services: I'm a maestro of international expansion, helping medium-sized companies scale globally with smarter, faster, and more cost-effective strategies. From market entry to partnerships and operations setup, I guide clients through every step with a proven system backed by 25+ years of experience and over $500M in international revenue growth. I'm also building a new AI-powered service that matches startups with aligned investors, without relying on closed networks or outdated connections. This innovative approach helps both founders and funders find the right fit more efficiently. I do this under the Bizdeglo brand—offering practical, results-driven strategies for growth across regions like the U.S., LATAM, UK, EMEA, and beyond.`,
  targetAudience: `I focus on two key audiences:\n\nMedium-sized companies looking to expand internationally—either from the U.S. to global markets or into the U.S. from abroad. Given the shifting economic landscape and rising trade barriers, many of these companies are seeking trusted guidance to enter new markets efficiently. I have unique strengths in regions like the U.S., LATAM, UK, Spain, Italy, EMEA, and Australia.\n\nAngel investors, venture capitalists, and private equity groups, especially in the U.S. and Europe, who are open to discovering high-potential startups through organic, relationship-driven introductions. My goal is to engage them in conversation and ultimately arrange video presentations with aligned startup founders.`,
  goals: `I like to use the "Challenger sales" methodology. I help my clients achieve two key outcomes:\n- Faster, smarter, and more cost-effective international expansion, enabling them to enter new markets with less friction and begin generating ROI sooner.\n- Investor-startup matching without barriers—I remove the usual limitations of closed networks or cold outreach by using AI-powered methods and strategic positioning to facilitate warm, meaningful introductions that align interest and timing.`,
  achievements: '',
  textSample1: `The Art of "Seeing" – Chapter 3\nBy Tamer Flores – CEO, International Growth Specialist\n\nHave you ever "SEEN" the opportunity to get ahead in your market with just a few adaptations of your product and exceptionally take advantage of it?\n\nWith the right Expansion & Commercial knowledge you just might have the chance to do that, and this is one time when I seized such opportunity.\n\nTHE CASE OF "REQUESTING THE RIGHT FEATURES FOR YOUR MARKET":\n\nWhen I was working as CEO of a company distributing Pacemakers and Implantable Cardioverter Defibrillators (ICDs) internationally, I was representing a European line that was already big in South America and it still was on the mission to grow bigger. In the cases when you are already important in a market, you compete mostly against your own company and results, to "grow the pie" and not only to "get a bigger piece of the pie," and for doing this some adaptation to the market is necessary.\n\nThe question is: How do you adapt a highly technical product to a market? And the answer is: through cautious observation, listening to your customer, and an open mind from your manufacturer.\n\nIn our case, some of the most advanced features like the "daily automatic follow-ups" (capture, sensing, impedance) were reserved for only a few of the most expensive devices: the top-of-the-line dual chamber ones. That was because in the European and US markets around 90% of the devices sold were dual chamber. However, in South America 70% to 80% of the new devices sold were single chamber devices.\n\nTherefore, my idea was that the manufacturer in their NEXT generation of devices would allow at least one family of single chamber devices to offer "daily automatic follow-ups." A change like this takes some time in this industry, but fortunately the manufacturer was responsive.\n\nAt that moment our market share was 35% percent (the highest one between the competitors) and after this we achieved peaks of 50% for single chamber devices. Our manufacturer made several million dollars by getting sales of these devices in the whole region of South America.`,
  textSample2: `The Art of "Seeing" – Chapter 2\nBy Tamer Flores, CEO and Strategy Specialist\n\nHave you ever "SEEN" the opportunity to get ahead in your market with enough time to build a campaign and really take advantage of it?\n\nWith the right Technical & Commercial knowledge you just might have the chance to do that, and this is one time when I seized such opportunity.\n\nTHE CASE OF THE "PREDICTION OF FUTURE MEDICAL DEVICE FAILURES":\n\nWhen I was working as CEO of a company distributing Pacemakers and Implantable Cardioverter Defibrillators (ICDs) internationally, one day the VP of International Sales from my partner company -the manufacturer- called me to ask for my opinion on the following issue:\n\nSome pacemakers from a competitor were failing by switching from a programable rate of 60 beats per minute (bpm) to 100 bpm without any external intervention or programming.\n\nI told the VP: "This is not good for them but in 6 months it's going to get a lot worse".\n\nSo, due to my technical knowledge and predictions my partner started the planned GLOBAL marketing campaign, and 6 months after that, exactly as I predicted the competitor's ICDs showed failures because they hadn't recalled those units on time. Their stock price plummeted to almost half of what it was before the issue, and it took several years for it to recover.\n\nMy partner company though made several hundred million dollars by taking over sales of these devices all over the world thanks to my prediction.`,
  textSample3: `The Art of "Seeing" – Chapter 1\nBy Tamer Flores, CEO and Strategy Specialist\n\nHave you ever been in a situation where you didn't know that you had a rising issue right in front of you?\n\nWhat happens when you "see" something but you don't acknowledge the problem and because of that, you don't do anything to fix it? Many times, an outsider will say "but that was obvious", or even think that it was "easy to solve". It's always easier to be the General after the battle.\n\nTHE CASE OF THE "PERMISSIVE" TESTERS:\n\nEarly in my career I was a Manufacturing Engineer in a Pacemaker/ICD plant. Some Integrated Circuit modules for Telemetry and Therapy failed every day, and the procedure called to send them to be retested without any re-work.\n\nWRONG!\n\n1. SEEING: The procedure was to send them back to be re-tested. Some failed again, some didn't.\n2. INSTINCT: Why would many pass on re-test and some fail again?\n3. INVESTIGATING: The parts that failed came from Testers 3 and 7 out of seven machines.\n\nWRONG AGAIN: SEEING THE DANGER!\n\n7. ANALYSIS 2: What if the Testers that are passing the units are the ones giving wrong results? Wouldn't we be passing "bad" units every day?\n8. SOLUTION: We decided to write a "Philosophy of Testing" document, which described how any passing units from any of the Testers were units in perfect condition for continuing through production.`,
  articleSample: `Chief Innovation Officer: Driving Change in Today's Business Landscape\n\nIn today's fast-paced and ever-changing business landscape, innovation is key to staying ahead of the competition. Companies are constantly searching for ways to improve their products, services, and operations, and that's where the Chief Innovation Officer (CIO) comes in.\n\nAs the name suggests, the CIO is responsible for leading innovation within an organization. They work with teams across the company to identify opportunities for growth and development, and then create and implement strategies to bring these ideas to life.\n\nThe CIO plays a crucial role in shaping a company's culture and ensuring that it remains open to new ideas and technologies. They also work closely with senior leaders to ensure that innovation is integrated into the company's overall strategy and that resources are allocated to support new initiatives.\n\nIn conclusion, the Chief Innovation Officer plays a vital role in ensuring that a company remains at the cutting edge of its industry. By leading innovation and fostering a culture of continuous improvement, the CIO helps to ensure that a company remains relevant and competitive in today's rapidly evolving business landscape.`,
  conversationSample: '',
  styleSummary: '',
  backgroundSummary: '',
};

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
    backgroundSummary: '',
    role: '',
    targetAudience: '',
    goals: '',
    achievements: '',
    articleSample: '',
    conversationSample: '',
  });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loadingExisting, setLoadingExisting] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [summaryResponse, setSummaryResponse] = useState<VoiceContextSummaryResponse | null>(null);
  const [activeSection, setActiveSection] = useState<'professional' | 'writing'>('professional');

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
            backgroundSummary: result.backgroundSummary || '',
            role: result.role || '',
            targetAudience: result.targetAudience || '',
            goals: result.goals || '',
            achievements: result.achievements || '',
            articleSample: result.articleSample || '',
            conversationSample: result.conversationSample || '',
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

      if (response.status === 'success') {
        setFormData((prev) => ({
          ...prev,
          ...(response.summary ? { styleSummary: response.summary } : {}),
          ...(response.backgroundSummary ? { backgroundSummary: response.backgroundSummary } : {}),
        }));
      }
      if (response.status === 'error') {
        setError(response.message || 'Failed to generate brand profile.');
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

  // ── Generate Brand Profile (sends to worker via socket) ───────────────────
  const handleGetSummary = useCallback(() => {
    setError(null);
    setSuccess(null);

    if (!formData.textSample1.trim() || !formData.textSample2.trim() || !formData.textSample3.trim()) {
      setError('All three LinkedIn post samples are required to generate a brand profile.');
      return;
    }

    for (const [idx, sample] of [formData.textSample1, formData.textSample2, formData.textSample3].entries()) {
      if (countWords(sample) > MAX_WORDS) {
        setError(`LinkedIn Post ${idx + 1} exceeds the ${MAX_WORDS} word limit.`);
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
        role: formData.role.trim() || undefined,
        targetAudience: formData.targetAudience.trim() || undefined,
        goals: formData.goals.trim() || undefined,
        achievements: formData.achievements.trim() || undefined,
        articleSample: formData.articleSample.trim() || undefined,
        conversationSample: formData.conversationSample.trim() || undefined,
      },
    });

    setSummaryResponse({ uuid, status: 'pending', message: 'Generating brand profile…' });
    setLoading(true);
  }, [socket, mediaAccountId, workspaceId, formData]);

  // ── Save voice context to database ────────────────────────────────────────
  const handleSave = useCallback(async () => {
    setError(null);
    setSuccess(null);

    if (!formData.textSample1.trim() || !formData.textSample2.trim() || !formData.textSample3.trim()) {
      setError('All three LinkedIn post samples are required.');
      return;
    }

    if (!formData.styleSummary.trim()) {
      setError('Please generate a brand profile first before saving.');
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
        backgroundSummary: formData.backgroundSummary.trim() || undefined,
        role: formData.role.trim() || undefined,
        targetAudience: formData.targetAudience.trim() || undefined,
        goals: formData.goals.trim() || undefined,
        achievements: formData.achievements.trim() || undefined,
        articleSample: formData.articleSample.trim() || undefined,
        conversationSample: formData.conversationSample.trim() || undefined,
      });

      if (saveError) {
        setError(typeof saveError === 'string' ? saveError : 'Failed to save brand profile.');
      } else {
        setSuccess('Brand profile saved successfully!');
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
        <p className="text-sm text-gray-500 dark:text-gray-400">Loading brand profile…</p>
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
      <h3 className="text-sm font-semibold text-purple-700 dark:text-purple-300 uppercase tracking-wide mb-1">
        Brand Profile
      </h3>
      <p className="text-xs text-gray-600 dark:text-gray-400 mb-4">
        Build your AI voice wrapper. Provide professional context and writing samples so
        the AI can authentically engage as you.
      </p>

      {/* Test data toggle */}
      <label className="flex items-center gap-2 mb-4 cursor-pointer">
        <input
          type="checkbox"
          onChange={(e) => {
            if (e.target.checked) {
              setFormData((prev) => ({ ...prev, ...TEST_DATA, styleSummary: prev.styleSummary, backgroundSummary: prev.backgroundSummary }));
            } else {
              setFormData({ textSample1: '', textSample2: '', textSample3: '', styleSummary: '', backgroundSummary: '', role: '', targetAudience: '', goals: '', achievements: '', articleSample: '', conversationSample: '' });
            }
          }}
          className="accent-purple-600"
        />
        <span className="text-xs text-purple-600 dark:text-purple-400 font-medium">Fill with test data</span>
      </label>

      {/* Section tabs */}
      <div className="flex border-b border-purple-200 dark:border-purple-700 mb-4">
        <button
          type="button"
          onClick={() => setActiveSection('professional')}
          className={`px-3 py-2 text-xs font-medium border-b-2 transition-colors ${
            activeSection === 'professional'
              ? 'border-purple-600 text-purple-700 dark:text-purple-300'
              : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'
          }`}
        >
          Professional Info
        </button>
        <button
          type="button"
          onClick={() => setActiveSection('writing')}
          className={`px-3 py-2 text-xs font-medium border-b-2 transition-colors ${
            activeSection === 'writing'
              ? 'border-purple-600 text-purple-700 dark:text-purple-300'
              : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'
          }`}
        >
          Writing Samples
        </button>
      </div>

      {/* ── Professional Information Section ─────────────────────────────── */}
      {activeSection === 'professional' && (
        <div>
          <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">
            Background info that gives the AI factual context to engage authentically as you.
          </p>

          {/* Role */}
          <div className="mb-4">
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
              Profession / Role
            </label>
            <input
              type="text"
              value={formData.role}
              onChange={(e) => handleFieldChange('role', e.target.value)}
              placeholder="e.g., SaaS Founder, Marketing Director, Sales Consultant…"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-colors"
            />
          </div>

          {/* Target Audience */}
          <div className="mb-4">
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
              Target Audience
            </label>
            <textarea
              value={formData.targetAudience}
              onChange={(e) => handleFieldChange('targetAudience', e.target.value)}
              placeholder="Who are you trying to reach? e.g., B2B SaaS founders, enterprise CTOs, small business owners…"
              rows={2}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-colors resize-y"
            />
          </div>

          {/* Goals */}
          <div className="mb-4">
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
              Goals &amp; Methodology
            </label>
            <textarea
              value={formData.goals}
              onChange={(e) => handleFieldChange('goals', e.target.value)}
              placeholder="What are you working toward? How do you approach your work?…"
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-colors resize-y"
            />
          </div>

          {/* Achievements */}
          <div className="mb-4">
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
              Key Achievements
            </label>
            <textarea
              value={formData.achievements}
              onChange={(e) => handleFieldChange('achievements', e.target.value)}
              placeholder="Notable results, milestones, credentials, or recognitions…"
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-colors resize-y"
            />
          </div>
        </div>
      )}

      {/* ── Writing Samples Section ──────────────────────────────────────── */}
      {activeSection === 'writing' && (
        <div>
          <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">
            Provide writing samples so the AI can replicate your voice and style. LinkedIn posts are required; article and conversation samples are optional but improve accuracy.
          </p>

          {/* LinkedIn Post samples (required) */}
          {(['textSample1', 'textSample2', 'textSample3'] as const).map((field, idx) => (
            <div key={field} className="mb-4">
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                LinkedIn Post {idx + 1} <span className="text-red-500">*</span>
                <span className={`float-right font-normal ${
                  wordCounts[idx] > MAX_WORDS ? 'text-red-500' : 'text-gray-400 dark:text-gray-500'
                }`}>
                  {wordCounts[idx]}/{MAX_WORDS} words
                </span>
              </label>
              <textarea
                value={formData[field]}
                onChange={(e) => handleFieldChange(field, e.target.value)}
                placeholder={`Paste one of your LinkedIn posts…`}
                rows={5}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-colors resize-y"
              />
            </div>
          ))}

          {/* Article sample (optional) */}
          <div className="mb-4">
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
              Article / Blog Sample
              <span className="ml-1 text-gray-400 dark:text-gray-500 font-normal">(optional)</span>
            </label>
            <textarea
              value={formData.articleSample}
              onChange={(e) => handleFieldChange('articleSample', e.target.value)}
              placeholder="Paste an excerpt from a blog post, newsletter, or article you've written…"
              rows={5}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-colors resize-y"
            />
          </div>

          {/* Conversation sample (optional) */}
          <div className="mb-4">
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
              Conversation Sample
              <span className="ml-1 text-gray-400 dark:text-gray-500 font-normal">(optional)</span>
            </label>
            <textarea
              value={formData.conversationSample}
              onChange={(e) => handleFieldChange('conversationSample', e.target.value)}
              placeholder="Paste examples of how you write in DMs, chats, or casual messages…"
              rows={4}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-colors resize-y"
            />
          </div>
        </div>
      )}

      {/* Generate Brand Profile button */}
      <button
        type="button"
        onClick={handleGetSummary}
        disabled={loading || !socket?.connected}
        className="w-full px-4 py-2 text-sm font-medium text-white bg-purple-600 rounded-md hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors mb-4"
      >
        {loading ? 'Generating Brand Profile…' : 'Generate Brand Profile'}
      </button>

      {/* Background Summary display/edit */}
      {(formData.backgroundSummary || summaryResponse) && (
        <div className="mb-4">
          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
            Background Summary
            {summaryResponse?.status === 'pending' && (
              <span className="ml-2 text-yellow-600 dark:text-yellow-400 font-normal">
                Generating…
              </span>
            )}
          </label>
          <textarea
            value={formData.backgroundSummary}
            onChange={(e) => handleFieldChange('backgroundSummary', e.target.value)}
            placeholder="Professional background summary will appear here after generation…"
            rows={6}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-colors resize-y"
          />
        </div>
      )}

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
            placeholder="Writing style summary will appear here after generation…"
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
        {saving ? 'Saving…' : 'Save Brand Profile'}
      </button>
    </div>
  );
}
