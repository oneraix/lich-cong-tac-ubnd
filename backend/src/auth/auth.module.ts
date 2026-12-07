import { randomBytes } from 'node:crypto';
import { Global, Logger, Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './jwt-auth.guard';
import { LoginRateLimiterService } from './login-rate-limiter.service';

const KNOWN_PLACEHOLDER_SECRETS = new Set([
  'ubnd-xa-lich-cong-tac-secret-key-2026-change-in-production',
  'hay-doi-chuoi-bi-mat-nay-truoc-khi-chay-thuc-te',
  'change-me',
  'secret',
]);

let ephemeralDevSecret: string | null = null;

function resolveJwtSecret(): string {
  const configured = process.env.JWT_SECRET?.trim();
  const isProduction = process.env.NODE_ENV === 'production';

  if (configured && !KNOWN_PLACEHOLDER_SECRETS.has(configured) && configured.length >= 32) {
    return configured;
  }

  if (isProduction) {
    throw new Error(
      'Cấu hình JWT_SECRET không an toàn hoặc bị thiếu. Trong môi trường production, JWT_SECRET phải dài ít nhất 32 ký tự và không dùng giá trị mặc định.',
    );
  }

  if (configured && !KNOWN_PLACEHOLDER_SECRETS.has(configured) && configured.length >= 16) {
    Logger.warn(
      'JWT_SECRET nên dài ít nhất 32 ký tự để đảm bảo an toàn.',
      'AuthModule',
    );
    return configured;
  }

  if (!ephemeralDevSecret) {
    ephemeralDevSecret = randomBytes(32).toString('hex');
    Logger.warn(
      'Chưa cấu hình JWT_SECRET hợp lệ — đang dùng secret ngẫu nhiên tạm thời cho phiên dev này.',
      'AuthModule',
    );
  }
  return ephemeralDevSecret;
}

@Global()
@Module({
  imports: [
    JwtModule.registerAsync({
      useFactory: () => ({
        secret: resolveJwtSecret(),
        signOptions: { expiresIn: '7d' },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtAuthGuard, LoginRateLimiterService],
  exports: [JwtModule, JwtAuthGuard, AuthService, LoginRateLimiterService],
})
export class AuthModule {}
