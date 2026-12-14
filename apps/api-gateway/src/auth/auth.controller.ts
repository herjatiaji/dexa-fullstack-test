import { Body, Controller, Get, Inject, Patch, Post, UseGuards } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  AUTH_PATTERNS,
  AuthJwtPayload,
  EMPLOYEE_PATTERNS,
  SERVICE_TOKENS,
} from '@dexa/shared';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { sendRpc } from '../common/rpc-client.util';
import { ChangePasswordDto, LoginDto } from './dto/auth.dto';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(
    @Inject(SERVICE_TOKENS.AUTH_SERVICE)
    private readonly authClient: ClientProxy,
    @Inject(SERVICE_TOKENS.EMPLOYEE_SERVICE)
    private readonly employeeClient: ClientProxy,
  ) {}

  @Post('login')
  @ApiOperation({ summary: 'Login karyawan atau admin HRD' })
  async login(@Body() dto: LoginDto) {
    const result = await sendRpc(this.authClient, AUTH_PATTERNS.LOGIN, dto);

    let employee = null;
    if (result.user?.employeeId) {
      try {
        employee = await sendRpc(this.employeeClient, EMPLOYEE_PATTERNS.FIND_BY_ID, {
          id: result.user.employeeId,
        });
      } catch {
        employee = null;
      }
    }

    return {
      accessToken: result.accessToken,
      user: {
        ...result.user,
        employee,
      },
    };
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Ambil profil user dan data karyawan yang sedang login' })
  async me(@CurrentUser() currentUser: AuthJwtPayload) {
    const user = await sendRpc(this.authClient, AUTH_PATTERNS.GET_USER, {
      userId: currentUser.sub,
    });

    let employee = null;
    if (user.employeeId) {
      try {
        employee = await sendRpc(this.employeeClient, EMPLOYEE_PATTERNS.FIND_BY_ID, {
          id: user.employeeId,
        });
      } catch {
        employee = null;
      }
    }

    return {
      ...user,
      employee,
    };
  }

  @Patch('change-password')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Ubah password akun pribadi' })
  changePassword(
    @CurrentUser() currentUser: AuthJwtPayload,
    @Body() dto: ChangePasswordDto,
  ) {
    return sendRpc(this.authClient, AUTH_PATTERNS.CHANGE_PASSWORD, {
      userId: currentUser.sub,
      currentPassword: dto.currentPassword,
      newPassword: dto.newPassword,
    });
  }
}
