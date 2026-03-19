import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth-server';
import { prisma } from '@/prisma';
import { getStripe, SEAT_PRICE_ID } from '@/lib/stripe';

// POST /api/organization/subscription — update the subscription quantity for next billing cycle
export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json();
  const { seats } = body;

  if (typeof seats !== 'number' || seats < 1 || seats > 500) {
    return NextResponse.json({ error: 'Seat count must be between 1 and 500' }, { status: 400 });
  }

  const organization = await prisma.organization.findUnique({
    where: { userId: session.user.id },
  });

  if (!organization?.stripeSubscriptionId) {
    return NextResponse.json({ error: 'No active subscription' }, { status: 400 });
  }

  // Get the subscription to find the subscription item ID
  const subscription = await getStripe().subscriptions.retrieve(organization.stripeSubscriptionId);
  const subscriptionItem = subscription.items.data.find(
    (item) => item.price.id === SEAT_PRICE_ID
  );

  if (!subscriptionItem) {
    return NextResponse.json({ error: 'Subscription item not found' }, { status: 400 });
  }

  // Schedule seat change for next billing cycle using proration_behavior: 'none'
  await getStripe().subscriptions.update(organization.stripeSubscriptionId, {
    items: [
      {
        id: subscriptionItem.id,
        quantity: seats,
      },
    ],
    proration_behavior: 'none',
  });

  // Update the organization record
  const updated = await prisma.organization.update({
    where: { id: organization.id },
    data: {
      seatsPendingNextCycle: seats !== organization.seatCount ? seats : null,
      seatCount: seats,
    },
  });

  return NextResponse.json({ organization: updated });
}

// DELETE /api/organization/subscription — cancel the subscription
export async function DELETE() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const organization = await prisma.organization.findUnique({
    where: { userId: session.user.id },
  });

  if (!organization?.stripeSubscriptionId) {
    return NextResponse.json({ error: 'No active subscription' }, { status: 400 });
  }

  // Cancel at period end so user keeps access until current period expires
  await getStripe().subscriptions.update(organization.stripeSubscriptionId, {
    cancel_at_period_end: true,
  });

  const updated = await prisma.organization.update({
    where: { id: organization.id },
    data: { billingStatus: 'canceled' },
  });

  return NextResponse.json({ organization: updated });
}
