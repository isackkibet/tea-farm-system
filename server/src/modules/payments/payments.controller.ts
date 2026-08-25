import type { Request, Response, NextFunction } from 'express';
import * as service from './payments.service.js';

export async function stkPush(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await service.initiateStkPush(req.user!, req.body);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}

export async function payFarmer(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await service.payFarmer(req.user!, req.body.teaCollectionId);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}

export async function getPayment(req: Request, res: Response, next: NextFunction) {
  try {
    const payment = await service.getPayment(String(req.params.id), req.user!);
    res.json({ payment });
  } catch (err) {
    next(err);
  }
}

export async function verifyPayment(req: Request, res: Response, next: NextFunction) {
  try {
    const payment = await service.verifyPayment(String(req.params.id), req.user!);
    res.json({ payment });
  } catch (err) {
    next(err);
  }
}

export async function retryPayment(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await service.retryPayment(String(req.params.id), req.user!);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function getReceipt(req: Request, res: Response, next: NextFunction) {
  try {
    const receipt = await service.getReceipt(String(req.params.id), req.user!);
    res.json({ receipt });
  } catch (err) {
    next(err);
  }
}

export async function listPayments(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await service.listPayments(req.user!, res.locals.validated!.query as never);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function webhook(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await service.handleWebhook(
      req.body as Buffer,
      req.headers['x-paystack-signature'] as string | undefined,
    );
    res.json(result);
  } catch (err) {
    next(err);
  }
}
