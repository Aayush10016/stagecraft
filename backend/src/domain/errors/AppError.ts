export interface ErrorDetail {
  field?: string;
  message: string;
}

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details: ErrorDetail[];

  constructor(
    statusCode: number,
    code: string,
    message: string,
    details: ErrorDetail[] = []
  ) {
    super(message);
    this.name = new.target.name;
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class ValidationError extends AppError {
  constructor(
    message = 'Validation failed',
    details: ErrorDetail[] = [],
    code = 'VALIDATION_ERROR'
  ) {
    super(400, code, message, details);
  }
}

export class UnauthorizedError extends AppError {
  constructor(
    message = 'Authentication required',
    code = 'UNAUTHORIZED',
    details: ErrorDetail[] = []
  ) {
    super(401, code, message, details);
  }
}

export class ForbiddenError extends AppError {
  constructor(
    message = 'You do not have permission to perform this action',
    code = 'FORBIDDEN',
    details: ErrorDetail[] = []
  ) {
    super(403, code, message, details);
  }
}

export class NotFoundError extends AppError {
  constructor(
    message = 'Requested resource was not found',
    code = 'NOT_FOUND',
    details: ErrorDetail[] = []
  ) {
    super(404, code, message, details);
  }
}

export class ConflictError extends AppError {
  constructor(
    message = 'Resource conflict',
    code = 'CONFLICT',
    details: ErrorDetail[] = []
  ) {
    super(409, code, message, details);
  }
}
