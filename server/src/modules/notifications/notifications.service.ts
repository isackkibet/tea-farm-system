import { Prisma } from '../../generated/prisma/client.js';
import { prisma } from '../../lib/prisma.js';
import { sendEmail, sendSms, sendPush, isQuietHours, type Channel, type DeliveryResult } from '../../lib/channels.js';
import { publish } from '../../lib/event-bus.js';

export interface CreateNotificationInput {
  userId: string;
  title: string;
  body: string;
  type?: string;
  metadata?: Record<string, unknown>;
}

async function getPreferences(userId: string) {
  return prisma.notificationPreferences.upsert({
    where: { userId },
    update: {},
    create: { userId },
  });
}

async function dispatchToChannels(
  notificationId: string,
  userId: string,
  title: string,
  body: string,
): Promise<void> {
  try {
    const prefs = await getPreferences(userId);
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { email: true, phone: true } });
    if (!user) return;

    const quiet = isQuietHours(prefs);
    const channels: Array<{ channel: Channel; enabled: boolean }> = [
      { channel: 'EMAIL', enabled: prefs.emailEnabled },
      { channel: 'SMS', enabled: prefs.smsEnabled && !quiet },
      { channel: 'PUSH', enabled: prefs.pushEnabled },
    ];

    await Promise.all(
      channels.map(async ({ channel, enabled }) => {
        let result: DeliveryResult;
        if (!enabled) {
          const quietSuppressed = channel === 'SMS' && prefs.smsEnabled && quiet;
          result = {
            status: 'SKIPPED',
            detail: quietSuppressed ? 'quiet hours' : 'channel disabled by user',
          };
        } else if (channel === 'EMAIL') {
          result = await sendEmail(user.email, title, body);
        } else if (channel === 'SMS') {
          result = await sendSms(user.phone ?? '', `${title}: ${body}`);
        } else {
          result = await sendPush(userId, title, body);
        }
        return prisma.notificationDelivery.create({
          data: {
            notificationId,
            channel,
            status: result.status,
            detail: result.detail,
          },
        });
      }),
    );
  } catch (err) {
    console.error('[notifications] dispatch error:', err);
  }
}

export async function createNotification(input: CreateNotificationInput) {
  const notification = await prisma.notification.create({
    data: {
      userId: input.userId,
      title: input.title,
      body: input.body,
      type: input.type ?? 'SYSTEM',
      metadata: input.metadata ? (input.metadata as Prisma.InputJsonValue) : undefined,
    },
  });

  void dispatchToChannels(notification.id, input.userId, input.title, input.body);

  publish({
    type: 'notification',
    userId: input.userId,
    payload: {
      id: notification.id,
      title: notification.title,
      body: notification.body,
      type: notification.type,
      createdAt: notification.createdAt,
    },
  });

  return notification;
}

export async function getMyPreferences(userId: string) {
  return getPreferences(userId);
}

export async function updatePreferences(
  userId: string,
  data: {
    inAppEnabled?: boolean;
    emailEnabled?: boolean;
    smsEnabled?: boolean;
    pushEnabled?: boolean;
    quietStartHour?: number | null;
    quietEndHour?: number | null;
  },
) {
  await getPreferences(userId);
  return prisma.notificationPreferences.update({ where: { userId }, data });
}

export async function getDeliveries(userId: string, limit = 50) {
  const notifications = await prisma.notification.findMany({
    where: { userId },
    select: {
      id: true,
      title: true,
      createdAt: true,
      deliveries: { select: { channel: true, status: true, detail: true, createdAt: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: limit,
  });
  return notifications.filter((n) => n.deliveries.length > 0);
}

export async function notifyCollectionRequest(farmerId: string, buyerName: string, estimatedKg: number) {
  return createNotification({
    userId: farmerId,
    title: 'New Collection Request',
    body: `${buyerName} wants to collect ${estimatedKg} KG of tea from you.`,
    type: 'COLLECTION_REQUEST',
  });
}

export async function notifyRequestAccepted(farmerId: string, buyerName: string) {
  return createNotification({
    userId: farmerId,
    title: 'Request Accepted',
    body: `${buyerName} accepted your collection request.`,
    type: 'REQUEST_ACCEPTED',
  });
}

export async function notifyRequestRejected(farmerId: string, buyerName: string) {
  return createNotification({
    userId: farmerId,
    title: 'Request Rejected',
    body: `${buyerName} rejected the collection request.`,
    type: 'REQUEST_REJECTED',
  });
}

export async function notifyBuyerOnTheWay(buyerId: string, farmerName: string) {
  return createNotification({
    userId: buyerId,
    title: 'Buyer On The Way',
    body: `The buyer is heading to collect tea from ${farmerName}.`,
    type: 'BUYER_ON_THE_WAY',
  });
}

export async function notifyTeaCollected(farmerId: string, buyerName: string, weightKg: number) {
  return createNotification({
    userId: farmerId,
    title: 'Tea Collected',
    body: `${buyerName} collected ${weightKg} KG of tea from your farm.`,
    type: 'TEA_COLLECTED',
  });
}

export async function notifyPaymentSuccessful(userId: string, amount: number, purpose?: string) {
  return createNotification({
    userId,
    title: 'Payment Successful',
    body: `KSh ${amount.toLocaleString()} payment received${purpose ? ` for ${purpose}` : ''}.`,
    type: 'PAYMENT_SUCCESSFUL',
  });
}

export async function notifyPaymentFailed(userId: string, amount: number, reason?: string) {
  return createNotification({
    userId,
    title: 'Payment Failed',
    body: `KSh ${amount.toLocaleString()} payment failed${reason ? `: ${reason}` : ''}.`,
    type: 'PAYMENT_FAILED',
  });
}

export async function notifyNewJob(pluckerId: string, farmerName: string, title: string) {
  return createNotification({
    userId: pluckerId,
    title: 'New Plucking Job',
    body: `${farmerName} posted: "${title}". Apply now!`,
    type: 'NEW_JOB',
  });
}

export async function notifyJobApplication(farmerId: string, pluckerName: string, jobTitle: string) {
  return createNotification({
    userId: farmerId,
    title: 'New Application',
    body: `${pluckerName} applied for "${jobTitle}".`,
    type: 'JOB_APPLICATION',
  });
}

export async function notifyApplicationAccepted(pluckerId: string, farmerName: string, jobTitle: string) {
  return createNotification({
    userId: pluckerId,
    title: 'Application Accepted!',
    body: `${farmerName} accepted your application for "${jobTitle}". You're scheduled to work!`,
    type: 'APPLICATION_ACCEPTED',
  });
}

export async function notifyApplicationRejected(pluckerId: string, farmerName: string, jobTitle: string) {
  return createNotification({
    userId: pluckerId,
    title: 'Application Not Selected',
    body: `${farmerName} didn't select you for "${jobTitle}". Keep looking!`,
    type: 'APPLICATION_REJECTED',
  });
}

export async function notifyJobCompleted(pluckerId: string, farmerName: string, jobTitle: string) {
  return createNotification({
    userId: pluckerId,
    title: 'Job Completed',
    body: `Great work! "${jobTitle}" at ${farmerName} is marked complete.`,
    type: 'JOB_COMPLETED',
  });
}

export async function notifyRatingReceived(userId: string, fromName: string, rating: number) {
  return createNotification({
    userId,
    title: 'New Rating',
    body: `${fromName} gave you ${rating} star${rating === 1 ? '' : 's'}!`,
    type: 'RATING_RECEIVED',
  });
}
