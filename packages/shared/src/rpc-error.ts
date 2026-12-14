import { RpcException } from '@nestjs/microservices';

export interface RpcErrorPayload {
  statusCode: number;
  message: string;
  error?: string;
}

export function throwRpcError(statusCode: number, message: string, error?: string): never {
  throw new RpcException({ statusCode, message, error } satisfies RpcErrorPayload);
}
