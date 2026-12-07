import { Module } from '@nestjs/common';
import { SchedulesModule } from '../schedules/schedules.module';
import { SettingsModule } from '../settings/settings.module';
import { PublicController } from './public.controller';

@Module({
  imports: [SchedulesModule, SettingsModule],
  controllers: [PublicController],
})
export class PublicModule {}
