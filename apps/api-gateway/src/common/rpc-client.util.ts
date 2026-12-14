import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom, timeout } from 'rxjs';

export function sendRpc<TResult = any>(
  client: ClientProxy,
  pattern: string | Record<string, any>,
  payload: unknown = {},
  timeoutMs = 10000,
): Promise<TResult> {
  return firstValueFrom(client.send<TResult>(pattern, payload).pipe(timeout(timeoutMs)));
}
