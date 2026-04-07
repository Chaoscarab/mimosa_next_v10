import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth-server';
import { prisma } from '@/prisma';
import { getStripe, SEAT_PRICE_ID } from '@/lib/stripe';

// GET /api/organization/subscription/preview?seats=5&organizationId=xxx
// Returns the prorated charge amount for a seat change
export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const seats = parseInt(searchParams.get('seats') || '', 10);
  const organizationId = searchParams.get('organizationId');

  if (!seats || seats < 1 || seats > 500) {
    return NextResponse.json({ error: 'Seat count must be between 1 and 500' }, { status: 400 });
  }

  const membership = await prisma.organizationMember.findFirst({
    where: {
      userId: session.user.id,
      role: 'owner',
      ...(organizationId ? { organizationId } : {}),
    },
    include: { organization: true },
  });

  if (!membership?.organization?.stripeSubscriptionId) {
    return NextResponse.json({ error: 'No active subscription' }, { status: 400 });
  }

  const organization = membership.organization;
  const subscriptionId = organization.stripeSubscriptionId!;

  const subscription = await getStripe().subscriptions.retrieve(subscriptionId);
  const subscriptionItem = subscription.items.data.find(
    (item) => item.price.id === SEAT_PRICE_ID
  );

  if (!subscriptionItem) {
    return NextResponse.json({ error: 'Subscription item not found' }, { status: 400 });
  }

  // Use Stripe's create preview to get the prorated amount
  // Use 'create_prorations' so proration line items appear on the previewed invoice
  const upcomingInvoice = await getStripe().invoices.createPreview({
    customer: subscription.customer as string,
    subscription: subscriptionId,
    subscription_details: {
      items: [
        {
          id: subscriptionItem.id,
          quantity: seats,
        },
      ],
      proration_behavior: 'create_prorations',
    },
  });

  // Sum only the proration line items to get the actual prorated charge
  const prorationAmount = upcomingInvoice.lines.data
    .filter((line) =>
      line.parent?.subscription_item_details?.proration ||
      line.parent?.invoice_item_details?.proration
    )
    .reduce((sum, line) => sum + line.amount, 0);

  const currency = upcomingInvoice.currency;
  const currentSeats = subscriptionItem.quantity || organization.seatCount;

  return NextResponse.json({
    currentSeats,
    newSeats: seats,
    amountDue: prorationAmount,
    currency,
    formattedAmount: `$${(Math.abs(prorationAmount) / 100).toFixed(2)}`,
    isCredit: prorationAmount < 0,
  });
}
