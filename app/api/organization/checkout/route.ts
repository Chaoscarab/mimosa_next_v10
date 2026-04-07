import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth-server';
import { prisma } from '@/prisma';
import { getStripe, SEAT_PRICE_ID } from '@/lib/stripe';

// POST /api/organization/checkout — create a Stripe Checkout session
export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const { organizationId, seats } = body as { organizationId?: string; seats?: number };

  const seatCount = typeof seats === 'number' && seats >= 1 && seats <= 500 ? seats : 1;

  // Find org where user is owner
  const membership = await prisma.organizationMember.findFirst({
    where: {
      userId: session.user.id,
      role: 'owner',
      ...(organizationId ? { organizationId } : {}),
    },
    include: { organization: true },
  });

  if (!membership) {
    return NextResponse.json({ error: 'Organization not found or insufficient permissions' }, { status: 404 });
  }

  const organization = membership.organization;

  // If already has an active subscription, don't create a new checkout
  if (organization.stripeSubscriptionId && organization.billingStatus === 'active') {
    return NextResponse.json({ error: 'Subscription already active' }, { status: 400 });
  }

  const baseUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000';

  // Create or retrieve Stripe customer
  let customerId = organization.stripeCustomerId;
  if (!customerId) {
    const customer = await getStripe().customers.create({
      email: session.user.email!,
      metadata: { organizationId: organization.id, userId: session.user.id },
    });
    customerId = customer.id;
    await prisma.organization.update({
      where: { id: organization.id },
      data: { stripeCustomerId: customerId },
    });
  }

  const checkoutSession = await getStripe().checkout.sessions.create({
    customer: customerId,
    mode: 'subscription',
    line_items: [
      {
        price: SEAT_PRICE_ID,
        quantity: seatCount,
      },
    ],
    success_url: `${baseUrl}/organization/${organization.id}/settings?checkout=success`,
    cancel_url: `${baseUrl}/organization/${organization.id}/settings?checkout=canceled`,
    subscription_data: {
      metadata: { organizationId: organization.id },
    },
  });

  return NextResponse.json({ url: checkoutSession.url });
}
