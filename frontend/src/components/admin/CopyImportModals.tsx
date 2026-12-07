import { Download, FileSpreadsheet, Upload, X } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { schedulesApi } from '../../lib/api';
import { addDays, formatShortVNDate } from '../../lib/date';
import type { ParsedImportRow } from '../../types';

interface CopyScheduleModalProps {
  isOpen: boolean;
  targetDate: string;
  onClose: () => void;
  onCopied: (count: number) => Promise<void>;
}

export function CopyScheduleModal({
  isOpen,
  targetDate,
  onClose,
  onCopied,
}: CopyScheduleModalProps) {
  const [sourceDate, setSourceDate] = useState(() => addDays(targetDate, -1));
  const [mode, setMode] = useState<'replace' | 'append'>('append');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await schedulesApi.copy(sourceDate, targetDate, mode);
      await onCopied(res.copiedCount);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sao chép lịch thất bại.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h3 className="text-base font-bold text-slate-900">Sao chép lịch từ ngày khác</h3>
          <button type="button" onClick={onClose} className="rounded-lg p-1 text-slate-500 hover:bg-slate-100">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="rounded-lg bg-slate-50 px-3.5 py-2.5 text-sm text-slate-700">
            Ngày đích đang chọn: <strong>{formatShortVNDate(targetDate)}</strong>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
              Chọn ngày nguồn để lấy lịch
            </label>
            <input
              type="date"
              value={sourceDate}
              onChange={(e) => setSourceDate(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none"
            />
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                onClick={() => setSourceDate(addDays(targetDate, -1))}
                className="rounded border border-slate-200 px-2.5 py-1 text-xs text-slate-700 hover:bg-slate-50"
              >
                Ngày hôm trước
              </button>
              <button
                type="button"
                onClick={() => setSourceDate(addDays(targetDate, -7))}
                className="rounded border border-slate-200 px-2.5 py-1 text-xs text-slate-700 hover:bg-slate-50"
              >
                Cùng thứ tuần trước
              </button>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">Cách thức chép</label>
            <div className="space-y-2 text-sm">
              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 p-2.5">
                <input
                  type="radio"
                  checked={mode === 'append'}
                  onChange={() => setMode('append')}
                />
                <span>Thêm nối tiếp vào lịch ngày đích</span>
              </label>
              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 p-2.5">
                <input
                  type="radio"
                  checked={mode === 'replace'}
                  onChange={() => setMode('replace')}
                />
                <span>Thay thế toàn bộ lịch cũ ở ngày đích</span>
              </label>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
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
              className="rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-60"
            >
              {submitting ? 'Đang sao chép...' : 'Sao chép ngay'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface ImportExcelModalProps {
  isOpen: boolean;
  fallbackDate: string;
  onClose: () => void;
  onImported: (count: number) => Promise<void>;
}

export function ImportExcelModal({
  isOpen,
  fallbackDate,
  onClose,
  onImported,
}: ImportExcelModalProps) {
  const [rows, setRows] = useState<ParsedImportRow[] | null>(null);
  const [mode, setMode] = useState<'replace_dates' | 'append'>('append');
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleFileChange = async (file: File | null) => {
    if (!file) return;
    setError('');
    setLoading(true);
    try {
      const res = await schedulesApi.previewImport(file, fallbackDate);
      setRows(res.rows);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể đọc file Excel.');
      setRows(null);
    } finally {
      setLoading(false);
    }
  };

  const validRows = rows?.filter((r) => !r.error) ?? [];

  const handleConfirm = async () => {
    if (validRows.length === 0) return;
    setError('');
    setSubmitting(true);
    try {
      const res = await schedulesApi.confirmImport(
        validRows.map((r) => ({
          workDate: r.workDate,
          attendee: r.attendee,
          content: r.content,
          timeDisplay: r.timeDisplay,
          startTime: r.startTime,
          endTime: r.endTime,
          location: r.location,
          status: r.status,
        })),
        mode,
      );
      await onImported(res.importedCount);
      setRows(null);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lưu dữ liệu import thất bại.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="text-emerald-600" size={20} />
            <h3 className="text-base font-bold text-slate-900">Import Lịch từ File Excel / CSV</h3>
          </div>
          <button
            type="button"
            onClick={() => {
              setRows(null);
              onClose();
            }}
            className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
          >
            <X size={18} />
          </button>
        </div>

        <div className="space-y-4 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="text-sm text-slate-700">
              <p className="font-semibold text-slate-900">Bước 1: Chuẩn bị file đúng mẫu 4 cột</p>
              <p className="text-xs text-slate-600">
                Các cột gồm: Ngày, Người dự, Nội dung, Thời gian, Nơi tham dự.
              </p>
            </div>
            <a
              href="/api/admin/schedules/template"
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-600 bg-white px-3.5 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
            >
              <Download size={15} />
              <span>Tải file mẫu (.xlsx)</span>
            </a>
          </div>

          <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 p-6 text-center transition hover:border-sky-400 hover:bg-sky-50/40">
            <Upload className="mb-2 text-sky-600" size={26} />
            <span className="text-sm font-semibold text-slate-800">
              {loading ? 'Đang đọc file...' : 'Bước 2: Chọn file .xlsx hoặc .csv từ máy tính'}
            </span>
            <span className="mt-1 text-xs text-slate-500">
              Nếu cột Ngày bị bỏ trống, hệ thống tự gán vào ngày {fallbackDate}
            </span>
            <input
              type="file"
              accept=".xlsx,.csv"
              className="hidden"
              onChange={(e) => void handleFileChange(e.target.files?.[0] ?? null)}
            />
          </label>

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
              {error}
            </div>
          )}

          {rows && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span>
                  Tổng số dòng đọc được: <strong>{rows.length}</strong> (Hợp lệ:{' '}
                  <strong className="text-emerald-700">{validRows.length}</strong>, Lỗi:{' '}
                  <strong className="text-red-600">{rows.length - validRows.length}</strong>)
                </span>
                <select
                  value={mode}
                  onChange={(e) => setMode(e.target.value as 'replace_dates' | 'append')}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium"
                >
                  <option value="append">Thêm nối tiếp vào các ngày hiện có</option>
                  <option value="replace_dates">Ghi đè lịch cũ của những ngày có trong file</option>
                </select>
              </div>

              <div className="max-h-64 overflow-auto rounded-lg border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 font-semibold text-slate-700">
                    <tr>
                      <th className="px-3 py-2">Dòng</th>
                      <th className="px-3 py-2">Ngày</th>
                      <th className="px-3 py-2">Người dự</th>
                      <th className="px-3 py-2">Nội dung</th>
                      <th className="px-3 py-2">Thời gian</th>
                      <th className="px-3 py-2">Nơi tham dự</th>
                      <th className="px-3 py-2">Kiểm tra</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {rows.map((r) => (
                      <tr key={r.rowNumber} className={r.error ? 'bg-red-50' : 'bg-white'}>
                        <td className="px-3 py-2 text-slate-500">{r.rowNumber}</td>
                        <td className="px-3 py-2 whitespace-nowrap">{r.workDate}</td>
                        <td className="px-3 py-2">{r.attendee}</td>
                        <td className="px-3 py-2">{r.content}</td>
                        <td className="px-3 py-2 whitespace-nowrap">{r.timeDisplay}</td>
                        <td className="px-3 py-2">{r.location}</td>
                        <td className="px-3 py-2">
                          {r.error ? (
                            <span className="font-medium text-red-600">{r.error}</span>
                          ) : (
                            <span className="font-medium text-emerald-700">Hợp lệ</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setRows(null);
                    onClose();
                  }}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Đóng
                </button>
                <button
                  type="button"
                  disabled={validRows.length === 0 || submitting}
                  onClick={handleConfirm}
                  className="rounded-lg bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  {submitting ? 'Đang lưu...' : `Lưu ${validRows.length} dòng hợp lệ`}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
