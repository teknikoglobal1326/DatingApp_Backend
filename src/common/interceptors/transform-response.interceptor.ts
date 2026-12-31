import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Request } from 'express';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import {
  SuccessResponseEnvelope,
  successResponse,
} from '../utils/api-response';

@Injectable()
export class TransformResponseInterceptor implements NestInterceptor {
  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<SuccessResponseEnvelope<unknown>> {
    const req = context.switchToHttp().getRequest<Request & { id?: string }>();
    const requestId = req.id ?? null;

    return next.handle().pipe(
      map((payload: unknown) => {
        if (
          payload &&
          typeof payload === 'object' &&
          'success' in payload &&
          (payload as { success: unknown }).success === true
        ) {
          return {
            ...(payload as SuccessResponseEnvelope<unknown>),
            requestId,
          };
        }
        return {
          ...successResponse(payload),
          requestId,
        };
      }),
    );
  }
}
