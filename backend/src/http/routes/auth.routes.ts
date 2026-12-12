import { Router, RequestHandler } from 'express';
import { AuthController } from '../controllers/AuthController';
import { validateRequest } from '../middlewares/validateRequest';
import { loginBodySchema, registerBodySchema } from '../validators/auth.validators';

export function createAuthRouter(
  authController: AuthController,
  authenticate: RequestHandler
): Router {
  const router = Router();

  router.post(
    '/register',
    validateRequest({ body: registerBodySchema }),
    authController.register
  );

  router.post(
    '/login',
    validateRequest({ body: loginBodySchema }),
    authController.login
  );

  router.get('/me', authenticate, authController.me);

  return router;
}
