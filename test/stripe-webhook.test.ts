import { NextRequest } from 'next/server';
import {
  createMockPrisma,
  createMockStripe,
  mockOrganization,
  mockStripeSubscription,
  mockStripeInvoice,
  parseResponse,
} from './helpers';

// --- Module mocks ---
const mockPrisma = createMockPrisma();
const mockStripe = createMockStripe();

jest.mock('@/prisma', () => ({ prisma: mockPrisma }));
jest.mock('@/lib/stripe', () => ({
  getStripe: () => mockStripe,
  SEAT_PRICE_ID: 'price_seat_test',
}));

import { POST } from '@/app/api/stripe/webhook/route';

// --- Helpers ---
function buildWebhookRequest(body: string, sig = 'valid-sig') {
  return new NextRequest('http://localhost/api/stripe/webhook', {
    method: 'POST',
    body,
    headers: { 'stripe-signature': sig },
  });
}

function buildEvent(type: string, object: Record<string, unknown>) {
  return { type, data: { object } };
}

// --- Tests ---
describe('POST /api/stripe/webhook', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockStripe.webhooks.constructEvent.mockImplementation((_body: string, _sig: string) => {
      return buildEvent('unknown_event', {});
    });
  });

  it('returns 400 when stripe-signature header is missing', async () => {
    const req = new NextRequest('http://localhost/api/stripe/webhook', {
      method: 'POST',
      body: '{}',
    });
    const { status, body } = await parseResponse(await POST(req));
    expect(status).toBe(400);
    expect(body.error).toBe('Missing signature');
  });

  it('returns 400 when signature verification fails', async () => {
    mockStripe.webhooks.constructEvent.mockImplementation(() => {
      throw new Error('Signature mismatch');
    });
    const req = buildWebhookRequest('{}', 'bad-sig');
    const { status, body } = await parseResponse(await POST(req));
    expect(status).toBe(400);
    expect(body.error).toBe('Invalid signature');
  });

  // ---- invoice.paid ----
  describe('invoice.paid', () => {
    it('updates org to active and syncs seat count', async () => {
      const org = mockOrganization({ billingStatus: 'grace_period' });
      const invoice = mockStripeInvoice();

      mockStripe.webhooks.constructEvent.mockReturnValue(buildEvent('invoice.paid', invoice));
      mockPrisma.organization.findFirst.mockResolvedValue(org);
      mockStripe.subscriptions.retrieve.mockResolvedValue(mockStripeSubscription({ items: { data: [{ price: { id: 'price_seat_test' }, quantity: 10 }] } }));
      mockPrisma.organization.update.mockResolvedValue({});

      const { status, body } = await parseResponse(await POST(buildWebhookRequest('{}')));
      expect(status).toBe(200);
      expect(body.received).toBe(true);

      expect(mockPrisma.organization.update).toHaveBeenCalledWith({
        where: { id: 'org-1' },
        data: expect.objectContaining({
          billingStatus: 'active',
          gracePeriodEnd: null,
          seatCount: 10,
          seatsPendingNextCycle: null,
        }),
      });
    });

    it('skips when no subscription ID in invoice', async () => {
      const invoice = { id: 'in_test', parent: null, period_end: 0 };
      mockStripe.webhooks.constructEvent.mockReturnValue(buildEvent('invoice.paid', invoice));

      const { status } = await parseResponse(await POST(buildWebhookRequest('{}')));
      expect(status).toBe(200);
      expect(mockPrisma.organization.findFirst).not.toHaveBeenCalled();
    });

    it('skips when org not found for subscription', async () => {
      mockStripe.webhooks.constructEvent.mockReturnValue(buildEvent('invoice.paid', mockStripeInvoice()));
      mockPrisma.organization.findFirst.mockResolvedValue(null);

      const { status } = await parseResponse(await POST(buildWebhookRequest('{}')));
      expect(status).toBe(200);
      expect(mockPrisma.organization.update).not.toHaveBeenCalled();
    });
  });

  // ---- invoice.payment_failed ----
  describe('invoice.payment_failed', () => {
    it('starts a 30-day grace period', async () => {
      const org = mockOrganization({ billingStatus: 'active' });
      mockStripe.webhooks.constructEvent.mockReturnValue(buildEvent('invoice.payment_failed', mockStripeInvoice()));
      mockPrisma.organization.findFirst.mockResolvedValue(org);
      mockPrisma.organization.update.mockResolvedValue({});

      await POST(buildWebhookRequest('{}'));

      expect(mockPrisma.organization.update).toHaveBeenCalledWith({
        where: { id: 'org-1' },
        data: expect.objectContaining({
          billingStatus: 'grace_period',
        }),
      });

      // Grace period should be ~30 days from now
      const updateCall = mockPrisma.organization.update.mock.calls[0][0];
      const gracePeriodEnd = updateCall.data.gracePeriodEnd as Date;
      const daysFromNow = (gracePeriodEnd.getTime() - Date.now()) / (1000 * 60 * 60 * 24);
      expect(daysFromNow).toBeGreaterThan(29);
      expect(daysFromNow).toBeLessThan(31);
    });

    it('does NOT restart grace period if already in grace_period', async () => {
      const org = mockOrganization({ billingStatus: 'grace_period' });
      mockStripe.webhooks.constructEvent.mockReturnValue(buildEvent('invoice.payment_failed', mockStripeInvoice()));
      mockPrisma.organization.findFirst.mockResolvedValue(org);

      await POST(buildWebhookRequest('{}'));
      expect(mockPrisma.organization.update).not.toHaveBeenCalled();
    });
  });

  // ---- customer.subscription.updated ----
  describe('customer.subscription.updated', () => {
    it('syncs billing status and seat count from subscription', async () => {
      const org = mockOrganization({ billingStatus: 'grace_period' });
      const sub = mockStripeSubscription({ status: 'active' });

      mockStripe.webhooks.constructEvent.mockReturnValue(buildEvent('customer.subscription.updated', sub));
      mockPrisma.organization.findFirst.mockResolvedValue(org);
      mockPrisma.organization.update.mockResolvedValue({});

      await POST(buildWebhookRequest('{}'));

      expect(mockPrisma.organization.update).toHaveBeenCalledWith({
        where: { id: 'org-1' },
        data: { billingStatus: 'active', seatCount: 5 },
      });
    });

    it('maps past_due subscription status correctly', async () => {
      const org = mockOrganization({ billingStatus: 'active' });
      const sub = mockStripeSubscription({ status: 'past_due' });

      mockStripe.webhooks.constructEvent.mockReturnValue(buildEvent('customer.subscription.updated', sub));
      mockPrisma.organization.findFirst.mockResolvedValue(org);
      mockPrisma.organization.update.mockResolvedValue({});

      await POST(buildWebhookRequest('{}'));

      expect(mockPrisma.organization.update).toHaveBeenCalledWith({
        where: { id: 'org-1' },
        data: { billingStatus: 'past_due', seatCount: 5 },
      });
    });
  });

  // ---- customer.subscription.deleted ----
  describe('customer.subscription.deleted', () => {
    it('cancels org and clears subscription data', async () => {
      const org = mockOrganization();
      const sub = mockStripeSubscription();

      mockStripe.webhooks.constructEvent.mockReturnValue(buildEvent('customer.subscription.deleted', sub));
      mockPrisma.organization.findFirst.mockResolvedValue(org);
      mockPrisma.organization.update.mockResolvedValue({});

      await POST(buildWebhookRequest('{}'));

      expect(mockPrisma.organization.update).toHaveBeenCalledWith({
        where: { id: 'org-1' },
        data: {
          billingStatus: 'canceled',
          stripeSubscriptionId: null,
          gracePeriodEnd: null,
          seatsPendingNextCycle: null,
        },
      });
    });
  });

  // ---- customer.subscription.created ----
  describe('customer.subscription.created', () => {
    it('links subscription to org via metadata.organizationId', async () => {
      const sub = {
        ...mockStripeSubscription({ id: 'sub_new456' }),
        metadata: { organizationId: 'org-1' },
        customer: 'cus_test123',
      };

      mockStripe.webhooks.constructEvent.mockReturnValue(buildEvent('customer.subscription.created', sub));
      mockPrisma.organization.update.mockResolvedValue({});

      await POST(buildWebhookRequest('{}'));

      expect(mockPrisma.organization.update).toHaveBeenCalledWith({
        where: { id: 'org-1' },
        data: {
          stripeSubscriptionId: 'sub_new456',
          stripeCustomerId: 'cus_test123',
          billingStatus: 'active',
          seatCount: 5,
          seatsPendingNextCycle: null,
        },
      });
    });

    it('skips when no organizationId in metadata', async () => {
      const sub = {
        ...mockStripeSubscription(),
        metadata: {},
        customer: 'cus_test123',
      };

      mockStripe.webhooks.constructEvent.mockReturnValue(buildEvent('customer.subscription.created', sub));

      await POST(buildWebhookRequest('{}'));
      expect(mockPrisma.organization.update).not.toHaveBeenCalled();
    });
  });

  // ---- checkout.session.completed ----
  describe('checkout.session.completed', () => {
    it('links subscription to organization after checkout', async () => {
      const org = mockOrganization({ stripeSubscriptionId: null, billingStatus: 'none' });
      const checkoutObj = {
        mode: 'subscription',
        subscription: 'sub_new123',
        customer: 'cus_test123',
      };

      mockStripe.webhooks.constructEvent.mockReturnValue(buildEvent('checkout.session.completed', checkoutObj));
      mockPrisma.organization.findFirst.mockResolvedValue(org);
      mockStripe.subscriptions.retrieve.mockResolvedValue(
        mockStripeSubscription({ id: 'sub_new123' })
      );
      mockPrisma.organization.update.mockResolvedValue({});

      await POST(buildWebhookRequest('{}'));

      expect(mockPrisma.organization.update).toHaveBeenCalledWith({
        where: { id: 'org-1' },
        data: {
          stripeSubscriptionId: 'sub_new123',
          billingStatus: 'active',
          seatCount: 5,
          seatsPendingNextCycle: null,
        },
      });
    });

    it('ignores non-subscription checkout sessions', async () => {
      const checkoutObj = { mode: 'payment', subscription: null, customer: 'cus_test123' };
      mockStripe.webhooks.constructEvent.mockReturnValue(buildEvent('checkout.session.completed', checkoutObj));

      await POST(buildWebhookRequest('{}'));
      expect(mockPrisma.organization.findFirst).not.toHaveBeenCalled();
    });
  });

  // ---- unknown event ----
  it('returns 200 for unknown event types', async () => {
    mockStripe.webhooks.constructEvent.mockReturnValue(buildEvent('some.unknown.event', {}));
    const { status, body } = await parseResponse(await POST(buildWebhookRequest('{}')));
    expect(status).toBe(200);
    expect(body.received).toBe(true);
  });
});
