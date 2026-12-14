import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { AUTH_PATTERNS } from '@dexa/shared';
import {
  AuthService,
  ChangePasswordPayload,
  LoginPayload,
  RegisterUserPayload,
  UpdateUserStatusPayload,
} from './auth.service';

@Controller()
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @MessagePattern(AUTH_PATTERNS.LOGIN)
  login(@Payload() payload: LoginPayload) {
    return this.authService.login(payload);
  }

  @MessagePattern(AUTH_PATTERNS.REGISTER_USER)
  registerUser(@Payload() payload: RegisterUserPayload) {
    return this.authService.registerUser(payload);
  }

  @MessagePattern(AUTH_PATTERNS.VERIFY_TOKEN)
  verifyToken(@Payload() payload: { token: string }) {
    return this.authService.verifyToken(payload.token);
  }

  @MessagePattern(AUTH_PATTERNS.GET_USER)
  getUser(@Payload() payload: { userId: string }) {
    return this.authService.getUser(payload.userId);
  }

  @MessagePattern(AUTH_PATTERNS.CHANGE_PASSWORD)
  changePassword(@Payload() payload: ChangePasswordPayload) {
    return this.authService.changePassword(payload);
  }

  @MessagePattern(AUTH_PATTERNS.UPDATE_USER_STATUS)
  updateUserStatus(@Payload() payload: UpdateUserStatusPayload) {
    return this.authService.updateUserStatus(payload);
  }

  @MessagePattern(AUTH_PATTERNS.DELETE_USER_BY_EMPLOYEE)
  deleteUserByEmployee(@Payload() payload: { employeeId: string }) {
    return this.authService.deleteUserByEmployee(payload.employeeId);
  }

  @MessagePattern(AUTH_PATTERNS.HEALTH)
  health() {
    return this.authService.health();
  }
}
