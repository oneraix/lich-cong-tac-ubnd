import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RealtimeService } from '../realtime/realtime.service';
import { UpdateSettingsDto } from './settings.dto';
import { SettingsService } from './settings.service';

@Controller('api/admin/settings')
@UseGuards(JwtAuthGuard)
export class SettingsController {
  constructor(
    private readonly settingsService: SettingsService,
    private readonly realtime: RealtimeService,
  ) {}

  @Get()
  async getSettings() {
    const settings = await this.settingsService.getSettings();
    return {
      settings,
      connectedDisplays: this.realtime.getConnectedDisplays(),
    };
  }

  @Put()
  async updateSettings(@Body() dto: UpdateSettingsDto) {
    const settings = await this.settingsService.updateSettings(dto);
    return {
      settings,
      connectedDisplays: this.realtime.getConnectedDisplays(),
    };
  }
}
