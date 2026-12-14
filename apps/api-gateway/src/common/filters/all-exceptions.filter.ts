import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Response } from 'express';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let message: string | string[] = 'Terjadi kesalahan pada server';
    let error = 'Internal Server Error';

    if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      const res = exception.getResponse();
      if (typeof res === 'string') {
        message = res;
      } else if (typeof res === 'object' && res !== null) {
        const body = res as Record<string, any>;
        message = body.message || exception.message;
        error = body.error || exception.name;
      }
    } else if (this.isRpcErrorObject(exception)) {
      statusCode = exception.statusCode || HttpStatus.INTERNAL_SERVER_ERROR;
      message = exception.message || 'Gagal memproses permintaan ke layanan';
      error = exception.error || 'Service Error';
    } else if (exception instanceof Error) {
      if ((exception as any).code === 'LIMIT_FILE_SIZE') {
        statusCode = HttpStatus.BAD_REQUEST;
        message = `Ukuran file maksimal ${process.env.MAX_FILE_SIZE_MB || 5} MB`;
        error = 'Bad Request';
      } else if (exception.name === 'TimeoutError') {
        statusCode = HttpStatus.GATEWAY_TIMEOUT;
        message = 'Layanan tidak merespons tepat waktu';
        error = 'Gateway Timeout';
      } else {
        this.logger.error(exception.message, exception.stack);
      }
    }

    response.status(statusCode).json({
      success: false,
      statusCode,
      error,
      message,
      timestamp: new Date().toISOString(),
    });
  }

  private isRpcErrorObject(
    err: unknown,
  ): err is { statusCode?: number; message?: string; error?: string } {
    return (
      typeof err === 'object' &&
      err !== null &&
      ('statusCode' in err || 'message' in err) &&
      !(err instanceof Error)
    );
  }
}
