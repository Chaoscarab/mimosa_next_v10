import {
  createMockPrisma,
  createMockStripe,
  mockSession,
  mockMembership,
  mockOrganization,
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

import { POST } from '@/app/api/organization/checkout/route';

function buildRequest(body: Record<string, unknown> = {}) {
  return new Request('http://localhost/api/organization/checkout', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

describe('POST /api/organization/checkout', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env.NEXTAUTH_URL = 'http://localhost:3000';
  });

  it('returns 401 when not authenticated', async () => {
    mockAuth.mockResolvedValue(null);
    const { status, body } = await parseResponse(await POST(buildRequest()));
    expect(status).toBe(401);
    expect(body.error).toBe('Unauthorized');
  });

  it('returns 404 when user is not an org owner', async () => {
    mockAuth.mockResolvedValue(mockSession());
    mockPrisma.organizationMember.findFirst.mockResolvedValue(null);

    const { status, body } = await parseResponse(await POST(buildRequest({ organizationId: 'org-1' })));
    expect(status).toBe(404);
    expect(body.error).toContain('not found');
  });

  it('returns 400 when subscription is already active', async () => {
    mockAuth.mockResolvedValue(mockSession());
    mockPrisma.organizationMember.findFirst.mockResolvedValue(
      mockMembership({ organization: mockOrganization({ billingStatus: 'active' }) })
    );

    const { status, body } = await parseResponse(await POST(buildRequest({ organizationId: 'org-1' })));
    expect(status).toBe(400);
    expect(body.error).toBe('Subscription already active');
  });

  it('creates a Stripe customer when org has none', async () => {
    mockAuth.mockResolvedValue(mockSession());
    const org = mockOrganization({ stripeCustomerId: null, stripeSubscriptionId: null, billingStatus: 'none' });
    mockPrisma.organizationMember.findFirst.mockResolvedValue(mockMembership({ organization: org }));
    mockStripe.customers.create.mockResolvedValue({ id: 'cus_new123' });
    mockPrisma.organization.update.mockResolvedValue({});
    mockStripe.checkout.sessions.create.mockResolvedValue({ url: 'https://checkout.stripe.com/session123' });

    const { status, body } = await parseResponse(await POST(buildRequest({ seats: 3 })));
    expect(status).toBe(200);
    expect(body.url).toBe('https://checkout.stripe.com/session123');

    expect(mockStripe.customers.create).toHaveBeenCalledWith(
      expect.objectContaining({
        email: 'test@example.com',
        metadata: expect.objectContaining({ organizationId: 'org-1' }),
      })
    );
  });

  it('creates checkout session with correct seat count', async () => {
    mockAuth.mockResolvedValue(mockSession());
    const org = mockOrganization({ billingStatus: 'none', stripeSubscriptionId: null });
    mockPrisma.organizationMember.findFirst.mockResolvedValue(mockMembership({ organization: org }));
    mockStripe.checkout.sessions.create.mockResolvedValue({ url: 'https://checkout.stripe.com/session456' });

    await POST(buildRequest({ seats: 10, organizationId: 'org-1' }));

    expect(mockStripe.checkout.sessions.create).toHaveBeenCalledWith(
      expect.objectContaining({
        customer: 'cus_test123',
        mode: 'subscription',
        line_items: [{ price: 'price_seat_test', quantity: 10 }],
      })
    );
  });

  it('defaults seat count to 1 for invalid values', async () => {
    mockAuth.mockResolvedValue(mockSession());
    const org = mockOrganization({ billingStatus: 'none', stripeSubscriptionId: null });
    mockPrisma.organizationMember.findFirst.mockResolvedValue(mockMembership({ organization: org }));
    mockStripe.checkout.sessions.create.mockResolvedValue({ url: 'https://checkout.stripe.com/x' });

    await POST(buildRequest({ seats: -5 }));

    expect(mockStripe.checkout.sessions.create).toHaveBeenCalledWith(
      expect.objectContaining({
        line_items: [{ price: 'price_seat_test', quantity: 1 }],
      })
    );
  });
});
