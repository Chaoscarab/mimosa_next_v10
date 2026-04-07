import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/prisma';
import { getStripe, SEAT_PRICE_ID } from '@/lib/stripe';
import Stripe from 'stripe';

// Helper to extract subscription ID from an invoice (Stripe v20+)
function getSubscriptionIdFromInvoice(invoice: Stripe.Invoice): string | null {
  const subDetails = invoice.parent?.subscription_details;
  if (!subDetails?.subscription) return null;
  return typeof subDetails.subscription === 'string'
    ? subDetails.subscription
    : subDetails.subscription.id;
}

// Stripe sends raw body, so we must NOT parse JSON automatically
export async function POST(req: NextRequest) {
  const body = await req.text();
  const sig = req.headers.get('stripe-signature');

  if (!sig) {
    return NextResponse.json({ error: 'Missing signature' }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET!);
  } catch (err) {
    console.error('Stripe webhook signature verification failed:', err);
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
  }

  switch (event.type) {
    // Subscription created or renewed successfully
    case 'invoice.paid': {
      const invoice = event.data.object as Stripe.Invoice;
      const subscriptionId = getSubscriptionIdFromInvoice(invoice);
      if (!subscriptionId) break;

      const organization = await prisma.organization.findFirst({
        where: { stripeSubscriptionId: subscriptionId },
      });

      if (organization) {
        const subscription = await getStripe().subscriptions.retrieve(subscriptionId);
        const seatItem = subscription.items.data.find(
          (item) => item.price.id === SEAT_PRICE_ID
        );

        await prisma.organization.update({
          where: { id: organization.id },
          data: {
            billingStatus: 'active',
            gracePeriodEnd: null,
            currentPeriodEnd: new Date(invoice.period_end * 1000),
            seatCount: seatItem?.quantity ?? organization.seatCount,
            seatsPendingNextCycle: null,
          },
        });
      }
      break;
    }

    // Payment failed — start grace period
    case 'invoice.payment_failed': {
      const invoice = event.data.object as Stripe.Invoice;
      const subscriptionId = getSubscriptionIdFromInvoice(invoice);
      if (!subscriptionId) break;

      const organization = await prisma.organization.findFirst({
        where: { stripeSubscriptionId: subscriptionId },
      });

      if (organization && organization.billingStatus !== 'grace_period') {
        const gracePeriodEnd = new Date();
        gracePeriodEnd.setDate(gracePeriodEnd.getDate() + 30);

        await prisma.organization.update({
          where: { id: organization.id },
          data: {
            billingStatus: 'grace_period',
            gracePeriodEnd,
          },
        });
      }
      break;
    }

    // Subscription status changes
    case 'customer.subscription.updated': {
      const subscription = event.data.object as Stripe.Subscription;
      const organization = await prisma.organization.findFirst({
        where: { stripeSubscriptionId: subscription.id },
      });

      if (organization) {
        const seatItem = subscription.items.data.find(
          (item) => item.price.id === SEAT_PRICE_ID
        );

        let billingStatus = organization.billingStatus;
        if (subscription.status === 'active') billingStatus = 'active';
        else if (subscription.status === 'past_due') billingStatus = 'past_due';
        else if (subscription.status === 'canceled') billingStatus = 'canceled';

        await prisma.organization.update({
          where: { id: organization.id },
          data: {
            billingStatus,
            seatCount: seatItem?.quantity ?? organization.seatCount,
          },
        });
      }
      break;
    }

    // New subscription created — link to organization via metadata
    case 'customer.subscription.created': {
      const subscription = event.data.object as Stripe.Subscription;
      const organizationId = subscription.metadata?.organizationId;
      if (!organizationId) break;

      const seatItem = subscription.items.data.find(
        (item) => item.price.id === SEAT_PRICE_ID
      );

      const customerId = typeof subscription.customer === 'string'
        ? subscription.customer
        : subscription.customer?.id;

      await prisma.organization.update({
        where: { id: organizationId },
        data: {
          stripeSubscriptionId: subscription.id,
          ...(customerId ? { stripeCustomerId: customerId } : {}),
          billingStatus: 'active',
          seatCount: seatItem?.quantity ?? 1,
          seatsPendingNextCycle: null,
        },
      });
      break;
    }

    // Subscription deleted — end service
    case 'customer.subscription.deleted': {
      const subscription = event.data.object as Stripe.Subscription;
      const organization = await prisma.organization.findFirst({
        where: { stripeSubscriptionId: subscription.id },
      });

      if (organization) {
        await prisma.organization.update({
          where: { id: organization.id },
          data: {
            billingStatus: 'canceled',
            stripeSubscriptionId: null,
            gracePeriodEnd: null,
            seatsPendingNextCycle: null,
          },
        });
      }
      break;
    }

    // Checkout completed — link subscription to organization
    case 'checkout.session.completed': {
      const checkoutSession = event.data.object as Stripe.Checkout.Session;
      if (checkoutSession.mode !== 'subscription') break;

      const subscriptionId = typeof checkoutSession.subscription === 'string'
        ? checkoutSession.subscription
        : checkoutSession.subscription?.id;
      const customerId = typeof checkoutSession.customer === 'string'
        ? checkoutSession.customer
        : checkoutSession.customer?.id;

      if (!subscriptionId || !customerId) break;

      const organization = await prisma.organization.findFirst({
        where: { stripeCustomerId: customerId },
      });

      if (organization) {
        const subscription = await getStripe().subscriptions.retrieve(subscriptionId);
        const seatItem = subscription.items.data.find(
          (item) => item.price.id === SEAT_PRICE_ID
        );

        await prisma.organization.update({
          where: { id: organization.id },
          data: {
            stripeSubscriptionId: subscriptionId,
            billingStatus: 'active',
            seatCount: seatItem?.quantity ?? organization.seatCount,
            seatsPendingNextCycle: null,
          },
        });
      }
      break;
    }
  }

  return NextResponse.json({ received: true });
}
