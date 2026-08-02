'use client';

import { useState } from 'react';
import { useSocket } from '@/lib/socket/SocketProvider';
import { zonedTimeToUtc } from '@/lib/utils';

import ActionTypeSelector from './sections/ActionTypeSelector';
import PostForm from './sections/PostForm';
import TestActionForm from './sections/TestActionForm';
import InviteTestForm from './sections/InviteTestForm';
import SnConnectionRequestForm from './sections/SnConnectionRequestForm';
import ClassicConnectionRequestForm from './sections/ClassicConnectionRequestForm';
import LLMConnectionPreviewForm from './sections/LLMConnectionPreviewForm';
import PostEngagementForm from './sections/PostEngagementForm';
import TestCommentGenerationForm from './sections/TestCommentGenerationForm';
import ListCampaignForm from './sections/ListCampaignForm';

import type {
  AddActionFormProps,
  ActionType,
  PostFormData,
  MediaFileEntry,
  ListCampaignFormData,
} from './types';

const EMPTY_POST: PostFormData = {
  title: '',
  content: '',
  scheduledDate: '',
  scheduledTime: '',
  timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  externalLink: '',
};

const EMPTY_LIST_CAMPAIGN: ListCampaignFormData = {
  campaignName: '',
  scheduledDate: new Date().toISOString().slice(0, 10),
  active: true,
  docxFile: null,
};

// ── Helper ───────────────────────────────────────────────────────────────────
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
export default function AddActionForm({
  isOpen,
  onClose,
  onSubmit,
  accountId,
  accountProvider,
  workspaceId,
}: AddActionFormProps) {
  // Shared socket from SocketProvider — no per-form socket creation
  const socket = useSocket();

  const [actionType, setActionType] = useState<ActionType>('post');
  const [postData, setPostData] = useState<PostFormData>(EMPTY_POST);
  const [listCampaignData, setListCampaignData] = useState<ListCampaignFormData>(EMPTY_LIST_CAMPAIGN);
  const [mediaFiles, setMediaFiles] = useState<MediaFileEntry[]>([]);
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handlePostDataChange = (patch: Partial<PostFormData>) =>
    setPostData((prev) => ({ ...prev, ...patch }));

  const handleListCampaignDataChange = (patch: Partial<ListCampaignFormData>) =>
    setListCampaignData((prev) => ({ ...prev, ...patch }));

  const resetForm = () => {
    setActionType('post');
    setPostData(EMPTY_POST);
    if (listCampaignData.docxFile) {
      setListCampaignData(EMPTY_LIST_CAMPAIGN);
    } else {
      setListCampaignData(EMPTY_LIST_CAMPAIGN);
    }
    // Revoke any remaining object URLs before clearing
    mediaFiles.forEach((mf) => URL.revokeObjectURL(mf.preview));
    setMediaFiles([]);
    setSubmitting(false);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  // ── Submit ──────────────────────────────────────────────────────────────
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      if (actionType === 'post' && accountProvider === 'LINKEDIN') {
        // ── LinkedIn post → REST API on services server ─────────────────────
        const jwtToken = await getServicesToken({ workspaceId, accountId, accountProvider });

        const scheduledDateTime = zonedTimeToUtc(
          `${postData.scheduledDate}T${postData.scheduledTime}`,
          postData.timezone,
        );

        const apiFormData = new FormData();
        apiFormData.append(
          'data',
          JSON.stringify({
            mediaAccountId: accountId,
            provider: accountProvider.toUpperCase(),
            text: postData.content.trim(),
            postDate: scheduledDateTime.toISOString(),
            timezone: postData.timezone,
            externalLink: postData.externalLink.trim() || null,
            asOrganization: null,
          }),
        );
        mediaFiles.forEach((mf) => apiFormData.append('file', mf.file, mf.file.name));

        const servicesUrl =
          process.env.NEXT_PUBLIC_SERVICES_URL ?? 'https://services.mimosamessenger.com';

        const response = await fetch(`${servicesUrl}/api/lnPost/create`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${jwtToken}`,
            'X-API-Key': jwtToken,
            'X-Workspace-Id': workspaceId,
          },
          body: apiFormData,
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.error ?? `Server returned ${response.status}`);
        }

        onSubmit({
          type: 'success',
          message: `LinkedIn post scheduled! Post ID: ${result.postId}`,
          data: result,
        });
      } else if (actionType === 'listcampaign' || actionType === 'listcampaigncreate') {
        if (!listCampaignData.docxFile) {
          throw new Error('Please select a Word document to import.');
        }

        const formData = new FormData();
        formData.append('workerId', accountId);
        formData.append('campaignName', listCampaignData.campaignName.trim());
        formData.append('scheduledDate', listCampaignData.scheduledDate);
        formData.append('active', String(listCampaignData.active));
        formData.append('file', listCampaignData.docxFile, listCampaignData.docxFile.name);

        const response = await fetch('/api/list-campaigns/import', {
          method: 'POST',
          body: formData,
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.error ?? `Server returned ${response.status}`);
        }

        // A campaign that is already due must reach the running worker now, not at the next daily restart.
        const now = new Date();
        const localToday = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
        if (!listCampaignData.scheduledDate || listCampaignData.scheduledDate <= localToday) {
          try {
            const token = await getServicesToken({ workspaceId, accountId, accountProvider });
            const servicesUrl =
              process.env.NEXT_PUBLIC_SERVICES_URL ?? 'https://services.mimosamessenger.com';
            await fetch(`${servicesUrl}/api/worker/notify`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
                'X-API-Key': token,
                'X-Workspace-Id': workspaceId,
              },
              body: JSON.stringify({
                mediaAccountId: accountId,
                action: 'create',
                form: 'campaign',
                campaignType: 'list_campaign',
                formId: result.campaign?.id,
              }),
            });
          } catch (notifyError) {
            console.error('List campaign imported but worker notification failed', notifyError);
          }
        }

        onSubmit({
          type: 'success',
          message: `List campaign imported with ${result.importedCount} LinkedIn profile(s).`,
          data: result,
        });
      } else if (actionType === 'testaction') {
        // ── Test action → internal Next.js API route ─────────────────────────
        const response = await fetch('/api/test-actions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mediaAccountId: accountId }),
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.error ?? 'Failed to create test action');
        }

        onSubmit({
          type: 'success',
          message: `Test action created! ID: ${result.data?.id}`,
          data: result,
        });
      } else if (actionType === 'connection') {
        // ── Connection request → action:submit socket envelope ────────────────
        if (!socket?.connected) {
          throw new Error('Socket not connected — please wait and retry.');
        }
        const uuid = `conn_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        socket.emit('action:submit', {
          mediaAccountId: accountId,
          type: 'connection_request',
          data: { uuid, workspaceId },
        });
        onSubmit({
          type: 'success',
          message: 'Connection request submitted.',
          data: { uuid },
        });
      } else {
        // Fallback for unhandled combos
        onSubmit({
          type: 'error',
          message: `Action type "${actionType}" is not yet supported for ${accountProvider}.`,
          data: null,
        });
      }
    } catch (err) {
      onSubmit({
        type: 'error',
        message: err instanceof Error ? err.message : 'An unexpected error occurred.',
        data: null,
      });
    } finally {
      resetForm();
      onClose();
    }
  };

  const postSubmitDisabled =
    actionType === 'post'
      ? !postData.content.trim() || !postData.scheduledDate || !postData.scheduledTime
      : false;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                Schedule New Action
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                {accountProvider} • {accountId}
              </p>
            </div>
            <button
              type="button"
              onClick={handleClose}
              className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Action type picker */}
          <ActionTypeSelector value={actionType} onChange={setActionType} />

          <form onSubmit={handleSubmit}>
            {/* Section: Post */}
            {actionType === 'post' && (
              <PostForm
                formData={postData}
                mediaFiles={mediaFiles}
                onFormChange={handlePostDataChange}
                onMediaChange={setMediaFiles}
              />
            )}

            {/* Section: List campaign import */}
            {(actionType === 'listcampaign' || actionType === 'listcampaigncreate') && (
              <ListCampaignForm
                formData={listCampaignData}
                onFormChange={handleListCampaignDataChange}
              />
            )}

            {/* Section: Test action */}
            {actionType === 'testaction' && (
              <TestActionForm accountId={accountId} />
            )}

            {/* Section: Invite test (socket-driven, no submit button — uses its own send) */}
            {actionType === 'invitetest' && (
              <InviteTestForm
                socket={socket}
                mediaAccountId={accountId}
                workspaceId={workspaceId}
              />
            )}

            {/* Section: SN Connection Request */}
            {actionType === 'snconnection' && (
              <SnConnectionRequestForm
                mediaAccountId={accountId}
                workspaceId={workspaceId}
                llmMode={false}
                onScheduled={() => {
                  onSubmit({ type: 'success', message: 'SN connection request campaign scheduled!', data: null });
                  resetForm();
                  onClose();
                }}
              />
            )}

            {/* Section: SN LLM Outreach */}
            {actionType === 'snllmconnection' && (
              <SnConnectionRequestForm
                mediaAccountId={accountId}
                workspaceId={workspaceId}
                llmMode={true}
                onScheduled={() => {
                  onSubmit({ type: 'success', message: 'SN LLM outreach campaign scheduled!', data: null });
                  resetForm();
                  onClose();
                }}
              />
            )}

            {/* Section: Classic LLM Outreach */}
            {actionType === 'classicllmconnection' && (
              <ClassicConnectionRequestForm
                mediaAccountId={accountId}
                workspaceId={workspaceId}
                llmMode={true}
                onScheduled={() => {
                  onSubmit({ type: 'success', message: 'Classic LLM outreach campaign scheduled!', data: null });
                  resetForm();
                  onClose();
                }}
              />
            )}

            {actionType === 'previewllmconnection' && (
              <LLMConnectionPreviewForm
                mediaAccountId={accountId}
                workspaceId={workspaceId}
              />
            )}

            {/* Section: Post Engagement */}
            {actionType === 'postengagement' && (
              <PostEngagementForm
                mediaAccountId={accountId}
                workspaceId={workspaceId}
                onScheduled={() => {
                  onSubmit({ type: 'success', message: 'Post engagement search saved!', data: null });
                  resetForm();
                  onClose();
                }}
              />
            )}

            {/* Section: Test Comment Generation */}
            {actionType === 'testcomment' && (
              <TestCommentGenerationForm
                mediaAccountId={accountId}
                workspaceId={workspaceId}
              />
            )}

            {/* Section: Basic Connection (placeholder — socket emit handled on submit) */}
            {actionType === 'connection' && (
              <div className="mb-6 p-4 bg-gray-50 dark:bg-gray-700/40 border border-gray-200 dark:border-gray-600 rounded-lg text-sm text-gray-600 dark:text-gray-400">
                Clicking &quot;Schedule Action&quot; will emit a connection request via the shared
                socket using the <code className="font-mono text-xs bg-gray-200 dark:bg-gray-600 px-1 rounded">action:submit</code> envelope.
              </div>
            )}

            {/* Footer buttons */}
            <div className="flex items-center justify-end space-x-3 pt-4 border-t border-gray-200 dark:border-gray-700">
              <button
                type="button"
                onClick={handleClose}
                className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
              >
                Cancel
              </button>

              {/* InviteTest, SnConnection, PostEngagement, and TestComment manage their own submit — hide the shared button */}
              {actionType !== 'invitetest' && actionType !== 'snconnection' && actionType !== 'snllmconnection' && actionType !== 'classicllmconnection' && actionType !== 'previewllmconnection' && actionType !== 'postengagement' && actionType !== 'testcomment' && (
                <button
                  type="submit"
                  disabled={submitting || postSubmitDisabled || ((actionType === 'listcampaign' || actionType === 'listcampaigncreate') && !listCampaignData.docxFile)}
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {submitting
                    ? 'Submitting…'
                    : actionType === 'testaction'
                    ? 'Create Test Action'
                    : actionType === 'listcampaigncreate'
                    ? 'Create Task'
                    : 'Schedule Action'}
                </button>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
