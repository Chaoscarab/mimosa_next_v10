
export interface Account {
  userId: string;
  type: string;
  provider: string;
  providerAccountId: string;
  refresh_token?: string | null;
  access_token?: string | null;
  expires_at?: number | null;
  token_type?: string | null;
  scope?: string | null;
  id_token?: string | null;
  session_state?: string | null;
  createdAt: Date;
  updatedAt: Date;
  user: User;
}


export interface Workspace {
  id: string;
  organizationId: string;
  organization: Organization;
  name: string;
  users: User[];
  mediaAccounts: MediaAccount[];
}

export interface Organization {
  id: string;
  name: string;
  members: OrganizationMember[];
  workspaces: Workspace[];
  seatCount: number;
  billingStatus: string;
  stripeCustomerId?: string | null;
  stripeSubscriptionId?: string | null;
  gracePeriodEnd?: Date | null;
  currentPeriodEnd?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface OrganizationMember {
  id: string;
  organizationId: string;
  userId: string;
  role: string; // "owner" | "admin" | "member"
  user: User;
  organization: Organization;
  createdAt: Date;
  updatedAt: Date;
}

export interface MediaAccount {
  id: string;
  workspaceId: string;
  workspace: Workspace;
  provider: string;
  providerId: string;
  status: string;
}

export interface ListAccount {
  id: string;
  listCampaignId: string;
  linkedinUrl: string;
  sent: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface ListCampaign {
  id: string;
  workerId: string;
  name: string;
  scheduledDate: Date;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
  listAccounts: ListAccount[];
}

export interface ListCampaignOutreach {
  id: string;
  listCampaignId: string;
  profileId: string;
  sent: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface User {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  emailVerified?: Date | null;
  hashed_password?: string | null;
  image?: string | null;
  accounts: Account[];
  sessions: Session[];
  is_admin: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface Session {
  sessionToken: string;
  userId: string;
  expires: Date;
  user: User;
  createdAt: Date;
  updatedAt: Date;
}

export interface TestAction {
  id: number;
  mediaAccountId: string;
  createdAt: Date;
  updatedAt: Date;
  mediaAccount: MediaAccount;
}
