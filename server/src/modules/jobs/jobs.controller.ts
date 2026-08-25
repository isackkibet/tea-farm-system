import type { Request, Response, NextFunction } from 'express';
import * as service from './jobs.service.js';

export async function createJob(req: Request, res: Response, next: NextFunction) {
  try {
    const job = await service.createJob(req.user!.id, req.body);
    res.status(201).json({ job });
  } catch (err) {
    next(err);
  }
}

export async function getJob(req: Request, res: Response, next: NextFunction) {
  try {
    const job = await service.getJob(String(req.params.id));
    res.json({ job });
  } catch (err) {
    next(err);
  }
}

export async function listJobs(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await service.listJobs(req.user!.id, req.user!.role, res.locals.validated!.query as never);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function updateJobStatus(req: Request, res: Response, next: NextFunction) {
  try {
    const job = await service.updateJobStatus(String(req.params.id), req.user!.id, req.user!.role, req.body.status);
    res.json({ job });
  } catch (err) {
    next(err);
  }
}

export async function applyToJob(req: Request, res: Response, next: NextFunction) {
  try {
    const application = await service.applyToJob(String(req.params.id), req.user!.id, req.body.message);
    res.status(201).json({ application });
  } catch (err) {
    next(err);
  }
}

export async function decideApplication(req: Request, res: Response, next: NextFunction) {
  try {
    const application = await service.decideApplication(
      String(req.params.appId),
      req.user!.id,
      req.user!.role,
      req.body.status,
    );
    res.json({ application });
  } catch (err) {
    next(err);
  }
}

export async function completeJob(req: Request, res: Response, next: NextFunction) {
  try {
    const job = await service.completeJob(String(req.params.id), req.user!.id);
    res.json({ job });
  } catch (err) {
    next(err);
  }
}

export async function myApplications(req: Request, res: Response, next: NextFunction) {
  try {
    const applications = await service.getMyApplications(req.user!.id);
    res.json({ applications });
  } catch (err) {
    next(err);
  }
}
