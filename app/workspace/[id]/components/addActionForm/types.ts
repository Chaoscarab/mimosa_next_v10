// ── Shared types for AddActionForm and all sub-sections ─────────────────────

export type ActionType = 'post' | 'snconnection' | 'connection' | 'testaction' | 'invitetest';

// ── Socket payload shape (v10 contract) ─────────────────────────────────────
// All action-related socket emits use this envelope.
export interface ActionSocketPayload {
  mediaAccountId: string;
  type: string;
  data: Record<string, unknown>;
}

// ── Post form ────────────────────────────────────────────────────────────────
export interface PostFormData {
  title: string;
  content: string;
  scheduledDate: string;
  scheduledTime: string;
}

export interface MediaFileEntry {
  file: File;
  preview: string;
  type: 'image' | 'video';
}

// ── Invite test ──────────────────────────────────────────────────────────────
export interface InviteTestResponse {
  uuid: string;
  status: 'pending' | 'success' | 'error' | string;
  results: unknown;
}

// ── onSubmit callback result ─────────────────────────────────────────────────
export interface ActionSubmitResult {
  type: 'success' | 'error';
  message: string;
  data: unknown;
}

// ── Props shared between the outer form and the page ────────────────────────
export interface AddActionFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (result: ActionSubmitResult) => void;
  accountId: string;
  accountProvider: string;
  workspaceId: string;
}
