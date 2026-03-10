'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useSocket } from '@/lib/socket/SocketProvider';
import type { WorkerEvent } from '@/lib/redux/hooks/useWorkerEvent';

// ── Types ────────────────────────────────────────────────────────────────────

interface ScheduleData {
  schedule: { type: string; calls: number }[][];
  workerStatus?: string;
  currentTask: { type: string } | null;
  tranchesRemaining: number;
  impromptuTasks: number;
  status?: string;
  message?: string;
}

interface AccountActivity {
  scheduledPosts: ScheduledPost[];
  completedPosts: CompletedPost[];
  activeCampaigns: Campaign[];
  completedCampaigns: Campaign[];
}

interface ScheduledPost {
  id: string;
  text: string | null;
  postDate: string | null;
  externalLink: string | null;
  asOrganization: string | null;
  provider: string;
  createdAt: string;
}

interface CompletedPost extends ScheduledPost {
  posted: string;
}

interface Campaign {
  id: string;
  scheduledDate: string | null;
  isActive: boolean;
  isCompleted: boolean;
  searchName: string;
  formState: string | null;
  messageName: string;
  wordCount: number;
  updatedAt?: string;
}

interface LogEntry {
  id: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  timestamp: Date;
}

interface ProcessesPanelProps {
  mediaAccountId: string;
  logEntries: LogEntry[];
  workerEvent: WorkerEvent | undefined;
}

// ── Friendly task type labels ────────────────────────────────────────────────

const taskTypeLabels: Record<string, string> = {
  LINKEDIN_INVITE_CLASSIC: 'Classic Invites',
  LINKEDIN_INVITE_SALES_NAVIGATOR: 'SN Invites',
  LINKEDIN_SALES_NAVIGATOR_MESSAGE: 'SN Messages',
  LINKEDIN_CREATE_POST: 'Create Post',
  LINKEDIN_GET_SEARCH_PARAMS: 'LinkedIn Search',
  LINKEDIN_SALES_NAVIGATOR_SEARCH: 'SN Search',
  long_sleep: 'Sleep',
  short_sleep: 'Short Sleep',
  wake_up: 'Wake Up',
  start_day_cleanup: 'Day Cleanup',
  start_week_cleanup: 'Week Cleanup',
  test_task: 'Test',
  test_run_done: 'Test Complete',
};

function friendlyTaskType(type: string): string {
  return taskTypeLabels[type] || type.replace(/_/g, ' ');
}

// ── Log type colors ──────────────────────────────────────────────────────────

const logTypeColors: Record<string, string> = {
  success: 'text-green-600 dark:text-green-400',
  error: 'text-red-600 dark:text-red-400',
  warning: 'text-yellow-600 dark:text-yellow-400',
  info: 'text-blue-600 dark:text-blue-400',
};

// ── Component ────────────────────────────────────────────────────────────────

export default function ProcessesPanel({
  mediaAccountId,
  logEntries,
  workerEvent,
}: ProcessesPanelProps) {
  const socket = useSocket();

  const [schedule, setSchedule] = useState<ScheduleData | null>(null);
  const [scheduleLoading, setScheduleLoading] = useState(false);
  const [activity, setActivity] = useState<AccountActivity | null>(null);
  const [activityLoading, setActivityLoading] = useState(false);

  const requestedRef = useRef(false);

  // ── Request schedule + activity on mount ───────────────────────────────
  const fetchData = useCallback(() => {
    if (!socket?.connected || !mediaAccountId) return;
    setScheduleLoading(true);
    setActivityLoading(true);
    socket.emit('get_schedule', { mediaAccountId });
    socket.emit('get_account_activity', { mediaAccountId });
  }, [socket, mediaAccountId]);

  useEffect(() => {
    if (!socket || requestedRef.current) return;
    requestedRef.current = true;
    fetchData();
  }, [socket, fetchData]);

  // ── Listen for schedule_response + account_activity_response ──────────
  useEffect(() => {
    if (!workerEvent) return;
    if (workerEvent.type === 'schedule_response') {
      setSchedule(workerEvent.data as ScheduleData);
      setScheduleLoading(false);
    } else if (workerEvent.type === 'account_activity_response') {
      setActivity(workerEvent.data as AccountActivity);
      setActivityLoading(false);
    }
  }, [workerEvent]);

  // ── Render ─────────────────────────────────────────────────────────────
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 p-4">
      {/* ── Left column: Notifications / Activity Log ──────────────────── */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
            Worker Notifications
          </h4>
          <span className="text-[10px] text-gray-400 dark:text-gray-500">
            {logEntries.length} events
          </span>
        </div>
        <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg border border-gray-200 dark:border-gray-700 p-3 max-h-[500px] overflow-y-auto">
          {logEntries.length === 0 ? (
            <p className="text-xs text-gray-400 dark:text-gray-500 italic text-center py-4">
              No activity yet — events will appear here in real time.
            </p>
          ) : (
            <div className="space-y-1">
              {logEntries.map((entry) => (
                <div key={entry.id} className="flex items-start space-x-2 text-xs">
                  <span className="text-gray-400 dark:text-gray-500 tabular-nums shrink-0 mt-px">
                    {entry.timestamp.toLocaleTimeString()}
                  </span>
                  <span className={logTypeColors[entry.type] ?? 'text-gray-700 dark:text-gray-300'}>
                    {entry.message}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── Right column: Schedule + Activity ──────────────────────────── */}
      <div className="space-y-4">
        {/* Worker Schedule */}
        <WorkerScheduleSection
          schedule={schedule}
          loading={scheduleLoading}
          onRefresh={fetchData}
        />

        {/* Account Activity */}
        <AccountActivitySection
          activity={activity}
          loading={activityLoading}
        />
      </div>
    </div>
  );
}

// ── Worker Schedule Section ──────────────────────────────────────────────────

function WorkerScheduleSection({
  schedule,
  loading,
  onRefresh,
}: {
  schedule: ScheduleData | null;
  loading: boolean;
  onRefresh: () => void;
}) {
  const notRunning = schedule?.status === 'not_running';

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <h4 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
          Today&apos;s Schedule
        </h4>
        <button
          onClick={onRefresh}
          className="text-[10px] text-blue-500 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 transition-colors"
        >
          Refresh
        </button>
      </div>
      <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg border border-gray-200 dark:border-gray-700 p-3">
        {loading ? (
          <div className="flex items-center justify-center py-4">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-500" />
            <span className="ml-2 text-xs text-gray-400">Loading schedule…</span>
          </div>
        ) : notRunning ? (
          <p className="text-xs text-gray-400 dark:text-gray-500 italic text-center py-3">
            Worker is not running — start the worker to see the schedule.
          </p>
        ) : !schedule || schedule.schedule.length === 0 ? (
          <p className="text-xs text-gray-400 dark:text-gray-500 italic text-center py-3">
            No tasks scheduled for today.
          </p>
        ) : (
          <div className="space-y-2">
            {/* Current task */}
            {schedule.currentTask && (
              <div className="flex items-center space-x-2 text-xs pb-2 border-b border-gray-200 dark:border-gray-700">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500" />
                </span>
                <span className="text-gray-600 dark:text-gray-300">
                  Currently running: <span className="font-medium">{friendlyTaskType(schedule.currentTask.type)}</span>
                </span>
              </div>
            )}

            {/* Summary stats */}
            <div className="flex items-center space-x-4 text-[10px] text-gray-500 dark:text-gray-400">
              <span>{schedule.tranchesRemaining} tranche{schedule.tranchesRemaining !== 1 ? 's' : ''} remaining</span>
              {schedule.impromptuTasks > 0 && (
                <span className="text-purple-500">{schedule.impromptuTasks} queued task{schedule.impromptuTasks !== 1 ? 's' : ''}</span>
              )}
            </div>

            {/* Tranches */}
            <div className="space-y-1.5">
              {schedule.schedule.map((tranche, i) => (
                <div
                  key={i}
                  className="flex items-start gap-2 text-xs"
                >
                  <span className="text-gray-400 dark:text-gray-500 font-mono shrink-0 mt-px w-6 text-right">
                    #{i + 1}
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {tranche.length === 0 ? (
                      <span className="text-gray-400 italic">sleep</span>
                    ) : (
                      tranche.map((task, j) => (
                        <span
                          key={j}
                          className="inline-flex items-center px-1.5 py-0.5 rounded bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300"
                        >
                          {friendlyTaskType(task.type)}
                          {task.calls > 1 && (
                            <span className="ml-1 text-blue-500 dark:text-blue-400">×{task.calls}</span>
                          )}
                        </span>
                      ))
                    )}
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

// ── Account Activity Section ─────────────────────────────────────────────────

function AccountActivitySection({
  activity,
  loading,
}: {
  activity: AccountActivity | null;
  loading: boolean;
}) {
  if (loading) {
    return (
      <div className="flex items-center justify-center py-4">
        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-500" />
        <span className="ml-2 text-xs text-gray-400">Loading activity…</span>
      </div>
    );
  }

  if (!activity) return null;

  return (
    <div className="space-y-3">
      {/* Scheduled Posts */}
      <CollapsibleSection
        title="Scheduled Posts"
        count={activity.scheduledPosts.length}
        badge="bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300"
      >
        {activity.scheduledPosts.length === 0 ? (
          <p className="text-xs text-gray-400 italic py-2">No scheduled posts.</p>
        ) : (
          <div className="space-y-1.5">
            {activity.scheduledPosts.map((post) => (
              <div key={post.id} className="text-xs p-2 bg-white dark:bg-gray-800 rounded border border-gray-100 dark:border-gray-700">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-gray-500 dark:text-gray-400">
                    {post.postDate ? new Date(post.postDate).toLocaleDateString() : 'No date'}
                  </span>
                  <span className="text-blue-500 text-[10px]">{post.provider}</span>
                </div>
                <p className="text-gray-700 dark:text-gray-300 line-clamp-2">
                  {post.text || '(No text)'}
                </p>
              </div>
            ))}
          </div>
        )}
      </CollapsibleSection>

      {/* Active Campaigns */}
      <CollapsibleSection
        title="Active Campaigns"
        count={activity.activeCampaigns.length}
        badge="bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300"
      >
        {activity.activeCampaigns.length === 0 ? (
          <p className="text-xs text-gray-400 italic py-2">No active campaigns.</p>
        ) : (
          <div className="space-y-1.5">
            {activity.activeCampaigns.map((c) => (
              <CampaignRow key={c.id} campaign={c} />
            ))}
          </div>
        )}
      </CollapsibleSection>

      {/* Completed Campaigns */}
      <CollapsibleSection
        title="Completed Campaigns"
        count={activity.completedCampaigns.length}
        badge="bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400"
        defaultOpen={false}
      >
        {activity.completedCampaigns.length === 0 ? (
          <p className="text-xs text-gray-400 italic py-2">No completed campaigns.</p>
        ) : (
          <div className="space-y-1.5">
            {activity.completedCampaigns.map((c) => (
              <CampaignRow key={c.id} campaign={c} />
            ))}
          </div>
        )}
      </CollapsibleSection>

      {/* Completed Posts */}
      <CollapsibleSection
        title="Completed Posts"
        count={activity.completedPosts.length}
        badge="bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400"
        defaultOpen={false}
      >
        {activity.completedPosts.length === 0 ? (
          <p className="text-xs text-gray-400 italic py-2">No completed posts.</p>
        ) : (
          <div className="space-y-1.5">
            {activity.completedPosts.map((post) => (
              <div key={post.id} className="text-xs p-2 bg-white dark:bg-gray-800 rounded border border-gray-100 dark:border-gray-700">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-gray-500 dark:text-gray-400">
                    Posted: {new Date(post.posted).toLocaleDateString()}
                  </span>
                  <span className="text-green-500 text-[10px]">✓ Posted</span>
                </div>
                <p className="text-gray-700 dark:text-gray-300 line-clamp-2">
                  {post.text || '(No text)'}
                </p>
              </div>
            ))}
          </div>
        )}
      </CollapsibleSection>
    </div>
  );
}

// ── Collapsible Section ──────────────────────────────────────────────────────

function CollapsibleSection({
  title,
  count,
  badge,
  defaultOpen = true,
  children,
}: {
  title: string;
  count: number;
  badge: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div>
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center justify-between w-full text-left group"
      >
        <div className="flex items-center space-x-2">
          <h5 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
            {title}
          </h5>
          <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${badge}`}>
            {count}
          </span>
        </div>
        <svg
          className={`w-3 h-3 text-gray-400 transition-transform ${open ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      {open && <div className="mt-2">{children}</div>}
    </div>
  );
}

// ── Campaign Row ─────────────────────────────────────────────────────────────

function CampaignRow({ campaign }: { campaign: Campaign }) {
  return (
    <div className="text-xs p-2 bg-white dark:bg-gray-800 rounded border border-gray-100 dark:border-gray-700">
      <div className="flex items-center justify-between mb-1">
        <span className="font-medium text-gray-700 dark:text-gray-300">{campaign.searchName}</span>
        {campaign.isCompleted ? (
          <span className="text-[10px] text-green-500">Completed</span>
        ) : campaign.isActive ? (
          <span className="text-[10px] text-blue-500">Active</span>
        ) : (
          <span className="text-[10px] text-gray-400">Inactive</span>
        )}
      </div>
      <div className="flex items-center space-x-3 text-gray-500 dark:text-gray-400">
        <span>Message: {campaign.messageName}</span>
        <span>{campaign.wordCount}w</span>
        {campaign.scheduledDate && (
          <span>{new Date(campaign.scheduledDate).toLocaleDateString()}</span>
        )}
      </div>
    </div>
  );
}
