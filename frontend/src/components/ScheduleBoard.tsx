import type { CSSProperties } from 'react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { getVietnamClockParts, isNowInRange } from '../lib/date';
import type { AppSettings, DisplayTheme, FontScale, ScheduleItem } from '../types';

interface ScheduleBoardProps {
  items: ScheduleItem[];
  settings: AppSettings;
  now: Date;
  workDate: string;
  isPreview?: boolean;
  connectionStatus?: 'connected' | 'reconnecting' | 'offline';
}

interface ThemeTokens {
  wrapperBg: string;
  bannerBg: string;
  bannerText: string;
  bannerSubText: string;
  subBarBg: string;
  subBarText: string;
  tableHeaderBg: string;
  tableHeaderText: string;
  rowOddBg: string;
  rowEvenBg: string;
  rowText: string;
  borderColor: string;
  tickerBg: string;
  tickerText: string;
  activeHighlightBg: string;
  activeHighlightPulseBg: string;
  activeAccentColor: string;
  activeAccentGlow: string;
  activeSheenColor: string;
}

const THEME_MAP: Record<DisplayTheme, ThemeTokens> = {
  sky_blue: {
    wrapperBg: '#FFFFFF',
    bannerBg: '#0B5FA5',
    bannerText: '#FFFFFF',
    bannerSubText: '#E2E8F0',
    subBarBg: '#084A83',
    subBarText: '#F8FAFC',
    tableHeaderBg: '#DCEAF7',
    tableHeaderText: '#0F172A',
    rowOddBg: '#FFFFFF',
    rowEvenBg: '#F3F7FC',
    rowText: '#0F172A',
    borderColor: '#475569',
    tickerBg: '#084A83',
    tickerText: '#FFFFFF',
    activeHighlightBg: '#E3F5EB',
    activeHighlightPulseBg: '#CCEFDB',
    activeAccentColor: '#059669',
    activeAccentGlow: 'rgba(5, 150, 105, 0.45)',
    activeSheenColor: 'rgba(16, 185, 129, 0.14)',
  },
  red_admin: {
    wrapperBg: '#FFFFFF',
    bannerBg: '#991B1B',
    bannerText: '#FEF08A',
    bannerSubText: '#FEF9C3',
    subBarBg: '#7F1D1D',
    subBarText: '#FEF9C3',
    tableHeaderBg: '#FBEAEA',
    tableHeaderText: '#450A0A',
    rowOddBg: '#FFFFFF',
    rowEvenBg: '#FDF6F6',
    rowText: '#111827',
    borderColor: '#7F1D1D',
    tickerBg: '#7F1D1D',
    tickerText: '#FEF08A',
    activeHighlightBg: '#E6F5ED',
    activeHighlightPulseBg: '#CFEEDC',
    activeAccentColor: '#059669',
    activeAccentGlow: 'rgba(5, 150, 105, 0.42)',
    activeSheenColor: 'rgba(16, 185, 129, 0.13)',
  },
  dark: {
    wrapperBg: '#0B1220',
    bannerBg: '#172554',
    bannerText: '#F8FAFC',
    bannerSubText: '#CBD5E1',
    subBarBg: '#0F1A3A',
    subBarText: '#E2E8F0',
    tableHeaderBg: '#1E293B',
    tableHeaderText: '#F8FAFC',
    rowOddBg: '#0F172A',
    rowEvenBg: '#162033',
    rowText: '#F8FAFC',
    borderColor: '#334155',
    tickerBg: '#0F1A3A',
    tickerText: '#FDE047',
    activeHighlightBg: '#103129',
    activeHighlightPulseBg: '#17493B',
    activeAccentColor: '#34D399',
    activeAccentGlow: 'rgba(52, 211, 153, 0.45)',
    activeSheenColor: 'rgba(52, 211, 153, 0.14)',
  },
};

interface FontScaleConfig {
  bannerMult: number;
  headerMult: number;
  cellCapMult: number;
}

const DEFAULT_ROWS_PER_PAGE = 3;

const FONT_SCALE_MAP: Record<FontScale, FontScaleConfig> = {
  normal: {
    bannerMult: 1.0,
    headerMult: 1.0,
    cellCapMult: 1.0,
  },
  large: {
    bannerMult: 1.04,
    headerMult: 1.06,
    cellCapMult: 1.12,
  },
  xlarge: {
    bannerMult: 1.08,
    headerMult: 1.12,
    cellCapMult: 1.24,
  },
};

function paginateItems(items: ScheduleItem[], rowsPerPage: number): ScheduleItem[][] {
  if (items.length === 0) return [[]];
  const size = rowsPerPage > 0 ? rowsPerPage : DEFAULT_ROWS_PER_PAGE;
  const pages: ScheduleItem[][] = [];
  for (let i = 0; i < items.length; i += size) {
    pages.push(items.slice(i, i + size));
  }
  return pages;
}

interface BoardMetrics {
  headerPadX: number;
  headerPadY: number;
  maxBannerPx: number;
  subBarFontPx: number;
  subBarPadX: number;
  subBarPadY: number;
  maxHeaderPx: number;
  tableHeaderPadX: number;
  tableHeaderPadY: number;
  cellPadX: number;
  timePadX: number;
  cellPadY: number;
  minCellPx: number;
  maxCellPx: number;
  emptyFontPx: number;
  tickerFontPx: number;
  tickerPadY: number;
}

function computeBoardMetrics(
  boardWidth: number,
  boardHeight: number,
  fontScale: FontScale,
): BoardMetrics {
  const w = Math.max(boardWidth, 320);
  const h = Math.max(boardHeight, 180);
  const cfg = FONT_SCALE_MAP[fontScale] || FONT_SCALE_MAP.normal;

  return {
    headerPadX: Math.max(18, Math.round(w * 0.02)),
    headerPadY: Math.max(11, Math.round(h * 0.0242)),
    maxBannerPx: Math.max(16, Math.min(h * 0.068, w * 0.045) * cfg.bannerMult),
    subBarFontPx: Math.max(12, Math.min(w * 0.0135, h * 0.026)),
    subBarPadX: Math.max(18, Math.round(w * 0.02)),
    subBarPadY: Math.max(6, Math.round(h * 0.008)),
    maxHeaderPx: Math.max(16, Math.min(w * 0.0235 * cfg.headerMult, h * 0.044 * cfg.headerMult)),
    tableHeaderPadX: Math.max(8, Math.round(w * 0.01)),
    tableHeaderPadY: Math.max(10, Math.round(h * 0.019)),
    cellPadX: Math.max(12, Math.round(w * 0.014)),
    timePadX: Math.max(8, Math.round(w * 0.008)),
    cellPadY: Math.max(8, Math.round(h * 0.014)),
    minCellPx: Math.max(11, Math.min(w * 0.009, 14)),
    maxCellPx: Math.max(16.5, Math.min(w * 0.0209 * cfg.cellCapMult, h * 0.0374 * cfg.cellCapMult)),
    emptyFontPx: Math.max(15, Math.min(w * 0.022, h * 0.038)),
    tickerFontPx: Math.max(11, Math.min(w * 0.013, h * 0.025)),
    tickerPadY: Math.max(5, Math.round(h * 0.008)),
  };
}

/**
 * Binary-searches the largest single-line font size for bannerTitle within the header row.
 */
function fitBannerTitleSize(
  rootEl: HTMLDivElement,
  headerRowEl: HTMLDivElement,
  titleEl: HTMLHeadingElement,
  maxPx: number,
): number {
  const rowWidth = headerRowEl.clientWidth;
  if (rowWidth <= 0) return maxPx;

  let lo = 11;
  let hi = Math.max(lo, maxPx);
  let best = lo;
  const availableWidth = rowWidth - 4;

  for (let i = 0; i < 12; i++) {
    const mid = (lo + hi) / 2;
    rootEl.style.setProperty('--banner-font-size', `${mid}px`);
    if (titleEl.scrollWidth <= availableWidth) {
      best = mid;
      lo = mid;
    } else {
      hi = mid;
    }
  }

  const finalPx = Math.floor(best * 10) / 10;
  rootEl.style.setProperty('--banner-font-size', `${finalPx}px`);
  return finalPx;
}

/**
 * Binary-searches the largest single-line font size across all 4 table header columns.
 */
function fitTableHeaderSize(
  rootEl: HTMLDivElement,
  tableHeaderEl: HTMLDivElement,
  minPx: number,
  maxPx: number,
): void {
  const headerInfos = Array.from(
    tableHeaderEl.querySelectorAll<HTMLElement>('[data-header-cell="true"]'),
  ).map((cell) => {
    const inner = cell.querySelector<HTMLElement>('[data-header-inner="true"]');
    const style = getComputedStyle(cell);
    const padX = (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0);
    return { cell, inner, padX };
  });

  const fits = (sizePx: number): boolean => {
    rootEl.style.setProperty('--header-font-size', `${sizePx}px`);
    for (const { cell, inner, padX } of headerInfos) {
      if (!inner) continue;
      const availW = Math.max(1, cell.clientWidth - padX);
      if (inner.scrollWidth > availW + 1) return false;
    }
    return true;
  };

  if (fits(maxPx)) {
    rootEl.style.setProperty('--header-font-size', `${Math.floor(maxPx * 10) / 10}px`);
    return;
  }

  let lo = minPx;
  let hi = Math.max(lo, maxPx);
  let best = lo;

  for (let i = 0; i < 11; i++) {
    const mid = (lo + hi) / 2;
    if (fits(mid)) {
      best = mid;
      lo = mid;
    } else {
      hi = mid;
    }
  }

  rootEl.style.setProperty('--header-font-size', `${Math.floor(best * 10) / 10}px`);
}

/**
 * Binary-searches the largest cell font size so each fixed-height row fits without clipping.
 */
function fitBodyCellSize(
  rootEl: HTMLDivElement,
  bodyEl: HTMLDivElement,
  minPx: number,
  maxPx: number,
): void {
  const bodyHeight = bodyEl.clientHeight;
  if (bodyHeight <= 0) return;

  const cellInfos = Array.from(bodyEl.querySelectorAll<HTMLElement>('[data-fit-cell="true"]')).map(
    (cell) => {
      const inner = cell.querySelector<HTMLElement>('[data-cell-inner="true"]');
      const style = getComputedStyle(cell);
      const padX = (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0);
      const padY = (parseFloat(style.paddingTop) || 0) + (parseFloat(style.paddingBottom) || 0);
      return { cell, inner, padX, padY };
    },
  );

  const fits = (sizePx: number): boolean => {
    rootEl.style.setProperty('--cell-font-size', `${sizePx}px`);
    for (const { cell, inner, padX, padY } of cellInfos) {
      if (!inner) continue;
      const availW = Math.max(1, cell.clientWidth - padX);
      const availH = Math.max(1, cell.clientHeight - padY);
      if (inner.offsetHeight > availH + 1 || inner.scrollWidth > availW + 1) {
        return false;
      }
    }
    return true;
  };

  if (fits(maxPx)) {
    rootEl.style.setProperty('--cell-font-size', `${Math.floor(maxPx * 10) / 10}px`);
    return;
  }

  let lo = minPx;
  let hi = Math.max(lo, maxPx);
  let best = lo;

  for (let i = 0; i < 11; i++) {
    const mid = (lo + hi) / 2;
    if (fits(mid)) {
      best = mid;
      lo = mid;
    } else {
      hi = mid;
    }
  }

  const finalPx = Math.floor(best * 10) / 10;
  rootEl.style.setProperty('--cell-font-size', `${finalPx}px`);
}

export function ScheduleBoard({
  items,
  settings,
  now,
  workDate,
  isPreview = false,
  connectionStatus = 'connected',
}: ScheduleBoardProps) {
  const theme = THEME_MAP[settings.theme] ?? THEME_MAP.sky_blue;

  const rootRef = useRef<HTMLDivElement>(null);
  const headerRowRef = useRef<HTMLDivElement>(null);
  const bannerTitleRef = useRef<HTMLHeadingElement>(null);
  const tableHeaderRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);

  const [boardSize, setBoardSize] = useState<{ width: number; height: number }>({
    width: 1280,
    height: 720,
  });
  const [pageIndex, setPageIndex] = useState(0);
  const [fontReadyTick, setFontReadyTick] = useState(0);

  useEffect(() => {
    const rootEl = rootRef.current;
    if (!rootEl) return;
    const updateSizes = () => {
      const nextW = rootEl.clientWidth;
      const nextH = rootEl.clientHeight;
      setBoardSize((prev) =>
        prev.width === nextW && prev.height === nextH ? prev : { width: nextW, height: nextH },
      );
    };
    updateSizes();
    const observer = new ResizeObserver(updateSizes);
    observer.observe(rootEl);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let active = true;
    document.fonts?.ready.then(() => {
      if (active) setFontReadyTick((t) => t + 1);
    });
    return () => {
      active = false;
    };
  }, []);

  const metrics = useMemo(
    () => computeBoardMetrics(boardSize.width, boardSize.height, settings.fontScale),
    [boardSize.width, boardSize.height, settings.fontScale],
  );

  const slotsPerPage = settings.rowsPerPage > 0 ? settings.rowsPerPage : DEFAULT_ROWS_PER_PAGE;

  const pages = useMemo(
    () => paginateItems(items, settings.rowsPerPage),
    [items, settings.rowsPerPage],
  );

  useEffect(() => {
    setPageIndex(0);
  }, [items, settings.rowsPerPage, settings.fontScale, workDate]);

  useEffect(() => {
    if (pages.length <= 1) return;
    const intervalMs = Math.max(5, settings.autoPageSeconds || 12) * 1000;
    const timer = window.setInterval(() => {
      setPageIndex((prev) => (prev + 1) % pages.length);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [pages.length, settings.autoPageSeconds]);

  const safePageIndex = pageIndex % pages.length;
  const visibleItems = pages[safePageIndex] ?? [];
  const paddedSlots: Array<ScheduleItem | null> = useMemo(
    () => Array.from({ length: slotsPerPage }, (_, idx) => visibleItems[idx] ?? null),
    [slotsPerPage, visibleItems],
  );
  const clock = getVietnamClockParts(now);

  const hasTicker = Boolean(settings.tickerEnabled && settings.tickerText.trim());

  // Re-fit bannerTitle (1 line), keep table header subordinate to banner, then fit body cells.
  useLayoutEffect(() => {
    const rootEl = rootRef.current;
    if (!rootEl) return;

    let fittedBannerPx = metrics.maxBannerPx;
    if (headerRowRef.current && bannerTitleRef.current) {
      fittedBannerPx = fitBannerTitleSize(
        rootEl,
        headerRowRef.current,
        bannerTitleRef.current,
        metrics.maxBannerPx,
      );
    }
    if (tableHeaderRef.current) {
      const cappedHeaderPx = Math.min(metrics.maxHeaderPx, Math.max(14, fittedBannerPx * 0.82));
      fitTableHeaderSize(rootEl, tableHeaderRef.current, 12, cappedHeaderPx);
    }
    if (bodyRef.current && visibleItems.length > 0) {
      fitBodyCellSize(rootEl, bodyRef.current, metrics.minCellPx, metrics.maxCellPx);
    }
  }, [
    settings.bannerTitle,
    settings.fontScale,
    settings.showDateTime,
    settings.tickerEnabled,
    settings.tickerText,
    slotsPerPage,
    visibleItems,
    boardSize.width,
    boardSize.height,
    metrics,
    fontReadyTick,
  ]);

  return (
    <div
      ref={rootRef}
      className="font-official flex h-full w-full flex-col overflow-hidden select-none"
      style={{ backgroundColor: theme.wrapperBg, color: theme.rowText }}
    >
      {/* Thanh Tiêu đề Chính */}
      <header
        className="w-full shrink-0"
        style={{
          backgroundColor: theme.bannerBg,
          color: theme.bannerText,
          padding: `${metrics.headerPadY}px ${metrics.headerPadX}px`,
          borderBottom: `2px solid ${theme.borderColor}`,
        }}
      >
        <div ref={headerRowRef} className="flex w-full items-center justify-center">
          <h1
            ref={bannerTitleRef}
            className="text-center font-bold tracking-[0.015em] uppercase whitespace-nowrap"
            style={{
              fontSize: 'var(--banner-font-size, 2rem)',
              lineHeight: 1.15,
            }}
          >
            {settings.bannerTitle || ' '}
          </h1>
        </div>
      </header>

      {/* Bảng 4 cột chuẩn UBND xã — tràn full màn và liền mạch trực tiếp với banner */}
      <div className="flex min-h-0 w-full flex-1 flex-col overflow-hidden">
        {/* Tiêu đề cột */}
        <div
          ref={tableHeaderRef}
          className="grid w-full shrink-0 grid-cols-[19%_40%_18%_23%] font-bold uppercase"
          style={{
            backgroundColor: theme.tableHeaderBg,
            color: theme.tableHeaderText,
            fontSize: 'var(--header-font-size, 2rem)',
            lineHeight: 1.15,
            borderBottom: `2px solid ${theme.borderColor}`,
          }}
        >
          <div
            data-header-cell="true"
            className="flex min-w-0 items-center justify-center overflow-hidden text-center"
            style={{
              padding: `${metrics.tableHeaderPadY}px ${metrics.tableHeaderPadX}px`,
              borderRight: `1px solid ${theme.borderColor}`,
            }}
          >
            <span data-header-inner="true" className="whitespace-nowrap">
              NGƯỜI DỰ
            </span>
          </div>
          <div
            data-header-cell="true"
            className="flex min-w-0 items-center justify-center overflow-hidden text-center"
            style={{
              padding: `${metrics.tableHeaderPadY}px ${metrics.tableHeaderPadX}px`,
              borderRight: `1px solid ${theme.borderColor}`,
            }}
          >
            <span data-header-inner="true" className="whitespace-nowrap">
              NỘI DUNG
            </span>
          </div>
          <div
            data-header-cell="true"
            className="flex min-w-0 items-center justify-center overflow-hidden text-center"
            style={{
              padding: `${metrics.tableHeaderPadY}px ${metrics.tableHeaderPadX}px`,
              borderRight: `1px solid ${theme.borderColor}`,
            }}
          >
            <span data-header-inner="true" className="whitespace-nowrap">
              THỜI GIAN
            </span>
          </div>
          <div
            data-header-cell="true"
            className="flex min-w-0 items-center justify-center overflow-hidden text-center"
            style={{
              padding: `${metrics.tableHeaderPadY}px ${metrics.tableHeaderPadX}px`,
            }}
          >
            <span data-header-inner="true" className="whitespace-nowrap">
              NƠI THAM DỰ
            </span>
          </div>
        </div>

        {/* Nội dung lịch cố định số hàng bằng nhau mỗi trang, hàng thiếu để trống */}
        <div
          ref={bodyRef}
          className="relative grid min-h-0 w-full flex-1 overflow-hidden"
          style={{
            gridTemplateRows: `repeat(${slotsPerPage}, minmax(0, 1fr))`,
            fontSize: 'var(--cell-font-size, 1.5rem)',
            lineHeight: 1.32,
          }}
        >
          {paddedSlots.map((item, idx) => {
            const isEven = idx % 2 === 1;
            const isLast = idx === paddedSlots.length - 1;
            const cellPadStyle = {
              padding: `${metrics.cellPadY}px ${metrics.cellPadX}px`,
            };
            const timePadStyle = {
              padding: `${metrics.cellPadY}px ${metrics.timePadX}px`,
            };

            if (!item) {
              return (
                <div
                  key={`empty-slot-${idx}`}
                  className="grid min-h-0 w-full grid-cols-[19%_40%_18%_23%]"
                  style={{
                    backgroundColor: isEven ? theme.rowEvenBg : theme.rowOddBg,
                    borderBottom: isLast ? undefined : `1px solid ${theme.borderColor}`,
                  }}
                >
                  <div style={{ borderRight: `1px solid ${theme.borderColor}` }} />
                  <div style={{ borderRight: `1px solid ${theme.borderColor}` }} />
                  <div style={{ borderRight: `1px solid ${theme.borderColor}` }} />
                  <div />
                </div>
              );
            }

            const isOngoing =
              settings.highlightCurrent &&
              !isPreview &&
              item.status !== 'postponed' &&
              item.status !== 'cancelled' &&
              item.workDate === clock.dateStr &&
              isNowInRange(clock.hhmm, item.startTime, item.endTime);

            const rowBg = isOngoing
              ? theme.activeHighlightBg
              : isEven
                ? theme.rowEvenBg
                : theme.rowOddBg;

            const ongoingVars = isOngoing
              ? ({
                  '--ongoing-bg': theme.activeHighlightBg,
                  '--ongoing-pulse-bg': theme.activeHighlightPulseBg,
                  '--ongoing-accent-glow': theme.activeAccentGlow,
                } as CSSProperties)
              : undefined;

            return (
              <div
                key={item.id}
                className={`relative grid min-h-0 w-full grid-cols-[19%_40%_18%_23%] overflow-hidden ${
                  isOngoing ? 'animate-ongoing-row' : ''
                }`}
                style={{
                  backgroundColor: rowBg,
                  borderBottom: isLast ? undefined : `1px solid ${theme.borderColor}`,
                  ...ongoingVars,
                }}
              >
                {isOngoing && (
                  <>
                    <span
                      aria-hidden="true"
                      className="animate-ongoing-bar pointer-events-none absolute inset-y-0 left-0 z-20 w-[5px]"
                      style={{ backgroundColor: theme.activeAccentColor }}
                    />
                    <span
                      aria-hidden="true"
                      className="animate-ongoing-sheen pointer-events-none absolute inset-y-0 left-0 z-0 w-1/2"
                      style={{
                        background: `linear-gradient(90deg, transparent, ${theme.activeSheenColor}, transparent)`,
                      }}
                    />
                  </>
                )}
                <div
                  data-fit-cell="true"
                  className="relative z-10 flex min-h-0 min-w-0 flex-col overflow-hidden font-semibold break-words"
                  style={{
                    ...cellPadStyle,
                    borderRight: `1px solid ${theme.borderColor}`,
                  }}
                >
                  <div data-cell-inner="true" className="my-auto w-full">
                    {item.attendee}
                  </div>
                </div>

                <div
                  data-fit-cell="true"
                  className="relative z-10 flex min-h-0 min-w-0 flex-col overflow-hidden break-words"
                  style={{
                    ...cellPadStyle,
                    borderRight: `1px solid ${theme.borderColor}`,
                  }}
                >
                  <div data-cell-inner="true" className="my-auto w-full">
                    {item.content}
                  </div>
                </div>

                <div
                  data-fit-cell="true"
                  className="relative z-10 flex min-h-0 min-w-0 flex-col items-center overflow-hidden text-center font-semibold tabular-nums"
                  style={{
                    ...timePadStyle,
                    borderRight: `1px solid ${theme.borderColor}`,
                  }}
                >
                  <span data-cell-inner="true" className="my-auto whitespace-nowrap">
                    {item.timeDisplay}
                  </span>
                </div>

                <div
                  data-fit-cell="true"
                  className="relative z-10 flex min-h-0 min-w-0 flex-col overflow-hidden break-words"
                  style={cellPadStyle}
                >
                  <div data-cell-inner="true" className="my-auto w-full">
                    {item.location}
                  </div>
                </div>
              </div>
            );
          })}

          {visibleItems.length === 0 && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-6">
              <div
                className="rounded-xs px-8 py-4 text-center font-semibold shadow-sm"
                style={{
                  backgroundColor: theme.tableHeaderBg,
                  color: theme.tableHeaderText,
                  border: `1.5px solid ${theme.borderColor}`,
                  fontSize: `${metrics.emptyFontPx}px`,
                }}
              >
                ĐANG CẬP NHẬT LỊCH CÔNG TÁC HÔM NAY ...
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Thanh chạy chữ thông báo (tùy chọn bật ở Admin) */}
      {hasTicker && (
        <div
          className="w-full shrink-0 overflow-hidden px-4 font-semibold"
          style={{
            backgroundColor: theme.tickerBg,
            color: theme.tickerText,
            borderTop: `1.5px solid ${theme.borderColor}`,
            paddingTop: `${metrics.tickerPadY}px`,
            paddingBottom: `${metrics.tickerPadY}px`,
            fontSize: `${metrics.tickerFontPx}px`,
            lineHeight: 1.3,
          }}
        >
          <div className="animate-marquee">{settings.tickerText}</div>
        </div>
      )}

      {/* Thanh Ngày dương, Âm lịch & Đồng hồ ở cuối màn hình */}
      {settings.showDateTime && (
        <footer
          className="flex w-full shrink-0 items-center justify-between gap-3 font-semibold"
          style={{
            backgroundColor: theme.subBarBg,
            color: theme.subBarText,
            borderTop: hasTicker
              ? '1px solid rgba(255, 255, 255, 0.22)'
              : `2px solid ${theme.borderColor}`,
            padding: `${metrics.subBarPadY}px ${metrics.subBarPadX}px`,
            fontSize: `${metrics.subBarFontPx}px`,
            lineHeight: 1.25,
          }}
        >
          <div className="flex min-w-0 flex-wrap items-center gap-3">
            <span className="truncate">{clock.fullVietnameseDate}</span>
            {settings.showLunarDate && (
              <span className="opacity-95">({clock.lunarDate})</span>
            )}
          </div>
          <div className="flex shrink-0 items-center">
            <span className="font-bold tracking-wide tabular-nums">{clock.timeStr}</span>
          </div>
        </footer>
      )}

      {/* Chỉ báo nhỏ kín đáo khi mất mạng */}
      {!isPreview && connectionStatus !== 'connected' && (
        <div
          className={`pointer-events-none fixed left-3 rounded bg-amber-900/85 px-2.5 py-1 font-sans text-xs text-amber-100 shadow ${
            settings.showDateTime ? 'bottom-12' : 'bottom-2'
          }`}
        >
          {connectionStatus === 'offline'
            ? 'Đang hiển thị bản lưu ngoại tuyến — tự kết nối lại...'
            : 'Đang đồng bộ lại kết nối...'}
        </div>
      )}
    </div>
  );
}
