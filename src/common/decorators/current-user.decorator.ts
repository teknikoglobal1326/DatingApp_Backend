import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { AuthAudience } from '../constants/error-codes';

export interface AuthenticatedUser {
  sub: string;
  audience: AuthAudience;
  email?: string;
  phone?: string;
  name?: string;
  roleId?: string;
  roleName?: string;
  agencyId?: string;
  permissions: string[];
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthenticatedUser => {
    const req = ctx.switchToHttp().getRequest<{ user: AuthenticatedUser }>();
    return req.user;
  },
);
