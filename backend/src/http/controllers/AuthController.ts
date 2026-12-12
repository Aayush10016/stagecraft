import { Request, Response, NextFunction } from 'express';
import { UnauthorizedError } from '../../domain/errors/AppError';
import { AuthService } from '../../services/AuthService';
import { AuthenticatedRequest } from '../types/AuthenticatedRequest';

export class AuthController {
  constructor(private readonly authService: AuthService) {}

  register = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const result = await this.authService.register(req.body);
      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  };

  login = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const result = await this.authService.login(req.body);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  me = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const authenticatedReq = req as AuthenticatedRequest;
      if (!authenticatedReq.user) {
        throw new UnauthorizedError('Authentication required', 'UNAUTHORIZED');
      }

      const user = await this.authService.getCurrentUser(authenticatedReq.user.id);
      res.status(200).json({ user });
    } catch (error) {
      next(error);
    }
  };
}
