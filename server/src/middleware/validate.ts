import type { NextFunction, Request, Response } from 'express';
import type { AnyZodObject } from 'zod';

declare global {
  namespace Express {
    interface ResponseLocals {
      validated?: Partial<Record<'body' | 'query' | 'params', Record<string, unknown>>>;
    }
  }
}

export function validate(schema: AnyZodObject, source: 'body' | 'query' | 'params' = 'body') {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) return next(result.error);
    res.locals.validated ??= {};
    res.locals.validated[source] = result.data;
    if (source === 'body') {
      req.body = result.data;
    }
    next();
  };
}
