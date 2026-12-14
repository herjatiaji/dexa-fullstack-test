import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { AUTH_PATTERNS, AuthJwtPayload, SERVICE_TOKENS } from '@dexa/shared';
import { sendRpc } from '../rpc-client.util';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    @Inject(SERVICE_TOKENS.AUTH_SERVICE)
    private readonly authClient: ClientProxy,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const authHeader: string | undefined = request.headers?.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException('Token autentikasi diperlukan');
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new UnauthorizedException('Token autentikasi tidak valid');
    }

    const payload = await sendRpc<AuthJwtPayload>(
      this.authClient,
      AUTH_PATTERNS.VERIFY_TOKEN,
      { token },
    );

    request.user = payload;
    return true;
  }
}
