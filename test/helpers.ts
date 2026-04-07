// Shared mock factories for Stripe billing tests

/** Build a fake Prisma client with jest.fn() stubs */
export function createMockPrisma() {
  return {
    organization: {
      findFirst: jest.fn(),
      update: jest.fn(),
    },
    organizationMember: {
      findFirst: jest.fn(),
    },
    mediaAccount: {
      count: jest.fn().mockResolvedValue(0),
    },
  };
}

/** Build a fake Stripe SDK with jest.fn() stubs */
export function createMockStripe() {
  return {
    webhooks: {
      constructEvent: jest.fn(),
    },
    subscriptions: {
      retrieve: jest.fn(),
      update: jest.fn(),
    },
    customers: {
      create: jest.fn(),
    },
    checkout: {
      sessions: {
        create: jest.fn(),
      },
    },
    invoices: {
      createPreview: jest.fn(),
    },
  };
}

/** Fake auth session */
export function mockSession(overrides: Record<string, unknown> = {}) {
  return {
    user: { id: 'user-1', email: 'test@example.com', ...overrides },
  };
}

/** Fake organization record */
export function mockOrganization(overrides: Record<string, unknown> = {}) {
  return {
    id: 'org-1',
    name: 'Test Org',
    stripeCustomerId: 'cus_test123',
    stripeSubscriptionId: 'sub_test123',
    billingStatus: 'active',
    seatCount: 5,
    seatsPendingNextCycle: null,
    seatLimitBypass: false,
    gracePeriodEnd: null,
    currentPeriodEnd: new Date('2026-05-01'),
    ...overrides,
  };
}

/** Fake membership record */
export function mockMembership(overrides: Record<string, unknown> = {}) {
  return {
    role: 'owner',
    organization: mockOrganization(),
    ...overrides,
  };
}

/** Fake Stripe subscription object */
export function mockStripeSubscription(overrides: Record<string, unknown> = {}) {
  const seatPriceId = process.env.STRIPE_SEAT_PRICE_ID || 'price_seat_test';
  return {
    id: 'sub_test123',
    status: 'active',
    items: {
      data: [
        { id: 'si_item1', price: { id: seatPriceId }, quantity: 5 },
      ],
    },
    ...overrides,
  };
}

/** Fake Stripe invoice for webhook tests */
export function mockStripeInvoice(overrides: Record<string, unknown> = {}) {
  return {
    id: 'in_test123',
    parent: {
      subscription_details: {
        subscription: 'sub_test123',
      },
    },
    period_end: Math.floor(Date.now() / 1000) + 30 * 86400,
    ...overrides,
  };
}

/** Helper to extract JSON body from NextResponse */
export async function parseResponse(response: Response) {
  const json = await response.json();
  return { status: response.status, body: json };
}
