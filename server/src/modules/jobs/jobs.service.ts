import { JobStatus, Prisma } from '../../generated/prisma/client.js';
import { prisma } from '../../lib/prisma.js';
import { ApiError } from '../../lib/api-error.js';
import type { CreateJobInput, ListJobsQuery } from './jobs.schemas.js';

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

import { createNotification } from '../notifications/notifications.service.js';

const notify = (userId: string, title: string, body: string, type: string) =>
  createNotification({ userId, title, body, type });

export async function createJob(userId: string, input: CreateJobInput) {
  return prisma.pluckingJob.create({
    data: {
      farmerId: userId,
      ...input,
      estimatedKg: input.estimatedKg ?? null,
    },
  });
}

export async function getJob(jobId: string) {
  const job = await prisma.pluckingJob.findUnique({
    where: { id: jobId },
    include: {
      farmer: { select: { id: true, name: true, phone: true } },
      buyer: { select: { id: true, name: true, phone: true } },
      applications: {
        include: {
          plucker: {
            select: {
              id: true,
              name: true,
              phone: true,
              pluckerProfile: { select: { experienceYears: true, dailyCapacityKg: true, rating: true } },
            },
          },
        },
        orderBy: { appliedAt: 'desc' },
      },
    },
  });
  if (!job) throw ApiError.notFound('Job not found');
  return job;
}

export async function listJobs(userId: string, userRole: string, query: ListJobsQuery) {
  const where: Prisma.PluckingJobWhereInput = {
    ...(userRole === 'PLUCKER'
      ? { status: JobStatus.OPEN }
      : userRole === 'FARMER'
        ? { farmerId: userId }
        : userRole === 'BUYER'
          ? { buyerId: userId }
          : {}),
    ...(query.status && { status: query.status }),
    ...(query.search && {
      OR: [
        { title: { contains: query.search, mode: 'insensitive' } },
        { farmName: { contains: query.search, mode: 'insensitive' } },
        { location: { contains: query.search, mode: 'insensitive' } },
      ],
    }),
  };

  const jobs = await prisma.pluckingJob.findMany({
    where,
    include: {
      farmer: { select: { id: true, name: true } },
      applications: { select: { id: true, status: true } },
    },
    orderBy: { expectedDate: 'asc' },
    skip: (query.page - 1) * query.limit,
    take: query.limit,
  });

  const total = await prisma.pluckingJob.count({ where });

  const items = jobs.map((j) => {
    let distanceKm: number | null = null;
    if (query.lat !== undefined && query.lng !== undefined && j.latitude && j.longitude) {
      distanceKm = Math.round(haversineKm(query.lat, query.lng, j.latitude, j.longitude) * 10) / 10;
    }
    if (query.radiusKm && distanceKm !== null && distanceKm > query.radiusKm) return null;
    return {
      ...j,
      distanceKm,
      applicationCount: j.applications.length,
      acceptedCount: j.applications.filter((a) => a.status === 'ACCEPTED').length,
    };
  }).filter(Boolean);

  return {
    items,
    pagination: { page: query.page, limit: query.limit, total, pages: Math.ceil(total / query.limit) },
  };
}

export async function updateJobStatus(jobId: string, userId: string, userRole: string, status: JobStatus) {
  const job = await prisma.pluckingJob.findUnique({ where: { id: jobId } });
  if (!job) throw ApiError.notFound('Job not found');
  if (job.farmerId !== userId && userRole !== 'ADMIN') {
    throw ApiError.forbidden('Only the job poster can update status');
  }

  const updated = await prisma.pluckingJob.update({ where: { id: jobId }, data: { status } });

  if (status === 'CANCELLED') {
    const acceptedApps = await prisma.jobApplication.findMany({
      where: { jobId, status: 'ACCEPTED' },
    });
    for (const app of acceptedApps) {
      await prisma.jobApplication.update({
        where: { id: app.id },
        data: { status: 'REJECTED' },
      });
      await notify(
        app.pluckerId,
        'Job cancelled',
        `The plucking job "${job.title}" has been cancelled.`,
        'JOB_CANCELLED',
      );
    }
  }

  return updated;
}

export async function applyToJob(jobId: string, pluckerId: string, message?: string) {
  const job = await prisma.pluckingJob.findUnique({ where: { id: jobId } });
  if (!job) throw ApiError.notFound('Job not found');
  if (job.status !== JobStatus.OPEN) throw ApiError.conflict('Job is no longer open');

  const existing = await prisma.jobApplication.findUnique({
    where: { jobId_pluckerId: { jobId, pluckerId } },
  });
  if (existing) throw ApiError.conflict('You have already applied to this job');

  const application = await prisma.jobApplication.create({
    data: { jobId, pluckerId, message },
  });

  await notify(
    job.farmerId,
    'New application',
    `A plucker has applied to your job "${job.title}".`,
    'JOB_APPLICATION',
  );

  return application;
}

export async function decideApplication(applicationId: string, userId: string, userRole: string, status: 'ACCEPTED' | 'REJECTED') {
  const application = await prisma.jobApplication.findUnique({
    where: { id: applicationId },
    include: { job: true },
  });
  if (!application) throw ApiError.notFound('Application not found');
  if (application.job.farmerId !== userId && userRole !== 'ADMIN') {
    throw ApiError.forbidden('Only the job poster can decide applications');
  }
  if (application.status !== 'PENDING') {
    throw ApiError.conflict('Application has already been decided');
  }

  const updated = await prisma.jobApplication.update({
    where: { id: applicationId },
    data: { status, decidedAt: new Date() },
  });

  await notify(
    application.pluckerId,
    status === 'ACCEPTED' ? 'Application accepted' : 'Application declined',
    `Your application for "${application.job.title}" has been ${status.toLowerCase()}.`,
    status === 'ACCEPTED' ? 'JOB_ACCEPTED' : 'JOB_DECLINED',
  );

  if (status === 'ACCEPTED') {
    const acceptedCount = await prisma.jobApplication.count({
      where: { jobId: application.jobId, status: 'ACCEPTED' },
    });
    if (acceptedCount >= application.job.workersNeeded) {
      await prisma.pluckingJob.update({
        where: { id: application.jobId },
        data: { status: JobStatus.IN_PROGRESS },
      });
    }
  }

  return updated;
}

export async function completeJob(jobId: string, userId: string) {
  const job = await prisma.pluckingJob.findUnique({ where: { id: jobId } });
  if (!job) throw ApiError.notFound('Job not found');
  if (job.farmerId !== userId) throw ApiError.forbidden('Only the job poster can complete jobs');
  if (job.status !== JobStatus.IN_PROGRESS) throw ApiError.conflict('Job is not in progress');

  const updated = await prisma.pluckingJob.update({
    where: { id: jobId },
    data: { status: JobStatus.COMPLETED },
  });

  const acceptedApps = await prisma.jobApplication.findMany({
    where: { jobId, status: 'ACCEPTED' },
  });
  for (const app of acceptedApps) {
    await prisma.jobApplication.update({
      where: { id: app.id },
      data: { status: 'COMPLETED' },
    });
  }

  for (const app of acceptedApps) {
    await notify(
      app.pluckerId,
      'Job completed',
      `The plucking job "${job.title}" has been marked as completed. Well done!`,
      'JOB_COMPLETED',
    );
  }

  return updated;
}

export async function getMyApplications(pluckerId: string) {
  return prisma.jobApplication.findMany({
    where: { pluckerId },
    include: {
      job: {
        include: {
          farmer: { select: { id: true, name: true, phone: true } },
        },
      },
    },
    orderBy: { appliedAt: 'desc' },
  });
}
