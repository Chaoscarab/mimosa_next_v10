import {
  createMockPrisma,
  createMockStripe,
  mockSession,
  mockMembership,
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

import { GET } from '@/app/api/organization/subscription/preview/route';

function buildRequest(params: Record<string, string>) {
  const url = new URL('http://localhost/api/organization/subscription/preview');
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, v);
  }
  return new Request(url.toString());
}

describe('GET /api/organization/subscription/preview', () => {
  beforeEach(() => jest.clearAllMocks());

  it('returns 401 when not authenticated', async () => {
    mockAuth.mockResolvedValue(null);
    const { status } = await parseResponse(await GET(buildRequest({ seats: '5', organizationId: 'org-1' })));
    expect(status).toBe(401);
  });

  it('returns 400 for invalid seat count', async () => {
    mockAuth.mockResolvedValue(mockSession());
    for (const seats of ['0', '-1', '501', 'abc']) {
      const { status, body } = await parseResponse(await GET(buildRequest({ seats, organizationId: 'org-1' })));
      expect(status).toBe(400);
      expect(body.error).toContain('Seat count');
    }
  });

  it('returns 400 when org has no subscription', async () => {
    mockAuth.mockResolvedValue(mockSession());
    mockPrisma.organizationMember.findFirst.mockResolvedValue(
      mockMembership({ organization: { stripeSubscriptionId: null } })
    );
    const { status } = await parseResponse(await GET(buildRequest({ seats: '5', organizationId: 'org-1' })));
    expect(status).toBe(400);
  });

  it('returns prorated charge preview for seat increase', async () => {
    mockAuth.mockResolvedValue(mockSession());
    mockPrisma.organizationMember.findFirst.mockResolvedValue(mockMembership());
    mockStripe.subscriptions.retrieve.mockResolvedValue({
      ...mockStripeSubscription(),
      customer: 'cus_test123',
    });
    mockStripe.invoices.createPreview.mockResolvedValue({
      currency: 'usd',
      lines: {
        data: [
          { amount: 14000, parent: { subscription_item_details: { proration: true }, invoice_item_details: null } },
          { amount: 7000, parent: { subscription_item_details: { proration: false }, invoice_item_details: null } },
        ],
      },
    });

    const { status, body } = await parseResponse(
      await GET(buildRequest({ seats: '10', organizationId: 'org-1' }))
    );

    expect(status).toBe(200);
    expect(body.currentSeats).toBe(5);
    expect(body.newSeats).toBe(10);
    expect(body.amountDue).toBe(14000);
    expect(body.formattedAmount).toBe('$140.00');
    expect(body.isCredit).toBe(false);

    expect(mockStripe.invoices.createPreview).toHaveBeenCalledWith(
      expect.objectContaining({
        customer: 'cus_test123',
        subscription: 'sub_test123',
      })
    );
  });

  it('returns prorated credit preview for seat decrease', async () => {
    mockAuth.mockResolvedValue(mockSession());
    mockPrisma.organizationMember.findFirst.mockResolvedValue(mockMembership());
    mockStripe.subscriptions.retrieve.mockResolvedValue({
      ...mockStripeSubscription(),
      customer: 'cus_test123',
    });
    mockStripe.invoices.createPreview.mockResolvedValue({
      currency: 'usd',
      lines: {
        data: [
          { amount: -3500, parent: { subscription_item_details: { proration: true }, invoice_item_details: null } },
          { amount: 2000, parent: { subscription_item_details: { proration: true }, invoice_item_details: null } },
          { amount: 7000, parent: { subscription_item_details: { proration: false }, invoice_item_details: null } },
        ],
      },
    });

    const { status, body } = await parseResponse(
      await GET(buildRequest({ seats: '2', organizationId: 'org-1' }))
    );

    expect(status).toBe(200);
    expect(body.newSeats).toBe(2);
    expect(body.amountDue).toBe(-1500);
    expect(body.formattedAmount).toBe('$15.00');
    expect(body.isCredit).toBe(true);
  });
});
