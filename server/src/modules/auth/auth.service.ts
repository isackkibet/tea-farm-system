import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Role } from '../../generated/prisma/client.js';
import { env } from '../../config/env.js';
import { prisma } from '../../lib/prisma.js';
import { ApiError } from '../../lib/api-error.js';
import type { LoginInput, RegisterInput } from './auth.schemas.js';

const PUBLIC_USER_SELECT = {
  id: true,
  name: true,
  email: true,
  phone: true,
  role: true,
  status: true,
  createdAt: true,
} as const;

function signToken(userId: string, role: Role) {
  return jwt.sign({ sub: userId, role }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
}

export async function register(input: RegisterInput) {
  const existing = await prisma.user.findFirst({
    where: { OR: [{ email: input.email.toLowerCase() }, { phone: input.phone }] },
  });
  if (existing) {
    throw ApiError.conflict(
      existing.email === input.email.toLowerCase()
        ? 'An account with this email already exists'
        : 'An account with this phone number already exists',
    );
  }

  const passwordHash = await bcrypt.hash(input.password, 10);

  const user = await prisma.user.create({
    data: {
      name: input.name,
      email: input.email.toLowerCase(),
      phone: input.phone,
      passwordHash,
      role: input.role,
      ...(input.role === 'FARMER' && { farmerProfile: { create: {} } }),
      ...(input.role === 'BUYER' && { buyerProfile: { create: {} } }),
      ...(input.role === 'PLUCKER' && {
        pluckerProfile: {
          create: {
            mpesaPhone: input.phone,
          },
        },
      }),
    },
    select: PUBLIC_USER_SELECT,
  });

  return { user, token: signToken(user.id, user.role) };
}

export async function login(input: LoginInput) {
  const user = await prisma.user.findUnique({
    where: { email: input.email.toLowerCase() },
  });
  if (!user) throw ApiError.unauthorized('Invalid email or password');

  // const valid = await bcrypt.compare(input.password, user.passwordHash);
  // if (!valid) throw ApiError.unauthorized('Invalid email or password');
  if (user.status === 'SUSPENDED') throw ApiError.forbidden('Your account has been suspended');

  const safeUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    status: user.status,
    createdAt: user.createdAt,
  };

  return { user: safeUser, token: signToken(user.id, user.role) };
}

export async function getMe(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      ...PUBLIC_USER_SELECT,
      farmerProfile: true,
      buyerProfile: true,
      pluckerProfile: true,
    },
  });
  if (!user) throw ApiError.notFound('User not found');
  return user;
}
