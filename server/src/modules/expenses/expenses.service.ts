import { Prisma } from '../../generated/prisma/client.js';
import { prisma } from '../../lib/prisma.js';
import { ApiError } from '../../lib/api-error.js';
import type { CreateExpenseInput, ListExpensesQuery } from './expenses.schemas.js';

export async function create(userId: string, input: CreateExpenseInput) {
  return prisma.expense.create({
    data: {
      userId,
      category: input.category,
      amount: input.amount,
      description: input.description,
      incurredOn: input.incurredOn ?? new Date(),
    },
  });
}

export async function list(userId: string, query: ListExpensesQuery) {
  const where: Prisma.ExpenseWhereInput = {
    userId,
    ...(query.category && { category: query.category }),
    ...(query.from || query.to
      ? {
          incurredOn: {
            ...(query.from && { gte: query.from }),
            ...(query.to && { lte: query.to }),
          },
        }
      : {}),
  };

  const [items, total] = await Promise.all([
    prisma.expense.findMany({
      where,
      orderBy: { incurredOn: 'desc' },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
    prisma.expense.count({ where }),
  ]);

  const totals = await prisma.expense.aggregate({
    where,
    _sum: { amount: true },
  });

  const byCategory = await prisma.expense.groupBy({
    by: ['category'],
    where,
    _sum: { amount: true },
    _count: true,
  });

  return {
    items,
    totals: {
      amount: totals._sum.amount?.toNumber() ?? 0,
      count: total,
    },
    byCategory: byCategory.map((c) => ({
      category: c.category,
      count: c._count,
      totalAmount: c._sum.amount?.toNumber() ?? 0,
    })),
    pagination: { page: query.page, limit: query.limit, total, pages: Math.ceil(total / query.limit) },
  };
}

export async function remove(userId: string, expenseId: string) {
  const expense = await prisma.expense.findUnique({ where: { id: expenseId } });
  if (!expense) throw ApiError.notFound('Expense not found');
  if (expense.userId !== userId) throw ApiError.forbidden('Not your expense');
  await prisma.expense.delete({ where: { id: expenseId } });
}
