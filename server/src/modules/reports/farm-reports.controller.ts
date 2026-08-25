import { Request, Response } from 'express';
import * as farmReportsService from './farm-reports.service.js';

async function generateReport(res: Response, filename: string, contentType: string, generator: () => Promise<string>) {
  try {
    const data = await generator();
    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    return res.send(data);
  } catch (error: any) {
    if (error?.message?.includes('Access denied')) {
      return res.status(403).json({ error: error.message });
    }
    console.error('Report generation error:', error);
    return res.status(500).json({ error: 'Failed to generate report' });
  }
}

export async function production(req: Request, res: Response) {
  const userId = (req as any).user?.id ?? (req as any).userId;
  const { farmId } = req.query;
  if (!farmId) return res.status(400).json({ error: 'farmId required' });
  const date = new Date().toISOString().slice(0, 10);
  return generateReport(res, `production-${date}.csv`, 'text/csv', () =>
    farmReportsService.productionReport(userId, farmId as string, req.query));
}

export async function attendance(req: Request, res: Response) {
  const userId = (req as any).user?.id ?? (req as any).userId;
  const { farmId } = req.query;
  if (!farmId) return res.status(400).json({ error: 'farmId required' });
  const date = new Date().toISOString().slice(0, 10);
  return generateReport(res, `attendance-${date}.csv`, 'text/csv', () =>
    farmReportsService.attendanceReport(userId, farmId as string, req.query));
}

export async function workers(req: Request, res: Response) {
  const userId = (req as any).user?.id ?? (req as any).userId;
  const { farmId } = req.query;
  if (!farmId) return res.status(400).json({ error: 'farmId required' });
  const date = new Date().toISOString().slice(0, 10);
  return generateReport(res, `workers-${date}.csv`, 'text/csv', () =>
    farmReportsService.workerReport(userId, farmId as string, req.query));
}

export async function expenses(req: Request, res: Response) {
  const userId = (req as any).user?.id ?? (req as any).userId;
  const { farmId } = req.query;
  if (!farmId) return res.status(400).json({ error: 'farmId required' });
  const date = new Date().toISOString().slice(0, 10);
  return generateReport(res, `expenses-${date}.csv`, 'text/csv', () =>
    farmReportsService.expenseReport(userId, farmId as string, req.query));
}

export async function fullReport(req: Request, res: Response) {
  const userId = (req as any).user?.id ?? (req as any).userId;
  const { farmId } = req.query;
  if (!farmId) return res.status(400).json({ error: 'farmId required' });
  const date = new Date().toISOString().slice(0, 10);
  return generateReport(res, `farm-report-${date}.txt`, 'text/plain', () =>
    farmReportsService.fullReport(userId, farmId as string, req.query));
}
