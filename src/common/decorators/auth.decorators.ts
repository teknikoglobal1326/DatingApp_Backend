import { SetMetadata } from '@nestjs/common';
import { AuthAudience } from '../constants/error-codes';

export const PERMISSIONS_KEY = 'required_permissions';
export const AUDIENCE_KEY = 'required_audience';

export const RequirePermissions = (...permissions: string[]) =>
  SetMetadata(PERMISSIONS_KEY, permissions);

export const RequireAudience = (...audiences: AuthAudience[]) =>
  SetMetadata(AUDIENCE_KEY, audiences);
