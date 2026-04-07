import {
  createMockPrisma,
  mockSession,
  mockOrganization,
  parseResponse,
} from './helpers';

// --- Module mocks ---
const mockPrisma = createMockPrisma();
const mockAuth = jest.fn();

jest.mock('@/prisma', () => ({ prisma: mockPrisma }));
jest.mock('@/lib/auth-server', () => ({ auth: () => mockAuth() }));

import { GET } from '@/app/api/organization/status/route';

describe('GET /api/organization/status', () => {
  beforeEach(() => jest.clearAllMocks());

  it('returns 401 when not authenticated', async () => {
    mockAuth.mockResolvedValue(null);
    const { status, body } = await parseResponse(await GET());
    expect(status).toBe(401);
    expect(body.error).toBe('Unauthorized');
  });

  it('returns hasAccess false when user has no membership', async () => {
    mockAuth.mockResolvedValue(mockSession());
    mockPrisma.organizationMember.findFirst.mockResolvedValue(null);

    const { status, body } = await parseResponse(await GET());
    expect(status).toBe(200);
    expect(body.hasAccess).toBe(false);
    expect(body.billingStatus).toBe('none');
  });

  it('returns hasAccess true for active billing', async () => {
    mockAuth.mockResolvedValue(mockSession());
    const org = mockOrganization({ billingStatus: 'active', seatCount: 5 });
    mockPrisma.organizationMember.findFirst.mockResolvedValue({
      role: 'owner',
      organization: org,
    });
    mockPrisma.mediaAccount.count.mockResolvedValue(3);

    const { body } = await parseResponse(await GET());
    expect(body.hasAccess).toBe(true);
    expect(body.billingStatus).toBe('active');
    expect(body.seatCount).toBe(5);
    expect(body.totalMediaAccounts).toBe(3);
    expect(body.seatLimitBypass).toBe(false);
  });

  it('returns hasAccess true for grace_period billing', async () => {
    mockAuth.mockResolvedValue(mockSession());
    const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days from now
    const org = mockOrganization({ billingStatus: 'grace_period', gracePeriodEnd: futureDate });
    mockPrisma.organizationMember.findFirst.mockResolvedValue({
      role: 'owner',
      organization: org,
    });
    mockPrisma.mediaAccount.count.mockResolvedValue(0);

    const { body } = await parseResponse(await GET());
    expect(body.hasAccess).toBe(true);
    expect(body.billingStatus).toBe('grace_period');
  });

  it('auto-expires grace period and returns canceled', async () => {
    mockAuth.mockResolvedValue(mockSession());
    const pastDate = new Date(Date.now() - 24 * 60 * 60 * 1000); // 1 day ago
    const org = mockOrganization({ billingStatus: 'grace_period', gracePeriodEnd: pastDate });
    mockPrisma.organizationMember.findFirst.mockResolvedValue({
      role: 'owner',
      organization: org,
    });
    mockPrisma.organization.update.mockResolvedValue({});

    const { body } = await parseResponse(await GET());
    expect(body.hasAccess).toBe(false);
    expect(body.billingStatus).toBe('canceled');

    expect(mockPrisma.organization.update).toHaveBeenCalledWith({
      where: { id: 'org-1' },
      data: { billingStatus: 'canceled', gracePeriodEnd: null },
    });
  });

  it('returns hasAccess true for past_due billing', async () => {
    mockAuth.mockResolvedValue(mockSession());
    const org = mockOrganization({ billingStatus: 'past_due' });
    mockPrisma.organizationMember.findFirst.mockResolvedValue({
      role: 'member',
      organization: org,
    });
    mockPrisma.mediaAccount.count.mockResolvedValue(0);

    const { body } = await parseResponse(await GET());
    expect(body.hasAccess).toBe(true);
    expect(body.role).toBe('member');
  });

  it('returns hasAccess false for canceled billing', async () => {
    mockAuth.mockResolvedValue(mockSession());
    const org = mockOrganization({ billingStatus: 'canceled' });
    mockPrisma.organizationMember.findFirst.mockResolvedValue({
      role: 'owner',
      organization: org,
    });
    mockPrisma.mediaAccount.count.mockResolvedValue(0);

    const { body } = await parseResponse(await GET());
    expect(body.hasAccess).toBe(false);
  });

  it('reports seatLimitBypass for custom-plan orgs', async () => {
    mockAuth.mockResolvedValue(mockSession());
    const org = mockOrganization({ seatLimitBypass: true });
    mockPrisma.organizationMember.findFirst.mockResolvedValue({
      role: 'owner',
      organization: org,
    });
    mockPrisma.mediaAccount.count.mockResolvedValue(50);

    const { body } = await parseResponse(await GET());
    expect(body.seatLimitBypass).toBe(true);
    expect(body.totalMediaAccounts).toBe(50);
  });
});
