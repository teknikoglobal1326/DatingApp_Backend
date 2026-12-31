import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { AuthenticatedUser } from '../decorators/current-user.decorator';

@Injectable()
export class AgencyScopeGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context
      .switchToHttp()
      .getRequest<{ user?: AuthenticatedUser; agencyId?: string }>();

    if (!req.user || req.user.audience !== 'agency' || !req.user.agencyId) {
      throw new ForbiddenException('Valid agency scope is required');
    }

    req.agencyId = req.user.agencyId;
    return true;
  }
}
