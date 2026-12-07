import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { RealtimeService } from '../realtime/realtime.service';
import { UpdateSettingsDto } from './settings.dto';

@Injectable()
export class SettingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly realtime: RealtimeService,
  ) {}

  async getSettings() {
    let settings = await this.prisma.appSettings.findUnique({ where: { id: 1 } });
    if (!settings) {
      settings = await this.prisma.appSettings.create({ data: { id: 1 } });
    }
    return settings;
  }

  async updateSettings(dto: UpdateSettingsDto) {
    const existing = await this.getSettings();
    const updated = await this.prisma.appSettings.update({
      where: { id: existing.id },
      data: {
        bannerTitle:
          dto.bannerTitle !== undefined ? dto.bannerTitle.trim() : existing.bannerTitle,
        theme: dto.theme ?? existing.theme,
        fontScale: dto.fontScale ?? existing.fontScale,
        showDateTime: dto.showDateTime ?? existing.showDateTime,
        showLunarDate: dto.showLunarDate ?? existing.showLunarDate,
        highlightCurrent: dto.highlightCurrent ?? existing.highlightCurrent,
        autoPageSeconds: dto.autoPageSeconds ?? existing.autoPageSeconds,
        rowsPerPage: dto.rowsPerPage ?? existing.rowsPerPage,
        tickerEnabled: dto.tickerEnabled ?? existing.tickerEnabled,
        tickerText: dto.tickerText !== undefined ? dto.tickerText.trim() : existing.tickerText,
      },
    });

    this.realtime.emitSettingsUpdated();
    return updated;
  }
}
