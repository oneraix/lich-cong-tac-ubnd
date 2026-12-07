import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';
import { PrismaService } from '../prisma/prisma.service';

export interface JwtPayload {
  sub: number;
  username: string;
  tv: number;
}

export interface AuthenticatedRequest extends Request {
  user?: JwtPayload;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = this.extractToken(request);
    if (!token) {
      throw new UnauthorizedException('Phiên đăng nhập đã hết hạn hoặc chưa đăng nhập.');
    }

    try {
      const payload = await this.jwtService.verifyAsync<JwtPayload>(token);
      if (
        !payload ||
        typeof payload.sub !== 'number' ||
        typeof payload.tv !== 'number'
      ) {
        throw new UnauthorizedException('Phiên đăng nhập không hợp lệ.');
      }

      const user = await this.prisma.adminUser.findUnique({
        where: { id: payload.sub },
        select: { id: true, username: true, tokenVersion: true },
      });

      if (!user || user.tokenVersion !== payload.tv) {
        throw new UnauthorizedException('Phiên đăng nhập đã hết hiệu lực hoặc bị thu hồi.');
      }

      request.user = {
        sub: user.id,
        username: user.username,
        tv: user.tokenVersion,
      };
      return true;
    } catch {
      throw new UnauthorizedException('Phiên đăng nhập không hợp lệ.');
    }
  }

  private extractToken(request: Request): string | null {
    const cookieToken = request.cookies?.access_token as string | undefined;
    if (cookieToken) return cookieToken;

    const authHeader = request.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      return authHeader.slice(7);
    }
    return null;
  }
}
