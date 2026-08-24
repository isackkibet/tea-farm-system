import crypto from 'crypto';
import { PaymentStatus, Prisma } from '../../generated/prisma/client.js';
import { prisma } from '../../lib/prisma.js';
import { ApiError } from '../../lib/api-error.js';
import { normalizeKenyanPhone } from '../../utils/phone.js';
import * as paystack from './paystack.client.js';
import type { StkPushInput } from './payments.schemas.js';

type AuthUser = { id: string; role: string };

function newReference(prefix: string) {
  return `${prefix}-${Date.now()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
}

function toKes(amount: DecimalSource) {
  return new Prisma.Decimal(amount);
}

type DecimalSource = Prisma.Decimal | number | string;

async function notify(userId: string, title: string, body: string, type: string) {
  await prisma.notification.create({ data: { userId, title, body, type } });
}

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
      amount: toKes(input.amount),
      currency: 'KES',
      method: 'MPESA',
      provider: 'PAYSTACK',
      providerReference: reference,
      purpose: input.purpose ?? 'M-PESA STK Push payment',
      status: PaymentStatus.PENDING,
    },
  });

  try {
    const charge = await paystack.chargeMpesa({
      email: (await prisma.user.findUniqueOrThrow({ where: { id: user.id } })).email,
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
    include: { transactions: { orderBy: { receivedAt: 'desc' }, take: 10 } },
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

  return prisma.payment.findUniqueOrThrow({
    where: { id: payment.id },
    include: { transactions: { orderBy: { receivedAt: 'desc' }, take: 10 } },
  });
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
      `KSh ${payment.amount} has been sent to your M-PESA. Reference: ${payment.providerReference}`,
      'PAYMENT_SUCCESS',
    );
    await notify(
      payment.initiatorId,
      'Payment successful',
      `KSh ${payment.amount} was sent successfully. Reference: ${payment.providerReference}`,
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
      `Payout of KSh ${payment.amount} failed: ${reason}. Reference: ${payment.providerReference}`,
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

export async function listPayments(user: AuthUser) {
  const where =
    user.role === 'ADMIN'
      ? {}
      : {
          OR: [{ initiatorId: user.id }, { recipientUserId: user.id }],
        };

  return prisma.payment.findMany({
    where,
    orderBy: { initiatedAt: 'desc' },
    take: 100,
    include: {
      recipientUser: { select: { id: true, name: true } },
      initiator: { select: { id: true, name: true } },
    },
  });
}
