import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable, map } from 'rxjs';

@Injectable()
export class ResponseInterceptor implements NestInterceptor {
  intercept(_context: ExecutionContext, next: CallHandler): Observable<any> {
    return next.handle().pipe(
      map((payload) => {
        if (payload === undefined) {
          return undefined;
        }
        if (payload && typeof payload === 'object' && 'success' in payload) {
          return payload;
        }
        if (payload && typeof payload === 'object' && 'items' in payload && 'meta' in payload) {
          const { items, meta, ...rest } = payload;
          return {
            success: true,
            data: items,
            meta,
            ...(Object.keys(rest).length ? rest : {}),
            timestamp: new Date().toISOString(),
          };
        }
        return {
          success: true,
          data: payload,
          timestamp: new Date().toISOString(),
        };
      }),
    );
  }
}
