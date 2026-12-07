import { Maximize2, Minimize2, Settings } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ScheduleBoard } from '../components/ScheduleBoard';
import { publicApi } from '../lib/api';
import { getVietnamDateStr } from '../lib/date';
import type { AppSettings, PublicTodayResponse, ScheduleItem } from '../types';

const CACHE_KEY = 'ubnd_daily_schedule_cache_v1';

const FALLBACK_SETTINGS: AppSettings = {
  id: 1,
  bannerTitle: 'LỊCH CÔNG TÁC CỦA THƯỜNG TRỰC ỦY BAN NHÂN DÂN XÃ',
  theme: 'sky_blue',
  fontScale: 'normal',
  showDateTime: true,
  showLunarDate: false,
  highlightCurrent: true,
  autoPageSeconds: 12,
  rowsPerPage: 0,
  tickerEnabled: false,
  tickerText: '',
};

export function DisplayPage() {
  const [items, setItems] = useState<ScheduleItem[]>([]);
  const [settings, setSettings] = useState<AppSettings>(FALLBACK_SETTINGS);
  const [workDate, setWorkDate] = useState<string>(() => getVietnamDateStr());
  const [serverOffsetMs, setServerOffsetMs] = useState(0);
  const [now, setNow] = useState(() => new Date());
  const [loading, setLoading] = useState(true);
  const [connectionStatus, setConnectionStatus] = useState<
    'connected' | 'reconnecting' | 'offline'
  >('connected');
  const [showControls, setShowControls] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const hideControlsTimerRef = useRef<number | null>(null);
  const currentWorkDateRef = useRef(workDate);
  currentWorkDateRef.current = workDate;

  const applyData = useCallback((data: PublicTodayResponse) => {
    setItems(data.items);
    setSettings(data.settings);
    setWorkDate(data.workDate);
    setServerOffsetMs(new Date(data.serverTime).getTime() - Date.now());
    setConnectionStatus('connected');
    setLoading(false);
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify(data));
    } catch {
      // ignore quota errors
    }
  }, []);

  const loadToday = useCallback(async () => {
    try {
      const data = await publicApi.getToday();
      applyData(data);
    } catch {
      try {
        const cached = localStorage.getItem(CACHE_KEY);
        if (cached) {
          const parsed = JSON.parse(cached) as PublicTodayResponse;
          setItems(parsed.items);
          setSettings(parsed.settings);
          setWorkDate(parsed.workDate);
          setConnectionStatus('offline');
        }
      } catch {
        // ignore invalid cache
      }
      setLoading(false);
    }
  }, [applyData]);

  // Initial load + 60s safety refresh
  useEffect(() => {
    void loadToday();
    const pollId = window.setInterval(() => {
      void loadToday();
    }, 60_000);
    return () => window.clearInterval(pollId);
  }, [loadToday]);

  // SSE realtime listener
  useEffect(() => {
    let source: EventSource | null = null;
    let reconnectTimer: number | null = null;
    let disposed = false;

    const connect = () => {
      if (disposed) return;
      source = new EventSource('/api/public/stream');

      source.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data) as { event?: string };
          if (payload.event === 'connected' || payload.event === 'heartbeat') {
            setConnectionStatus('connected');
            return;
          }
          if (
            payload.event === 'schedule_updated' ||
            payload.event === 'settings_updated'
          ) {
            void loadToday();
          }
        } catch {
          // ignore malformed messages
        }
      };

      source.onerror = () => {
        setConnectionStatus((prev) => (prev === 'offline' ? 'offline' : 'reconnecting'));
        source?.close();
        if (!disposed) {
          reconnectTimer = window.setTimeout(connect, 5000);
        }
      };
    };

    connect();
    return () => {
      disposed = true;
      source?.close();
      if (reconnectTimer !== null) window.clearTimeout(reconnectTimer);
    };
  }, [loadToday]);

  // Live clock + midnight rollover detection
  useEffect(() => {
    const tick = window.setInterval(() => {
      const syncedNow = new Date(Date.now() + serverOffsetMs);
      setNow(syncedNow);
      const vnDate = getVietnamDateStr(syncedNow);
      if (vnDate !== currentWorkDateRef.current) {
        void loadToday();
      }
    }, 1000);
    return () => window.clearInterval(tick);
  }, [serverOffsetMs, loadToday]);

  // Wake Lock API to keep TV/Kiosk display awake when supported
  useEffect(() => {
    let wakeLock: { release: () => Promise<void> } | null = null;
    const requestWakeLock = async () => {
      try {
        const nav = navigator as Navigator & {
          wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
        };
        if (nav.wakeLock && document.visibilityState === 'visible') {
          wakeLock = await nav.wakeLock.request('screen');
        }
      } catch {
        // Wake lock not permitted or unsupported
      }
    };
    void requestWakeLock();
    const onVisibility = () => {
      if (document.visibilityState === 'visible') void requestWakeLock();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      void wakeLock?.release();
    };
  }, []);

  // Track fullscreen changes
  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const handleMouseMove = () => {
    setShowControls(true);
    if (hideControlsTimerRef.current !== null) {
      window.clearTimeout(hideControlsTimerRef.current);
    }
    hideControlsTimerRef.current = window.setTimeout(() => {
      setShowControls(false);
    }, 3000);
  };

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // ignore if browser blocks fullscreen
    }
  };

  if (loading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-sky-50 text-sky-900">
        <div className="text-center">
          <div className="mx-auto mb-3 h-10 w-10 animate-spin rounded-full border-4 border-sky-600 border-t-transparent" />
          <p className="text-lg font-medium">Đang tải lịch công tác...</p>
        </div>
      </div>
    );
  }

  return (
    <main
      onMouseMove={handleMouseMove}
      className={`relative h-screen w-screen overflow-hidden ${showControls ? 'cursor-default' : 'cursor-none'}`}
    >
      <ScheduleBoard
        items={items}
        settings={settings}
        now={now}
        workDate={workDate}
        connectionStatus={connectionStatus}
      />

      {/* Nút điều khiển nổi nhẹ khi di chuột vào màn hình */}
      <div
        className={`fixed right-4 bottom-4 z-20 flex items-center gap-2 rounded-full bg-slate-900/80 px-3 py-1.5 text-xs font-medium text-white shadow-lg backdrop-blur transition-opacity duration-300 ${
          showControls ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      >
        <button
          type="button"
          onClick={toggleFullscreen}
          className="flex items-center gap-1.5 rounded-full px-2 py-1 hover:bg-white/15"
          title="Toàn màn hình"
        >
          {isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
          <span>{isFullscreen ? 'Thu nhỏ' : 'Toàn màn hình'}</span>
        </button>
        <span className="h-3.5 w-px bg-white/25" />
        <Link
          to="/admin"
          className="flex items-center gap-1.5 rounded-full px-2 py-1 hover:bg-white/15"
        >
          <Settings size={14} />
          <span>Quản trị</span>
        </Link>
      </div>
    </main>
  );
}
