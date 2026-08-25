import { Prisma } from '../../generated/prisma/client.js';
import { prisma } from '../../lib/prisma.js';

export interface CreateNotificationInput {
  userId: string;
  title: string;
  body: string;
  type?: string;
  metadata?: Record<string, unknown>;
}

export async function createNotification(input: CreateNotificationInput) {
  return prisma.notification.create({
    data: {
      userId: input.userId,
      title: input.title,
      body: input.body,
      type: input.type ?? 'SYSTEM',
      metadata: input.metadata ? (input.metadata as Prisma.InputJsonValue) : undefined,
    },
  });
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
