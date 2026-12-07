import { Injectable } from '@nestjs/common';
import { Observable, Subject } from 'rxjs';

export interface RealtimePayload {
  event: 'connected' | 'heartbeat' | 'schedule_updated' | 'settings_updated';
  workDate?: string;
  timestamp: string;
}

const MAX_SSE_CONNECTIONS_PER_IP = 10;
const MAX_SSE_CONNECTIONS_TOTAL = 200;

@Injectable()
export class RealtimeService {
  private readonly stream$ = new Subject<RealtimePayload>();
  private readonly displaysByIp = new Map<string, number>();
  private connectedDisplays = 0;

  getEventsObservable(): Observable<RealtimePayload> {
    return this.stream$.asObservable();
  }

  tryAcquireDisplay(ip: string): boolean {
    const currentForIp = this.displaysByIp.get(ip) ?? 0;
    if (
      currentForIp >= MAX_SSE_CONNECTIONS_PER_IP ||
      this.connectedDisplays >= MAX_SSE_CONNECTIONS_TOTAL
    ) {
      return false;
    }

    this.displaysByIp.set(ip, currentForIp + 1);
    this.connectedDisplays += 1;
    return true;
  }

  releaseDisplay(ip: string): number {
    const currentForIp = this.displaysByIp.get(ip) ?? 0;
    if (currentForIp <= 1) {
      this.displaysByIp.delete(ip);
    } else {
      this.displaysByIp.set(ip, currentForIp - 1);
    }
    this.connectedDisplays = Math.max(0, this.connectedDisplays - 1);
    return this.connectedDisplays;
  }

  getConnectedDisplays(): number {
    return this.connectedDisplays;
  }

  emitScheduleUpdated(workDate?: string): void {
    this.stream$.next({
      event: 'schedule_updated',
      workDate,
      timestamp: new Date().toISOString(),
    });
  }

  emitSettingsUpdated(): void {
    this.stream$.next({
      event: 'settings_updated',
      timestamp: new Date().toISOString(),
    });
  }
}
