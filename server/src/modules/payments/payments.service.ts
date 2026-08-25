import crypto from 'crypto';
import { PaymentStatus, Prisma } from '../../generated/prisma/client.js';
import { prisma } from '../../lib/prisma.js';
import { ApiError } from '../../lib/api-error.js';
import { normalizeKenyanPhone } from '../../utils/phone.js';
import * as paystack from './paystack.client.js';
import type { ListPaymentsQuery, StkPushInput } from './payments.schemas.js';

type AuthUser = { id: string; role: string };

function newReference(prefix: string) {
  return `${prefix}-${Date.now()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
}

import { createNotification } from '../notifications/notifications.service.js';

const notify = (userId: string, title: string, body: string, type: string) =>
  createNotification({ userId, title, body, type });

export async function initiateStkPush(user: AuthUser, input: StkPushInput) {
  if (input.teaCollectionId) {
    const collection = await prisma.teaCollection.findUnique({
      where: { id: input.teaCollectionId },
    });
    if (!collection) throw ApiError.notFound('Tea collection not found');
    if (collection.paymentStatus === PaymentStatus.SUCCESS) {
      throw ApiError.conflict('This collection is already paid');
    }
  }

  const reference = newReference('TL-STK');
  const payment = await prisma.payment.create({
    data: {
      initiatorId: user.id,
      teaCollectionId: input.teaCollectionId ?? null,
      direction: 'INCOMING',
      amount: input.amount,
      currency: 'KES',
      method: 'MPESA',
      provider: 'PAYSTACK',
      providerReference: reference,
      purpose: input.purpose ?? 'M-PESA STK Push payment',
      status: PaymentStatus.PENDING,
    },
  });

  try {
    const payer = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    const charge = await paystack.chargeMpesa({
      email: payer.email,
      amountKes: input.amount,
      phone: normalizeKenyanPhone(input.phone),
      reference,
    });

    return {
      payment: await prisma.payment.update({
        where: { id: payment.id },
        data: { status: PaymentStatus.PROCESSING },
      }),
      chargeStatus: charge.status,
      displayText: charge.display_text,
      message: 'STK push sent. The customer should receive an M-PESA prompt shortly.',
    };
  } catch (err) {
    await prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: PaymentStatus.FAILED,
        failureReason: err instanceof Error ? err.message : 'Charge initiation failed',
      },
    });
    throw err;
  }
}

export async function payFarmer(user: AuthUser, collectionId: string) {
  const collection = await prisma.teaCollection.findUnique({
    where: { id: collectionId },
    include: {
      farmer: { include: { farmerProfile: true } },
      buyer: true,
    },
  });

  if (!collection) throw ApiError.notFound('Tea collection not found');
  if (collection.buyerId !== user.id && user.role !== 'ADMIN') {
    throw ApiError.forbidden('You can only pay for your own collections');
  }
  if (collection.collectionStatus === 'CANCELLED') {
    throw ApiError.conflict('Cannot pay for a cancelled collection');
  }

  const existingPayment = await prisma.payment.findFirst({
    where: {
      teaCollectionId: collection.id,
      direction: 'OUTGOING',
      status: { in: [PaymentStatus.PROCESSING, PaymentStatus.SUCCESS] },
    },
  });
  if (existingPayment) {
    throw ApiError.conflict(
      existingPayment.status === PaymentStatus.SUCCESS
        ? 'This collection has already been paid'
        : 'A payment for this collection is already in progress',
    );
  }

  const farmerPhone = collection.farmer.farmerProfile?.mpesaPhone ?? collection.farmer.phone;
  const normalizedPhone = normalizeKenyanPhone(farmerPhone);

  let recipientRecord = await prisma.paymentRecipient.findUnique({
    where: { farmerId: collection.farmerId },
  });

  if (!recipientRecord) {
    const recipient = await paystack.createMobileMoneyRecipient({
      name: collection.farmer.name,
      phone: normalizedPhone,
    });
    recipientRecord = await prisma.paymentRecipient.create({
      data: {
        farmerId: collection.farmerId,
        recipientCode: recipient.recipient_code,
        accountName: collection.farmer.name,
        accountPhone: normalizedPhone,
      },
    });
  }

  const amount = collection.grossAmount;
  const reference = newReference('TL-PAY');

  const payment = await prisma.payment.create({
    data: {
      initiatorId: user.id,
      recipientUserId: collection.farmerId,
      teaCollectionId: collection.id,
      direction: 'OUTGOING',
      amount,
      currency: 'KES',
      method: 'MPESA',
      provider: 'PAYSTACK',
      providerReference: reference,
      purpose: `Farmer payout for collection ${collection.id}`,
      status: PaymentStatus.PROCESSING,
    },
  });

  try {
    const transfer = await paystack.initiateTransfer({
      amountKes: amount.toNumber(),
      recipientCode: recipientRecord.recipientCode,
      reference,
      reason: `TeaLink payout to ${collection.farmer.name}`,
    });

    await prisma.walletLedger.create({
      data: {
        userId: collection.buyerId,
        direction: 'DEBIT',
        amount,
        reference,
        description: `Payout to farmer ${collection.farmer.name}`,
      },
    });

    return { payment, transferCode: transfer.transfer_code };
  } catch (err) {
    await prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: PaymentStatus.FAILED,
        failureReason: err instanceof Error ? err.message : 'Transfer initiation failed',
      },
    });
    throw err;
  }
}

export async function getPayment(paymentId: string, user: AuthUser) {
  const payment = await prisma.payment.findUnique({
    where: { id: paymentId },
    include: {
      transactions: { orderBy: { receivedAt: 'desc' }, take: 10 },
      initiator: { select: { id: true, name: true, email: true } },
      recipientUser: { select: { id: true, name: true, email: true } },
      teaCollection: {
        select: {
          id: true,
          weightKg: true,
          pricePerKg: true,
          grossAmount: true,
          collectionDate: true,
          farmer: { select: { id: true, name: true } },
          buyer: { select: { id: true, name: true } },
        },
      },
    },
  });
  if (!payment) throw ApiError.notFound('Payment not found');
  if (
    user.role !== 'ADMIN' &&
    payment.initiatorId !== user.id &&
    payment.recipientUserId !== user.id
  ) {
    throw ApiError.forbidden('You do not have access to this payment');
  }
  return payment;
}

export async function verifyPayment(paymentId: string, user: AuthUser) {
  const payment = await getPayment(paymentId, user);
  const result = await paystack.verifyTransaction(payment.providerReference);

  if (result.status === 'success') {
    await markPaymentSucceeded(payment.id, `Verified via API: ${result.gateway_response}`);
  } else if (result.status === 'failed') {
    await markPaymentFailed(payment.id, result.gateway_response);
  }

  return getPayment(paymentId, user);
}

export async function retryPayment(paymentId: string, user: AuthUser) {
  const payment = await prisma.payment.findUnique({
    where: { id: paymentId },
    include: { teaCollection: true },
  });

  if (!payment) throw ApiError.notFound('Payment not found');
  if (payment.initiatorId !== user.id && user.role !== 'ADMIN') {
    throw ApiError.forbidden('Only the initiator can retry a payment');
  }
  if (payment.status !== PaymentStatus.FAILED) {
    throw ApiError.conflict('Only failed payments can be retried');
  }

  const newRef = newReference(payment.direction === 'INCOMING' ? 'TL-STK' : 'TL-PAY');

  const updated = await prisma.payment.update({
    where: { id: paymentId },
    data: {
      status: PaymentStatus.PENDING,
      providerReference: newRef,
      failureReason: null,
      completedAt: null,
    },
  });

  if (payment.direction === 'INCOMING') {
    try {
      const payer = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
      await paystack.chargeMpesa({
        email: payer.email,
        amountKes: payment.amount.toNumber(),
        phone: normalizeKenyanPhone(payer.phone),
        reference: newRef,
      });
      await prisma.payment.update({
        where: { id: paymentId },
        data: { status: PaymentStatus.PROCESSING },
      });
      return { payment: updated, message: 'Retry initiated. Customer should receive STK prompt.' };
    } catch (err) {
      await prisma.payment.update({
        where: { id: paymentId },
        data: {
          status: PaymentStatus.FAILED,
          failureReason: err instanceof Error ? err.message : 'Retry failed',
        },
      });
      throw err;
    }
  }

  if (payment.direction === 'OUTGOING' && payment.recipientUserId) {
    const recipient = await prisma.paymentRecipient.findUnique({
      where: { farmerId: payment.recipientUserId },
    });
    if (!recipient) throw ApiError.badRequest('No Paystack recipient configured for this farmer');

    try {
      await paystack.initiateTransfer({
        amountKes: payment.amount.toNumber(),
        recipientCode: recipient.recipientCode,
        reference: newRef,
        reason: `TeaLink retry payout`,
      });
      await prisma.payment.update({
        where: { id: paymentId },
        data: { status: PaymentStatus.PROCESSING },
      });
      return { payment: updated, message: 'Retry initiated. Transfer in progress.' };
    } catch (err) {
      await prisma.payment.update({
        where: { id: paymentId },
        data: {
          status: PaymentStatus.FAILED,
          failureReason: err instanceof Error ? err.message : 'Retry failed',
        },
      });
      throw err;
    }
  }

  return { payment: updated, message: 'Payment reset to PENDING. Manual retry required.' };
}

export async function getReceipt(paymentId: string, user: AuthUser) {
  const payment = await prisma.payment.findUnique({
    where: { id: paymentId },
    include: {
      initiator: { select: { id: true, name: true, email: true, phone: true } },
      recipientUser: { select: { id: true, name: true, email: true, phone: true } },
      teaCollection: {
        select: {
          weightKg: true,
          pricePerKg: true,
          grossAmount: true,
          collectionDate: true,
          farmer: { select: { name: true } },
          buyer: { select: { name: true } },
        },
      },
    },
  });

  if (!payment) throw ApiError.notFound('Payment not found');
  if (payment.status !== PaymentStatus.SUCCESS) {
    throw ApiError.badRequest('Receipts are only available for successful payments');
  }
  if (
    user.role !== 'ADMIN' &&
    payment.initiatorId !== user.id &&
    payment.recipientUserId !== user.id
  ) {
    throw ApiError.forbidden('You do not have access to this receipt');
  }

  return {
    receiptNumber: `RCP-${payment.providerReference}`,
    reference: payment.providerReference,
    date: payment.completedAt ?? payment.initiatedAt,
    type: payment.direction,
    amount: payment.amount.toNumber(),
    currency: payment.currency,
    from: payment.direction === 'OUTGOING'
      ? { name: payment.initiator.name, email: payment.initiator.email, phone: payment.initiator.phone }
      : { name: payment.recipientUser?.name ?? 'TeaLink', email: payment.recipientUser?.email },
    to: payment.direction === 'OUTGOING'
      ? { name: payment.recipientUser?.name, email: payment.recipientUser?.email, phone: payment.recipientUser?.phone }
      : { name: payment.initiator.name, email: payment.initiator.email },
    collection: payment.teaCollection
      ? {
          weightKg: payment.teaCollection.weightKg.toNumber(),
          pricePerKg: payment.teaCollection.pricePerKg.toNumber(),
          total: payment.teaCollection.grossAmount.toNumber(),
          date: payment.teaCollection.collectionDate,
          farmer: payment.teaCollection.farmer?.name,
          buyer: payment.teaCollection.buyer?.name,
        }
      : null,
    provider: 'Paystack',
    method: 'M-PESA',
    status: 'PAID',
  };
}

export async function listPayments(user: AuthUser, query: ListPaymentsQuery) {
  const where: Prisma.PaymentWhereInput = {
    ...(user.role !== 'ADMIN'
      ? { OR: [{ initiatorId: user.id }, { recipientUserId: user.id }] }
      : {}),
    ...(query.status && { status: query.status }),
    ...(query.direction && { direction: query.direction }),
    ...(query.from || query.to
      ? {
          initiatedAt: {
            ...(query.from && { gte: query.from }),
            ...(query.to && { lte: query.to }),
          },
        }
      : {}),
  };

  const [items, total] = await Promise.all([
    prisma.payment.findMany({
      where,
      orderBy: { initiatedAt: 'desc' },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
      include: {
        recipientUser: { select: { id: true, name: true } },
        initiator: { select: { id: true, name: true } },
      },
    }),
    prisma.payment.count({ where }),
  ]);

  const statusCounts = await prisma.payment.groupBy({
    by: ['status'],
    where: user.role !== 'ADMIN'
      ? { OR: [{ initiatorId: user.id }, { recipientUserId: user.id }] }
      : {},
    _count: true,
    _sum: { amount: true },
  });

  return {
    items,
    summary: {
      total: total,
      byStatus: statusCounts.map((s) => ({
        status: s.status,
        count: s._count,
        totalAmount: s._sum.amount?.toNumber() ?? 0,
      })),
    },
    pagination: { page: query.page, limit: query.limit, total, pages: Math.ceil(total / query.limit) },
  };
}

async function markPaymentSucceeded(paymentId: string, reason: string) {
  const payment = await prisma.payment.findUnique({ where: { id: paymentId } });
  if (!payment || payment.status === PaymentStatus.SUCCESS) return;

  await prisma.payment.update({
    where: { id: paymentId },
    data: { status: PaymentStatus.SUCCESS, completedAt: new Date(), failureReason: null },
  });

  if (payment.direction === 'INCOMING' && payment.teaCollectionId) {
    await prisma.teaCollection.update({
      where: { id: payment.teaCollectionId },
      data: { paymentStatus: PaymentStatus.SUCCESS },
    });
  }

  if (payment.direction === 'OUTGOING' && payment.recipientUserId && payment.teaCollectionId) {
    await prisma.teaCollection.update({
      where: { id: payment.teaCollectionId },
      data: { paymentStatus: PaymentStatus.SUCCESS },
    });
    await prisma.walletLedger.create({
      data: {
        userId: payment.recipientUserId,
        direction: 'CREDIT',
        amount: payment.amount,
        reference: payment.providerReference,
        description: 'Farmer payout received',
      },
    });
    await notify(
      payment.recipientUserId,
      'Payment received',
      `KSh ${payment.amount} has been sent to your M-PESA via Paystack. Reference: ${payment.providerReference}`,
      'PAYMENT_SUCCESS',
    );
    await notify(
      payment.initiatorId,
      'Payment successful',
      `KSh ${payment.amount} was sent successfully via Paystack. Reference: ${payment.providerReference}`,
      'PAYMENT_SUCCESS',
    );
  }
}

async function markPaymentFailed(paymentId: string, reason: string) {
  const payment = await prisma.payment.findUnique({ where: { id: paymentId } });
  if (!payment || payment.status === PaymentStatus.SUCCESS) return;

  await prisma.payment.update({
    where: { id: paymentId },
    data: { status: PaymentStatus.FAILED, failureReason: reason },
  });

  if (payment.direction === 'OUTGOING') {
    await notify(
      payment.initiatorId,
      'Payment failed',
      `Payout of KSh ${payment.amount} via Paystack failed: ${reason}. Reference: ${payment.providerReference}. You can retry this payment.`,
      'PAYMENT_FAILED',
    );
  }
}

export async function handleWebhook(rawBody: Buffer, signature: string | undefined) {
  if (!paystack.verifyWebhookSignature(rawBody, signature)) {
    throw ApiError.unauthorized('Invalid webhook signature');
  }

  const event = JSON.parse(rawBody.toString('utf8')) as {
    event: string;
    data: { reference?: string; gateway_response?: string; status?: string };
  };

  const reference = event.data?.reference;
  if (!reference) return { handled: false };

  const payment = await prisma.payment.findUnique({ where: { providerReference: reference } });
  if (!payment) return { handled: false };

  await prisma.paymentTransaction.create({
    data: {
      paymentId: payment.id,
      eventType: event.event,
      providerReference: reference,
      payload: event as unknown as Prisma.InputJsonValue,
    },
  });

  switch (event.event) {
    case 'charge.success':
    case 'transfer.success':
      await markPaymentSucceeded(payment.id, event.data.gateway_response ?? 'Webhook success');
      break;
    case 'charge.failed':
    case 'transfer.failed':
    case 'transfer.reversed':
      await markPaymentFailed(
        payment.id,
        event.data.gateway_response ?? event.data.status ?? 'Webhook failure',
      );
      break;
  }

  return { handled: true };
}
