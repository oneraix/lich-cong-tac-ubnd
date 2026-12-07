import { Module } from '@nestjs/common';
import { ServeStaticModule } from '@nestjs/serve-static';
import { AuthModule } from './auth/auth.module';
import { resolveFrontendDist } from './common/paths.util';
import { PrismaModule } from './prisma/prisma.module';
import { PublicModule } from './public/public.module';
import { RealtimeModule } from './realtime/realtime.module';
import { SchedulesModule } from './schedules/schedules.module';
import { SettingsModule } from './settings/settings.module';

const frontendDist = resolveFrontendDist();

@Module({
  imports: [
    PrismaModule,
    RealtimeModule,
    AuthModule,
    SchedulesModule,
    SettingsModule,
    PublicModule,
    ...(frontendDist
      ? [
          ServeStaticModule.forRoot({
            rootPath: frontendDist,
            exclude: ['/api/{*path}'],
          }),
        ]
      : []),
  ],
})
export class AppModule {}
