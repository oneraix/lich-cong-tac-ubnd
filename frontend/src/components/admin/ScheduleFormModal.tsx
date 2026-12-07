import { X } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { formatTimeDisplayRange } from '../../lib/date';
import type { ScheduleInputPayload } from '../../lib/api';
import type { ScheduleItem } from '../../types';

interface ScheduleFormModalProps {
  isOpen: boolean;
  workDate: string;
  initialItem: ScheduleItem | null;
  suggestions: { attendees: string[]; locations: string[] };
  onClose: () => void;
  onSubmit: (payload: ScheduleInputPayload) => Promise<void>;
}

export function ScheduleFormModal({
  isOpen,
  workDate,
  initialItem,
  suggestions,
  onClose,
  onSubmit,
}: ScheduleFormModalProps) {
  const [attendee, setAttendee] = useState('');
  const [content, setContent] = useState('');
  const [location, setLocation] = useState('');
  const [timeMode, setTimeMode] = useState<'picker' | 'custom'>('picker');
  const [startTime, setStartTime] = useState('08:00');
  const [endTime, setEndTime] = useState('11:30');
  const [customTime, setCustomTime] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (initialItem) {
      setAttendee(initialItem.attendee);
      setContent(initialItem.content);
      setLocation(initialItem.location);
      if (initialItem.startTime) {
        setTimeMode('picker');
        setStartTime(initialItem.startTime);
        setEndTime(initialItem.endTime ?? '');
        setCustomTime(initialItem.timeDisplay);
      } else {
        setTimeMode('custom');
        setCustomTime(initialItem.timeDisplay);
      }
    } else {
      setAttendee('');
      setContent('');
      setLocation('');
      setTimeMode('picker');
      setStartTime('08:00');
      setEndTime('11:30');
      setCustomTime('');
    }
  }, [isOpen, initialItem]);

  if (!isOpen) return null;

  const computedTimeDisplay =
    timeMode === 'picker' ? formatTimeDisplayRange(startTime, endTime) : customTime.trim();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (!attendee.trim() || !content.trim() || !computedTimeDisplay || !location.trim()) {
      setError('Vui lòng điền đầy đủ 4 thông tin: Người dự, Nội dung, Thời gian, Nơi tham dự.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        workDate,
        attendee: attendee.trim(),
        content: content.trim(),
        timeDisplay: computedTimeDisplay,
        startTime: timeMode === 'picker' && startTime ? startTime : null,
        endTime: timeMode === 'picker' && endTime ? endTime : null,
        location: location.trim(),
        status: 'normal',
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lưu lịch công tác.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 className="text-lg font-bold text-slate-900">
            {initialItem ? 'Chỉnh sửa lịch công tác' : 'Thêm lịch công tác mới'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
              {error}
            </div>
          )}

          {/* Người dự */}
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
              1. Người dự <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={attendee}
              onChange={(e) => setAttendee(e.target.value)}
              placeholder="Ví dụ: Thường trực UBND xã / Ông Nguyễn Văn Nhựt"
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 focus:outline-none"
            />
            {suggestions.attendees.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {suggestions.attendees.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setAttendee(s)}
                    className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs text-slate-700 hover:border-sky-300 hover:bg-sky-50"
                  >
                    + {s}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Nội dung */}
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
              2. Nội dung <span className="text-red-500">*</span>
            </label>
            <textarea
              rows={3}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Nhập nội dung cuộc họp, hội nghị, công tác..."
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 focus:outline-none"
            />
          </div>

          {/* Thời gian */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-sm font-semibold text-slate-700">
                3. Thời gian <span className="text-red-500">*</span>
              </label>
              <button
                type="button"
                onClick={() => {
                  if (timeMode === 'picker') {
                    setCustomTime(computedTimeDisplay);
                    setTimeMode('custom');
                  } else {
                    setTimeMode('picker');
                  }
                }}
                className="text-xs font-medium text-sky-600 hover:underline"
              >
                {timeMode === 'picker' ? 'Nhập chuỗi tự do' : 'Chuyển về chọn giờ'}
              </button>
            </div>

            {timeMode === 'picker' ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:items-center">
                <div>
                  <span className="mb-1 block text-xs text-slate-500">Giờ bắt đầu</span>
                  <input
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none"
                  />
                </div>
                <div>
                  <span className="mb-1 block text-xs text-slate-500">Giờ kết thúc (tùy chọn)</span>
                  <input
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none"
                  />
                </div>
                <div className="rounded-lg bg-sky-50 px-3 py-2 text-sm">
                  <span className="block text-[11px] text-sky-700">Hiển thị trên TV:</span>
                  <span className="font-semibold text-sky-900">
                    {computedTimeDisplay || '—'}
                  </span>
                </div>
              </div>
            ) : (
              <input
                type="text"
                value={customTime}
                onChange={(e) => setCustomTime(e.target.value)}
                placeholder="Ví dụ: 08h00 – 11h30 hoặc Cả ngày"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-sky-500 focus:outline-none"
              />
            )}
          </div>

          {/* Nơi tham dự */}
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
              4. Nơi tham dự <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Ví dụ: Phòng họp số 1 / Hội trường UBND xã"
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 focus:outline-none"
            />
            {suggestions.locations.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {suggestions.locations.map((loc) => (
                  <button
                    key={loc}
                    type="button"
                    onClick={() => setLocation(loc)}
                    className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs text-slate-700 hover:border-sky-300 hover:bg-sky-50"
                  >
                    + {loc}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2.5 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-sky-600 px-5 py-2 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-60"
            >
              {submitting ? 'Đang lưu...' : initialItem ? 'Cập nhật' : 'Lưu lịch mới'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
