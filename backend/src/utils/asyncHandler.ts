import type { NextFunction, Request, RequestHandler, Response } from 'express';

/**
 * Wraps sync or async Express route handlers so thrown/rejected errors pass to errorHandler.
 */
export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<void> | void
): RequestHandler {
  return (req: Request, res: Response, next: NextFunction): void => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
