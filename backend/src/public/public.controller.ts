import {
  Controller,
  Get,
  HttpException,
  HttpStatus,
  MessageEvent,
  Req,
  Sse,
} from '@nestjs/common';
import { Request } from 'express';
import { finalize, interval, map, merge, Observable, of } from 'rxjs';
import { RealtimeService } from '../realtime/realtime.service';
import { SchedulesService } from '../schedules/schedules.service';
import { SettingsService } from '../settings/settings.service';

@Controller('api/public')
export class PublicController {
  constructor(
    private readonly schedulesService: SchedulesService,
    private readonly settingsService: SettingsService,
    private readonly realtime: RealtimeService,
  ) {}

  @Get('health')
  health() {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
    };
  }

  @Get('today')
  async getTodaySchedule() {
    const [{ today, items }, settings] = await Promise.all([
      this.schedulesService.findPublicToday(),
      this.settingsService.getSettings(),
    ]);

    return {
      workDate: today,
      items,
      settings,
      serverTime: new Date().toISOString(),
    };
  }

  @Sse('stream')
  stream(@Req() req: Request): Observable<MessageEvent> {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    if (!this.realtime.tryAcquireDisplay(clientIp)) {
      throw new HttpException(
        'Quá nhiều kết nối màn hình trình chiếu đồng thời.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const connected$ = of<MessageEvent>({
      data: {
        event: 'connected',
        timestamp: new Date().toISOString(),
      },
    });

    const heartbeat$ = interval(25000).pipe(
      map(
        (): MessageEvent => ({
          data: {
            event: 'heartbeat',
            timestamp: new Date().toISOString(),
          },
        }),
      ),
    );

    const updates$ = this.realtime.getEventsObservable().pipe(
      map(
        (payload): MessageEvent => ({
          data: payload,
        }),
      ),
    );

    return merge(connected$, heartbeat$, updates$).pipe(
      finalize(() => {
        this.realtime.releaseDisplay(clientIp);
      }),
    );
  }
}
