import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';

const KNOWN_DEFAULT_PASSWORD = 'Admin@123';
// Pre-computed bcrypt hash so non-existent usernames still incur a full bcrypt comparison.
const DUMMY_PASSWORD_HASH =
  '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async login(username: string, password: string): Promise<{
    accessToken: string;
    user: { id: number; username: string; usingDefaultPassword: boolean };
  }> {
    const user = await this.prisma.adminUser.findUnique({ where: { username } });
    const hashToCompare = user?.passwordHash ?? DUMMY_PASSWORD_HASH;
    const isValid = await bcrypt.compare(password, hashToCompare);

    if (!user || !isValid) {
      throw new UnauthorizedException('Tên đăng nhập hoặc mật khẩu không đúng.');
    }

    const accessToken = await this.jwtService.signAsync({
      sub: user.id,
      username: user.username,
      tv: user.tokenVersion,
    });

    const usingDefaultPassword = await bcrypt.compare(
      KNOWN_DEFAULT_PASSWORD,
      user.passwordHash,
    );

    return {
      accessToken,
      user: {
        id: user.id,
        username: user.username,
        usingDefaultPassword,
      },
    };
  }

  async getProfile(userId: number): Promise<{
    id: number;
    username: string;
    usingDefaultPassword: boolean;
  }> {
    const user = await this.prisma.adminUser.findUnique({ where: { id: userId } });
    if (!user) {
      throw new UnauthorizedException('Tài khoản không tồn tại.');
    }

    const usingDefaultPassword = await bcrypt.compare(
      KNOWN_DEFAULT_PASSWORD,
      user.passwordHash,
    );

    return {
      id: user.id,
      username: user.username,
      usingDefaultPassword,
    };
  }

  async changePassword(
    userId: number,
    currentPassword: string,
    newPassword: string,
  ): Promise<{ message: string; accessToken: string }> {
    const user = await this.prisma.adminUser.findUnique({ where: { id: userId } });
    if (!user) {
      throw new UnauthorizedException('Tài khoản không tồn tại.');
    }

    const isCurrentValid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!isCurrentValid) {
      throw new BadRequestException('Mật khẩu hiện tại không chính xác.');
    }

    if (currentPassword === newPassword) {
      throw new BadRequestException('Mật khẩu mới phải khác mật khẩu hiện tại.');
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    const updatedUser = await this.prisma.adminUser.update({
      where: { id: userId },
      data: {
        passwordHash,
        tokenVersion: { increment: 1 },
      },
    });

    const accessToken = await this.jwtService.signAsync({
      sub: updatedUser.id,
      username: updatedUser.username,
      tv: updatedUser.tokenVersion,
    });

    return {
      message: 'Đổi mật khẩu thành công. Tất cả phiên đăng nhập cũ đã được thu hồi.',
      accessToken,
    };
  }
}
