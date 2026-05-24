import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common'
import { Observable } from 'rxjs'
import { map } from 'rxjs/operators'

@Injectable()
export class ResponseInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    return next.handle().pipe(
      map((data) => {
        // If the handler already returns the envelope shape, pass through
        if (data && typeof data === 'object' && 'success' in data) {
          return data
        }
        return {
          success: true,
          data,
          timestamp: new Date().toISOString(),
        }
      }),
    )
  }
}
