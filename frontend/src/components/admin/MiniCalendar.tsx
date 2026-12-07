import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { addDays, getVietnamDateStr } from '../../lib/date';

interface MiniCalendarProps {
  selectedDate: string;
  activeDates: string[];
  onSelectDate: (date: string) => void;
}

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

export function MiniCalendar({
  selectedDate,
  activeDates,
  onSelectDate,
}: MiniCalendarProps) {
  const [viewYear, setViewYear] = useState(() => Number(selectedDate.slice(0, 4)));
  const [viewMonth, setViewMonth] = useState(() => Number(selectedDate.slice(5, 7)));

  useEffect(() => {
    const sy = Number(selectedDate.slice(0, 4));
    const sm = Number(selectedDate.slice(5, 7));
    if (sy !== viewYear || sm !== viewMonth) {
      setViewYear(sy);
      setViewMonth(sm);
    }
    // Only sync when selectedDate jumps to another month
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDate]);

  const todayStr = getVietnamDateStr();
  const activeSet = new Set(activeDates);

  const firstDayOfMonth = new Date(Date.UTC(viewYear, viewMonth - 1, 1, 12, 0, 0));
  const jsDay = firstDayOfMonth.getUTCDay(); // 0=Sun..6=Sat
  const offset = jsDay === 0 ? 6 : jsDay - 1; // Monday=0..Sunday=6
  const daysInMonth = new Date(Date.UTC(viewYear, viewMonth, 0, 12, 0, 0)).getUTCDate();

  const cells: Array<{ dateStr: string; day: number } | null> = [];
  for (let i = 0; i < offset; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = `${viewYear}-${String(viewMonth).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    cells.push({ dateStr, day: d });
  }

  const goPrevMonth = () => {
    if (viewMonth === 1) {
      setViewYear((y) => y - 1);
      setViewMonth(12);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 12) {
      setViewYear((y) => y + 1);
      setViewMonth(1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-3 grid grid-cols-3 gap-1.5">
        <button
          type="button"
          onClick={() => onSelectDate(addDays(todayStr, -1))}
          className={`rounded-lg border px-2 py-1.5 text-xs font-medium transition ${
            selectedDate === addDays(todayStr, -1)
              ? 'border-sky-600 bg-sky-50 text-sky-700'
              : 'border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          Hôm qua
        </button>
        <button
          type="button"
          onClick={() => onSelectDate(todayStr)}
          className={`rounded-lg border px-2 py-1.5 text-xs font-semibold transition ${
            selectedDate === todayStr
              ? 'border-sky-600 bg-sky-600 text-white'
              : 'border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100'
          }`}
        >
          Hôm nay
        </button>
        <button
          type="button"
          onClick={() => onSelectDate(addDays(todayStr, 1))}
          className={`rounded-lg border px-2 py-1.5 text-xs font-medium transition ${
            selectedDate === addDays(todayStr, 1)
              ? 'border-sky-600 bg-sky-50 text-sky-700'
              : 'border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          Ngày mai
        </button>
      </div>

      <div className="mb-2 flex items-center justify-between">
        <button
          type="button"
          onClick={goPrevMonth}
          className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"
          aria-label="Tháng trước"
        >
          <ChevronLeft size={16} />
        </button>
        <span className="text-sm font-semibold text-slate-800">
          Tháng {viewMonth}/{viewYear}
        </span>
        <button
          type="button"
          onClick={goNextMonth}
          className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"
          aria-label="Tháng sau"
        >
          <ChevronRight size={16} />
        </button>
      </div>

      <div className="mb-1 grid grid-cols-7 text-center text-[11px] font-semibold text-slate-500">
        {WEEKDAYS.map((w) => (
          <div key={w} className="py-1">
            {w}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-xs">
        {cells.map((cell, idx) => {
          if (!cell) return <div key={`empty-${idx}`} />;
          const isSelected = cell.dateStr === selectedDate;
          const isToday = cell.dateStr === todayStr;
          const hasItems = activeSet.has(cell.dateStr);

          return (
            <button
              key={cell.dateStr}
              type="button"
              onClick={() => onSelectDate(cell.dateStr)}
              className={`relative flex h-8 flex-col items-center justify-center rounded-lg font-medium transition ${
                isSelected
                  ? 'bg-sky-600 font-semibold text-white'
                  : isToday
                    ? 'border border-sky-400 bg-sky-50 text-sky-800'
                    : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <span>{cell.day}</span>
              {hasItems && (
                <span
                  className={`mt-0.5 h-1 w-1 rounded-full ${
                    isSelected ? 'bg-white' : 'bg-sky-600'
                  }`}
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
