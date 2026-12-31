export interface SuccessResponseEnvelope<T> {
  success: true;
  message: string;
  data: T;
  meta?: Record<string, unknown>;
  requestId?: string | null;
  timestamp: string;
}

/**
 * Reusable success response builder for API endpoints.
 */
export function successResponse<T>(
  data: T,
  message = 'Success',
  meta?: Record<string, unknown>,
): SuccessResponseEnvelope<T> {
  return {
    success: true,
    message,
    data,
    ...(meta ? { meta } : {}),
    timestamp: new Date().toISOString(),
  };
}
