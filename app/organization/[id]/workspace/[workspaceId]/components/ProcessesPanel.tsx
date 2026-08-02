'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useSocket } from '@/lib/socket/SocketProvider';
import type { WorkerEvent } from '@/lib/redux/hooks/useWorkerEvent';
import PostForm from './addActionForm/sections/PostForm';
import type { PostFormData, MediaFileEntry } from './addActionForm/types';
import { zonedTimeToUtc, utcToZonedParts } from '@/lib/utils';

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
  inactiveCampaigns: Campaign[];
  notifications?: WorkerNotification[];
}

interface WorkerNotification {
  id: number;
  worker_id: string;
  message: string;
  type: string;
  created_at: string;
  updated_at: string;
}

interface ScheduledPost {
  id: string;
  text: string | null;
  postDate: string | null;
  timezone: string | null;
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
  accountProvider: string;
  workspaceId: string;
  logEntries: LogEntry[];
  workerEvent: WorkerEvent | undefined;
}

// ── Friendly task type labels ────────────────────────────────────────────────

const taskTypeLabels: Record<string, string> = {
  LINKEDIN_INVITE_CLASSIC: 'Classic Invites',
  LINKEDIN_INVITE_CLASSIC_LLM: 'Classic LLM Outreach',
  LINKEDIN_INVITE_SALES_NAVIGATOR: 'SN Invites',
  LINKEDIN_SALES_NAVIGATOR_MESSAGE: 'SN Messages',
  LINKEDIN_SALES_NAVIGATOR_MESSAGE_LLM: 'SN LLM Outreach',
  LINKEDIN_CREATE_POST: 'Create Post',
  LINKEDIN_GET_SEARCH_PARAMS: 'LinkedIn Search',
  LINKEDIN_SALES_NAVIGATOR_SEARCH: 'SN Search',
  LIST_CAMPAIGN_POST_SEARCH: 'Document Upload Post Search',
  LIST_CAMPAIGN_CONNECTION_REQUEST: 'Commented Profile Connection Requests',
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

// ── Helper: get services JWT token ───────────────────────────────────────────

async function getServicesToken(params: {
  workspaceId: string;
  accountId: string;
  accountProvider: string;
}): Promise<string> {
  const res = await fetch('/api/auth/socket-token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  if (!res.ok) throw new Error(`Token fetch failed: ${res.status}`);
  const { token } = await res.json();
  return token as string;
}

// ── Component ────────────────────────────────────────────────────────────────

export default function ProcessesPanel({
  mediaAccountId,
  accountProvider,
  workspaceId,
  logEntries,
  workerEvent,
}: ProcessesPanelProps) {
  const socket = useSocket();

  const [schedule, setSchedule] = useState<ScheduleData | null>(null);
  const [scheduleLoading, setScheduleLoading] = useState(false);
  const [activity, setActivity] = useState<AccountActivity | null>(null);
  const [activityLoading, setActivityLoading] = useState(false);

  // Modal state
  const [editingPost, setEditingPost] = useState<ScheduledPost | null>(null);
  const [deletingPost, setDeletingPost] = useState<ScheduledPost | null>(null);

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

  // ── Listen for responses ───────────────────────────────────────────────
  useEffect(() => {
    if (!workerEvent) return;
    if (workerEvent.type === 'schedule_response') {
      setSchedule(workerEvent.data as ScheduleData);
      setScheduleLoading(false);
    } else if (workerEvent.type === 'account_activity_response') {
      setActivity(workerEvent.data as AccountActivity);
      setActivityLoading(false);
    } else if (workerEvent.type === 'post_updated' || workerEvent.type === 'campaign_updated') {
      // Refresh activity data when worker confirms an update
      if (socket?.connected) {
        socket.emit('get_account_activity', { mediaAccountId });
      }
    }
  }, [workerEvent, socket, mediaAccountId]);

  // ── Notify worker of a form update ─────────────────────────────────────
  const notifyWorker = useCallback(async (action: string, form: string, formId?: string) => {
    const servicesUrl = process.env.NEXT_PUBLIC_SERVICES_URL ?? 'https://services.mimosamessenger.com';
    const token = await getServicesToken({ workspaceId, accountId: mediaAccountId, accountProvider });
    await fetch(`${servicesUrl}/api/worker/notify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        'X-API-Key': token,
        'X-Workspace-Id': workspaceId,
      },
      body: JSON.stringify({ mediaAccountId, action, form, formId }),
    });
  }, [workspaceId, mediaAccountId, accountProvider]);

  // ── Post CRUD helpers ──────────────────────────────────────────────────
  const handleDeletePost = useCallback(async (postId: string) => {
    const servicesUrl = process.env.NEXT_PUBLIC_SERVICES_URL ?? 'https://services.mimosamessenger.com';
    const token = await getServicesToken({ workspaceId, accountId: mediaAccountId, accountProvider });
    const res = await fetch(`${servicesUrl}/api/lnPost/delete`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        'X-API-Key': token,
        'X-Workspace-Id': workspaceId,
      },
      body: JSON.stringify({ postId, mediaAccountId }),
    });
    const result = await res.json();
    if (!res.ok || !result.success) throw new Error(result.error ?? 'Delete failed');
    await notifyWorker('delete', 'post', postId);
    fetchData();
  }, [workspaceId, mediaAccountId, accountProvider, notifyWorker, fetchData]);

  const handleUpdatePost = useCallback(async (postId: string, postData: PostFormData) => {
    const servicesUrl = process.env.NEXT_PUBLIC_SERVICES_URL ?? 'https://services.mimosamessenger.com';
    const token = await getServicesToken({ workspaceId, accountId: mediaAccountId, accountProvider });
    const scheduledDateTime = zonedTimeToUtc(`${postData.scheduledDate}T${postData.scheduledTime}`, postData.timezone);
    const res = await fetch(`${servicesUrl}/api/lnPost/update`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        'X-API-Key': token,
        'X-Workspace-Id': workspaceId,
      },
      body: JSON.stringify({
        id: postId,
        mediaAccountId,
        provider: accountProvider.toUpperCase(),
        text: postData.content.trim(),
        postDate: scheduledDateTime.toISOString(),
        timezone: postData.timezone,
        externalLink: postData.externalLink.trim() || null,
      }),
    });
    const result = await res.json();
    if (!res.ok || !result.success) throw new Error(result.error ?? 'Update failed');
    await notifyWorker('update', 'post', postId);
    fetchData();
  }, [workspaceId, mediaAccountId, accountProvider, notifyWorker, fetchData]);

  // ── Campaign toggle helper ─────────────────────────────────────────────
  const handleToggleCampaign = useCallback(async (campaignId: string, activate: boolean) => {
    const servicesUrl = process.env.NEXT_PUBLIC_SERVICES_URL ?? 'https://services.mimosamessenger.com';
    const token = await getServicesToken({ workspaceId, accountId: mediaAccountId, accountProvider });
    await fetch(`${servicesUrl}/api/worker/notify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        'X-API-Key': token,
        'X-Workspace-Id': workspaceId,
      },
      body: JSON.stringify({
        mediaAccountId,
        action: activate ? 'activate' : 'deactivate',
        form: 'campaign',
        formId: campaignId,
      }),
    });
    fetchData();
  }, [workspaceId, mediaAccountId, accountProvider, fetchData]);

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
        <WorkerScheduleSection
          schedule={schedule}
          loading={scheduleLoading}
          onRefresh={fetchData}
          onRemoveTask={(trancheIndex, taskType) => {
            if (!socket?.connected || !mediaAccountId) return;
            socket.emit('remove_scheduled_task', {
              mediaAccountId,
              trancheIndex,
              taskType,
            });
            // Refresh schedule after a short delay to reflect the change
            setTimeout(fetchData, 1000);
          }}
        />
        <AccountActivitySection
          activity={activity}
          loading={activityLoading}
          onEditPost={setEditingPost}
          onDeletePost={setDeletingPost}
          onToggleCampaign={handleToggleCampaign}
        />
      </div>

      {/* ── Edit Post Modal ───────────────────────────────────────────── */}
      {editingPost && (
        <EditPostModal
          post={editingPost}
          onClose={() => setEditingPost(null)}
          onSave={async (data) => {
            await handleUpdatePost(editingPost.id, data);
            setEditingPost(null);
          }}
        />
      )}

      {/* ── Delete Post Confirmation Modal ─────────────────────────────── */}
      {deletingPost && (
        <DeletePostModal
          post={deletingPost}
          onClose={() => setDeletingPost(null)}
          onConfirm={async () => {
            await handleDeletePost(deletingPost.id);
            setDeletingPost(null);
          }}
        />
      )}
    </div>
  );
}

// ── Worker Schedule Section ──────────────────────────────────────────────────

function WorkerScheduleSection({
  schedule,
  loading,
  onRefresh,
  onRemoveTask,
}: {
  schedule: ScheduleData | null;
  loading: boolean;
  onRefresh: () => void;
  onRemoveTask?: (trancheIndex: number, taskType: string) => void;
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
            <div className="flex items-center space-x-4 text-[10px] text-gray-500 dark:text-gray-400">
              <span>{schedule.tranchesRemaining} tranche{schedule.tranchesRemaining !== 1 ? 's' : ''} remaining</span>
              {schedule.impromptuTasks > 0 && (
                <span className="text-purple-500">{schedule.impromptuTasks} queued task{schedule.impromptuTasks !== 1 ? 's' : ''}</span>
              )}
            </div>
            <div className="space-y-1.5">
              {schedule.schedule.map((tranche, i) => (
                <div key={i} className="flex items-start gap-2 text-xs">
                  <span className="text-gray-400 dark:text-gray-500 font-mono shrink-0 mt-px w-6 text-right">#{i + 1}</span>
                  <div className="flex flex-wrap gap-1">
                    {tranche.length === 0 ? (
                      <span className="text-gray-400 italic">sleep</span>
                    ) : (
                      tranche.map((task, j) => (
                        <span key={j} className="inline-flex items-center px-1.5 py-0.5 rounded bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 group/task">
                          {friendlyTaskType(task.type)}
                          {task.calls > 1 && <span className="ml-1 text-blue-500 dark:text-blue-400">&times;{task.calls}</span>}
                          {onRemoveTask && (
                            <button
                              onClick={() => onRemoveTask(i, task.type)}
                              className="ml-1 p-0.5 text-blue-400 hover:text-red-500 opacity-0 group-hover/task:opacity-100 transition-opacity"
                              title={`Remove ${friendlyTaskType(task.type)} from tranche #${i + 1}`}
                            >
                              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                              </svg>
                            </button>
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
  onEditPost,
  onDeletePost,
  onToggleCampaign,
}: {
  activity: AccountActivity | null;
  loading: boolean;
  onEditPost: (post: ScheduledPost) => void;
  onDeletePost: (post: ScheduledPost) => void;
  onToggleCampaign: (campaignId: string, activate: boolean) => void;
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
      <CollapsibleSection title="Scheduled Posts" count={activity.scheduledPosts.length} badge="bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300">
        {activity.scheduledPosts.length === 0 ? (
          <p className="text-xs text-gray-400 italic py-2">No scheduled posts.</p>
        ) : (
          <div className="space-y-1.5">
            {activity.scheduledPosts.map((post) => (
              <div key={post.id} className="text-xs p-2 bg-white dark:bg-gray-800 rounded border border-gray-100 dark:border-gray-700">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-gray-500 dark:text-gray-400">
                    {post.postDate ? new Date(post.postDate).toLocaleDateString([], { timeZone: post.timezone || undefined }) : 'No date'}
                    {post.postDate && (
                      <span className="ml-1 text-gray-400">
                        {new Date(post.postDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', timeZone: post.timezone || undefined })}
                        {post.timezone && <span className="ml-1 text-gray-400 text-[10px]">({post.timezone.split('/').pop()?.replace('_', ' ')})</span>}
                      </span>
                    )}
                  </span>
                  <div className="flex items-center space-x-1">
                    <span className="text-blue-500 text-[10px] mr-1">{post.provider}</span>
                    <button onClick={() => onEditPost(post)} className="p-1 text-gray-400 hover:text-blue-500 rounded transition-colors" title="Edit post">
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                      </svg>
                    </button>
                    <button onClick={() => onDeletePost(post)} className="p-1 text-gray-400 hover:text-red-500 rounded transition-colors" title="Delete post">
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                </div>
                <p className="text-gray-700 dark:text-gray-300 line-clamp-2">{post.text || '(No text)'}</p>
              </div>
            ))}
          </div>
        )}
      </CollapsibleSection>

      {/* Active Campaigns */}
      <CollapsibleSection title="Active Campaigns" count={activity.activeCampaigns.length} badge="bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300">
        {activity.activeCampaigns.length === 0 ? (
          <p className="text-xs text-gray-400 italic py-2">No active campaigns.</p>
        ) : (
          <div className="space-y-1.5">
            {activity.activeCampaigns.map((c) => (
              <CampaignRow key={c.id} campaign={c} onToggle={() => onToggleCampaign(c.id, false)} toggleLabel="Deactivate" />
            ))}
          </div>
        )}
      </CollapsibleSection>

      {/* Inactive Campaigns */}
      <CollapsibleSection
        title="Inactive Campaigns"
        count={activity.inactiveCampaigns?.length ?? 0}
        badge="bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300"
        defaultOpen={false}
      >
        {!activity.inactiveCampaigns || activity.inactiveCampaigns.length === 0 ? (
          <p className="text-xs text-gray-400 italic py-2">No inactive campaigns.</p>
        ) : (
          <div className="space-y-1.5">
            {activity.inactiveCampaigns.map((c) => (
              <CampaignRow key={c.id} campaign={c} onToggle={() => onToggleCampaign(c.id, true)} toggleLabel="Activate" />
            ))}
          </div>
        )}
      </CollapsibleSection>

      {/* Completed Campaigns */}
      <CollapsibleSection title="Completed Campaigns" count={activity.completedCampaigns.length} badge="bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400" defaultOpen={false}>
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
      <CollapsibleSection title="Completed Posts" count={activity.completedPosts.length} badge="bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400" defaultOpen={false}>
        {activity.completedPosts.length === 0 ? (
          <p className="text-xs text-gray-400 italic py-2">No completed posts.</p>
        ) : (
          <div className="space-y-1.5">
            {activity.completedPosts.map((post) => (
              <div key={post.id} className="text-xs p-2 bg-white dark:bg-gray-800 rounded border border-gray-100 dark:border-gray-700">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-gray-500 dark:text-gray-400">Posted: {new Date(post.posted).toLocaleDateString([], { timeZone: post.timezone || undefined })}
                    <span className="ml-1 text-gray-400">{new Date(post.posted).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', timeZone: post.timezone || undefined })}</span>
                  </span>
                  <span className="text-green-500 text-[10px]">&#10003; Posted</span>
                </div>
                <p className="text-gray-700 dark:text-gray-300 line-clamp-2">{post.text || '(No text)'}</p>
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
      <button onClick={() => setOpen((v) => !v)} className="flex items-center justify-between w-full text-left group">
        <div className="flex items-center space-x-2">
          <h5 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">{title}</h5>
          <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${badge}`}>{count}</span>
        </div>
        <svg className={`w-3 h-3 text-gray-400 transition-transform ${open ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      {open && <div className="mt-2">{children}</div>}
    </div>
  );
}

// ── Campaign Row ─────────────────────────────────────────────────────────────

function CampaignRow({ campaign, onToggle, toggleLabel }: { campaign: Campaign; onToggle?: () => void; toggleLabel?: string }) {
  return (
    <div className="text-xs p-2 bg-white dark:bg-gray-800 rounded border border-gray-100 dark:border-gray-700">
      <div className="flex items-center justify-between mb-1">
        <span className="font-medium text-gray-700 dark:text-gray-300">{campaign.searchName}</span>
        <div className="flex items-center space-x-2">
          {campaign.isCompleted ? (
            <span className="text-[10px] text-green-500">Completed</span>
          ) : campaign.isActive ? (
            <span className="text-[10px] text-blue-500">Active</span>
          ) : (
            <span className="text-[10px] text-gray-400">Inactive</span>
          )}
          {onToggle && (
            <button
              onClick={onToggle}
              className={`px-1.5 py-0.5 text-[10px] rounded font-medium transition-colors ${
                toggleLabel === 'Activate'
                  ? 'bg-green-50 text-green-600 hover:bg-green-100 dark:bg-green-900/20 dark:text-green-400 dark:hover:bg-green-900/40'
                  : 'bg-red-50 text-red-600 hover:bg-red-100 dark:bg-red-900/20 dark:text-red-400 dark:hover:bg-red-900/40'
              }`}
            >
              {toggleLabel}
            </button>
          )}
        </div>
      </div>
      <div className="flex items-center space-x-3 text-gray-500 dark:text-gray-400">
        <span>Message: {campaign.messageName}</span>
        <span>{campaign.wordCount}w</span>
        {campaign.scheduledDate && <span>{new Date(campaign.scheduledDate).toLocaleDateString()}</span>}
      </div>
    </div>
  );
}

// ── Edit Post Modal ──────────────────────────────────────────────────────────

function EditPostModal({
  post,
  onClose,
  onSave,
}: {
  post: ScheduledPost;
  onClose: () => void;
  onSave: (data: PostFormData) => Promise<void>;
}) {
  const tz = post.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone;
  const postDate = post.postDate ? new Date(post.postDate) : null;
  const zonedParts = postDate ? utcToZonedParts(postDate, tz) : null;
  const [formData, setFormData] = useState<PostFormData>({
    title: '',
    content: post.text || '',
    scheduledDate: zonedParts?.date ?? '',
    scheduledTime: zonedParts?.time ?? '',
    timezone: tz,
    externalLink: post.externalLink || '',
  });
  const [mediaFiles] = useState<MediaFileEntry[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFormChange = (patch: Partial<PostFormData>) =>
    setFormData((prev) => ({ ...prev, ...patch }));

  const handleSave = async () => {
    if (!formData.content.trim() || !formData.scheduledDate || !formData.scheduledTime) return;
    setSaving(true);
    setError(null);
    try {
      await onSave(formData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update post');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Edit Post</h2>
            <button type="button" onClick={onClose} className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <PostForm formData={formData} mediaFiles={mediaFiles} onFormChange={handleFormChange} onMediaChange={() => {}} />

          {error && <p className="text-sm text-red-500 mb-4">{error}</p>}

          <div className="flex items-center justify-end space-x-3 pt-4 border-t border-gray-200 dark:border-gray-700">
            <button type="button" onClick={onClose} className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors">
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving || !formData.content.trim() || !formData.scheduledDate || !formData.scheduledTime}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {saving ? 'Updating\u2026' : 'Update Post'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Delete Post Confirmation Modal ───────────────────────────────────────────

function DeletePostModal({
  post,
  onClose,
  onConfirm,
}: {
  post: ScheduledPost;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}) {
  const confirmText = (post.text || '').slice(0, 30).trim() || post.id.slice(0, 8);
  const [typed, setTyped] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canConfirm = typed === confirmText;

  const handleDelete = async () => {
    if (!canConfirm) return;
    setDeleting(true);
    setError(null);
    try {
      await onConfirm();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete post');
      setDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full mx-4">
        <div className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-red-600 dark:text-red-400">Delete Post</h2>
            <button type="button" onClick={onClose} className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
            This action cannot be undone. Type the following to confirm:
          </p>
          <p className="text-sm font-mono bg-gray-100 dark:bg-gray-700 px-3 py-2 rounded mb-4 text-gray-800 dark:text-gray-200 break-all">
            {confirmText}
          </p>

          <input
            type="text"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            placeholder="Type to confirm\u2026"
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-colors mb-4"
          />

          {error && <p className="text-sm text-red-500 mb-4">{error}</p>}

          <div className="flex items-center justify-end space-x-3">
            <button type="button" onClick={onClose} className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors">
              Cancel
            </button>
            <button
              type="button"
              onClick={handleDelete}
              disabled={!canConfirm || deleting}
              className="px-4 py-2 text-sm font-medium text-white bg-red-600 border border-transparent rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {deleting ? 'Deleting\u2026' : 'Delete Post'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
