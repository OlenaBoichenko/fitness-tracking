import { Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';

export class AppError extends Error {
  statusCode: number;
  isOperational: boolean;
  correlationId?: string;

  constructor(message: string, statusCode: number = 500) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
    this.correlationId = uuidv4();
    Error.captureStackTrace(this, this.constructor);
  }
}

export const errorHandler = (
  err: Error | AppError,
  req: Request,
  res: Response,
  _next: NextFunction
) => {
  const correlationId = (err as AppError).correlationId || uuidv4();

  console.error(`[${correlationId}] Error:`, {
    message: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method,
    timestamp: new Date().toISOString()
  });

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: err.message,
      correlationId
    });
  }

  // Handle Prisma errors
  if (err.name === 'PrismaClientKnownRequestError') {
    return res.status(400).json({
      error: 'Database operation failed',
      correlationId
    });
  }

  // Handle validation errors
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      error: err.message,
      correlationId
    });
  }

  // Generic error
  res.status(500).json({
    error: 'Internal server error',
    correlationId
  });
};
