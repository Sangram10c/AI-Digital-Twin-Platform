import { UserRole } from '@prisma/client';

export interface JwtPayload {
  sub: string;
  email: string;
  role: UserRole;
  sessionId: string;
  type: 'access';
}

export interface PasswordResetPayload {
  sub: string;
  email: string;
  type: 'password_reset';
}
