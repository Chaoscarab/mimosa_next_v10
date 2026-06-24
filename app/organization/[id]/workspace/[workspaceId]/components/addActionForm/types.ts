// ── Shared types for AddActionForm and all sub-sections ─────────────────────

export type ActionType =
  | 'post'
  | 'listcampaigncreate'
  | 'snconnection'
  | 'snllmconnection'
  | 'classicllmconnection'
  | 'previewllmconnection'
  | 'connection'
  | 'testaction'
  | 'invitetest'
  | 'voicecontext'
  | 'postengagement'
  | 'listcampaign'
  | 'testcomment';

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
  timezone: string;
  externalLink: string;
}

export interface MediaFileEntry {
  file: File;
  preview: string;
  type: 'image' | 'video';
}

// ── List campaign form ──────────────────────────────────────────────────────
export interface ListCampaignFormData {
  campaignName: string;
  scheduledDate: string;
  active: boolean;
  docxFile: File | null;
}

// ── Invite test ──────────────────────────────────────────────────────────────
export interface InviteTestResponse {
  uuid: string;
  status: 'pending' | 'success' | 'error' | string;
  results: unknown;
}

// ── Voice context ────────────────────────────────────────────────────────────
export interface VoiceContextFormData {
  textSample1: string;
  textSample2: string;
  textSample3: string;
  styleSummary: string;
  backgroundSummary: string;
  role: string;
  targetAudience: string;
  goals: string;
  achievements: string;
  articleSample: string;
  conversationSample: string;
}

export interface VoiceContextSummaryResponse {
  uuid: string;
  status: 'pending' | 'success' | 'error' | string;
  summary?: string;
  backgroundSummary?: string;
  message?: string;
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
