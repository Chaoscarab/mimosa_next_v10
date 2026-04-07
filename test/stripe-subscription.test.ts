import {
  createMockPrisma,
  createMockStripe,
  mockSession,
  mockMembership,
  mockOrganization,
  mockStripeSubscription,
  parseResponse,
} from './helpers';

// --- Module mocks ---
const mockPrisma = createMockPrisma();
const mockStripe = createMockStripe();
const mockAuth = jest.fn();

jest.mock('@/prisma', () => ({ prisma: mockPrisma }));
jest.mock('@/lib/stripe', () => ({
  getStripe: () => mockStripe,
  SEAT_PRICE_ID: 'price_seat_test',
}));
jest.mock('@/lib/auth-server', () => ({ auth: () => mockAuth() }));

import { POST, DELETE } from '@/app/api/organization/subscription/route';

function buildPostRequest(body: Record<string, unknown>) {
  return new Request('http://localhost/api/organization/subscription', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

function buildDeleteRequest() {
  return new Request('http://localhost/api/organization/subscription', {
    method: 'DELETE',
  });
}

describe('POST /api/organization/subscription (update seats)', () => {
  beforeEach(() => jest.clearAllMocks());

  it('returns 401 when not authenticated', async () => {
    mockAuth.mockResolvedValue(null);
    const { status } = await parseResponse(await POST(buildPostRequest({ seats: 5 })));
    expect(status).toBe(401);
  });

  it('returns 400 for invalid seat count', async () => {
    mockAuth.mockResolvedValue(mockSession());

    for (const seats of [0, -1, 501, 'abc']) {
      const { status, body } = await parseResponse(await POST(buildPostRequest({ seats })));
      expect(status).toBe(400);
      expect(body.error).toContain('Seat count');
    }
  });

  it('returns 400 when org has no subscription', async () => {
    mockAuth.mockResolvedValue(mockSession());
    mockPrisma.organizationMember.findFirst.mockResolvedValue(
      mockMembership({ organization: mockOrganization({ stripeSubscriptionId: null }) })
    );

    const { status, body } = await parseResponse(await POST(buildPostRequest({ seats: 5 })));
    expect(status).toBe(400);
    expect(body.error).toBe('No active subscription');
  });

  it('updates subscription with proration_behavior always_invoice', async () => {
    mockAuth.mockResolvedValue(mockSession());
    const org = mockOrganization();
    mockPrisma.organizationMember.findFirst.mockResolvedValue(mockMembership({ organization: org }));
    mockStripe.subscriptions.retrieve.mockResolvedValue(
      mockStripeSubscription()
    );
    mockStripe.subscriptions.update.mockResolvedValue({});
    mockPrisma.organization.update.mockResolvedValue({ ...org, seatCount: 8 });

    const { status, body } = await parseResponse(await POST(buildPostRequest({ seats: 8 })));
    expect(status).toBe(200);
    expect(body.organization.seatCount).toBe(8);

    expect(mockStripe.subscriptions.update).toHaveBeenCalledWith(
      'sub_test123',
      expect.objectContaining({
        proration_behavior: 'always_invoice',
        items: [{ id: 'si_item1', quantity: 8 }],
      })
    );
  });

  it('sets seatsPendingNextCycle to null for immediate seat changes', async () => {
    mockAuth.mockResolvedValue(mockSession());
    const org = mockOrganization({ seatCount: 5 });
    mockPrisma.organizationMember.findFirst.mockResolvedValue(mockMembership({ organization: org }));
    mockStripe.subscriptions.retrieve.mockResolvedValue(mockStripeSubscription());
    mockStripe.subscriptions.update.mockResolvedValue({});
    mockPrisma.organization.update.mockResolvedValue({});

    await POST(buildPostRequest({ seats: 10 }));

    expect(mockPrisma.organization.update).toHaveBeenCalledWith({
      where: { id: 'org-1' },
      data: { seatsPendingNextCycle: null, seatCount: 10 },
    });
  });

  it('clears seatsPendingNextCycle when seats match current count', async () => {
    mockAuth.mockResolvedValue(mockSession());
    const org = mockOrganization({ seatCount: 5 });
    mockPrisma.organizationMember.findFirst.mockResolvedValue(mockMembership({ organization: org }));
    mockStripe.subscriptions.retrieve.mockResolvedValue(mockStripeSubscription());
    mockStripe.subscriptions.update.mockResolvedValue({});
    mockPrisma.organization.update.mockResolvedValue({});

    await POST(buildPostRequest({ seats: 5 }));

    expect(mockPrisma.organization.update).toHaveBeenCalledWith({
      where: { id: 'org-1' },
      data: { seatsPendingNextCycle: null, seatCount: 5 },
    });
  });
});

describe('DELETE /api/organization/subscription (cancel)', () => {
  beforeEach(() => jest.clearAllMocks());

  it('returns 401 when not authenticated', async () => {
    mockAuth.mockResolvedValue(null);
    const { status } = await parseResponse(await DELETE(buildDeleteRequest()));
    expect(status).toBe(401);
  });

  it('returns 400 when org has no subscription', async () => {
    mockAuth.mockResolvedValue(mockSession());
    mockPrisma.organizationMember.findFirst.mockResolvedValue(
      mockMembership({ organization: mockOrganization({ stripeSubscriptionId: null }) })
    );

    const { status, body } = await parseResponse(await DELETE(buildDeleteRequest()));
    expect(status).toBe(400);
    expect(body.error).toBe('No active subscription');
  });

  it('cancels subscription at period end', async () => {
    mockAuth.mockResolvedValue(mockSession());
    const org = mockOrganization();
    mockPrisma.organizationMember.findFirst.mockResolvedValue(mockMembership({ organization: org }));
    mockStripe.subscriptions.update.mockResolvedValue({});
    mockPrisma.organization.update.mockResolvedValue({ ...org, billingStatus: 'canceled' });

    const { status } = await parseResponse(await DELETE(buildDeleteRequest()));
    expect(status).toBe(200);

    expect(mockStripe.subscriptions.update).toHaveBeenCalledWith('sub_test123', {
      cancel_at_period_end: true,
    });

    expect(mockPrisma.organization.update).toHaveBeenCalledWith({
      where: { id: 'org-1' },
      data: { billingStatus: 'canceled' },
    });
  });
});
