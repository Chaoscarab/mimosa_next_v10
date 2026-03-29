import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth-server';
import { prisma } from '@/prisma';
import { getStripe, SEAT_PRICE_ID } from '@/lib/stripe';

// POST /api/organization/link-subscription — link an existing Stripe subscription to an org
export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json();
  const { organizationId, stripeSubscriptionId, stripeCustomerId } = body;

  if (!organizationId || typeof organizationId !== 'string') {
    return NextResponse.json({ error: 'Organization ID is required' }, { status: 400 });
  }

  if (!stripeSubscriptionId || typeof stripeSubscriptionId !== 'string') {
    return NextResponse.json({ error: 'Stripe subscription ID is required (e.g. sub_xxx)' }, { status: 400 });
  }

  // Verify user is owner
  const membership = await prisma.organizationMember.findUnique({
    where: {
      organizationId_userId: { organizationId, userId: session.user.id },
    },
  });

  if (!membership || membership.role !== 'owner') {
    return NextResponse.json({ error: 'Only the owner can link a subscription' }, { status: 403 });
  }

  // Verify the subscription exists in Stripe
  let subscription;
  try {
    subscription = await getStripe().subscriptions.retrieve(stripeSubscriptionId);
  } catch {
    return NextResponse.json({ error: 'Subscription not found in Stripe' }, { status: 404 });
  }

  if (subscription.status === 'canceled') {
    return NextResponse.json({ error: 'Cannot link a canceled subscription' }, { status: 400 });
  }

  // Determine seat count from subscription if it has the seat price
  const seatItem = subscription.items.data.find(
    (item) => item.price.id === SEAT_PRICE_ID
  );

  // Determine customer ID from subscription or request
  const customerId = stripeCustomerId
    || (typeof subscription.customer === 'string' ? subscription.customer : subscription.customer?.id)
    || null;

  // Map Stripe status to billing status
  let billingStatus = 'active';
  if (subscription.status === 'past_due') billingStatus = 'past_due';
  else if (subscription.status === 'trialing') billingStatus = 'active';
  else if (subscription.status !== 'active') billingStatus = 'none';

  const organization = await prisma.organization.update({
    where: { id: organizationId },
    data: {
      stripeSubscriptionId,
      stripeCustomerId: customerId,
      billingStatus,
      ...(seatItem?.quantity ? { seatCount: seatItem.quantity } : {}),
      seatsPendingNextCycle: null,
    },
  });

  return NextResponse.json({ organization });
}
