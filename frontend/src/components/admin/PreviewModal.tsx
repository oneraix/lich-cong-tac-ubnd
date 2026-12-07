import { Monitor, X } from 'lucide-react';
import { formatShortVNDate } from '../../lib/date';
import type { AppSettings, ScheduleItem } from '../../types';
import { ScheduleBoard } from '../ScheduleBoard';

interface PreviewModalProps {
  isOpen: boolean;
  workDate: string;
  items: ScheduleItem[];
  settings: AppSettings;
  onClose: () => void;
}

export function PreviewModal({
  isOpen,
  workDate,
  items,
  settings,
  onClose,
}: PreviewModalProps) {
  if (!isOpen) return null;

  const [yy, mm, dd] = workDate.split('-').map(Number);
  const previewNow = new Date(Date.UTC(yy, mm - 1, dd, 8, 30, 0));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs">
      <div className="flex w-full max-w-6xl flex-col overflow-hidden rounded-2xl bg-slate-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3 text-white">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Monitor size={18} className="text-sky-400" />
            <span>Xem trước màn hình TV (16:9) — {formatShortVNDate(workDate)}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-4">
          <div className="aspect-video w-full overflow-hidden rounded-lg border border-slate-700 bg-white shadow-inner">
            <ScheduleBoard
              items={items}
              settings={settings}
              now={previewNow}
              workDate={workDate}
              isPreview
            />
          </div>
        </div>
      </div>
    </div>
  );
}
