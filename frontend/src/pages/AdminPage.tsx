import {
  ArrowDown,
  ArrowUp,
  Calendar,
  Copy,
  Edit3,
  ExternalLink,
  FileSpreadsheet,
  Files,
  LogOut,
  Monitor,
  Plus,
  Settings,
  Trash2,
  Tv,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CopyScheduleModal, ImportExcelModal } from '../components/admin/CopyImportModals';
import { MiniCalendar } from '../components/admin/MiniCalendar';
import { PreviewModal } from '../components/admin/PreviewModal';
import { ScheduleFormModal } from '../components/admin/ScheduleFormModal';
import { SettingsPanel } from '../components/admin/SettingsPanel';
import { ApiError, authApi, schedulesApi, settingsApi } from '../lib/api';
import type { ScheduleInputPayload } from '../lib/api';
import { formatShortVNDate, getVietnamDateStr } from '../lib/date';
import type {
  AdminUser,
  AppSettings,
  ScheduleItem,
} from '../types';

export function AdminPage() {
  const navigate = useNavigate();
  const [user, setUser] = useState<AdminUser | null>(null);
  const [activeTab, setActiveTab] = useState<'schedules' | 'settings'>('schedules');
  const [selectedDate, setSelectedDate] = useState(() => getVietnamDateStr());
  const [items, setItems] = useState<ScheduleItem[]>([]);
  const [activeDates, setActiveDates] = useState<string[]>([]);
  const [suggestions, setSuggestions] = useState<{ attendees: string[]; locations: string[] }>({
    attendees: [],
    locations: [],
  });
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [connectedDisplays, setConnectedDisplays] = useState(0);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string>('');

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ScheduleItem | null>(null);
  const [copyModalOpen, setCopyModalOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ScheduleItem | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 3500);
  }, []);

  const loadSchedules = useCallback(
    async (dateStr: string) => {
      try {
        const res = await schedulesApi.getByDate(dateStr);
        setItems(res.items);
        setActiveDates(res.activeDatesInMonth);
        setSuggestions(res.suggestions);
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          navigate('/admin/login', { replace: true });
        }
      }
    },
    [navigate],
  );

  const loadInitial = useCallback(async () => {
    try {
      const [meRes, settingsRes] = await Promise.all([authApi.me(), settingsApi.get()]);
      setUser(meRes.user);
      setSettings(settingsRes.settings);
      setConnectedDisplays(settingsRes.connectedDisplays);
      await loadSchedules(selectedDate);
    } catch {
      navigate('/admin/login', { replace: true });
    } finally {
      setLoading(false);
    }
  }, [loadSchedules, navigate, selectedDate]);

  useEffect(() => {
    void loadInitial();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Poll connected display count every 15s while on admin
  useEffect(() => {
    const id = window.setInterval(() => {
      settingsApi
        .get()
        .then((res) => setConnectedDisplays(res.connectedDisplays))
        .catch(() => {
          // ignore
        });
    }, 15_000);
    return () => window.clearInterval(id);
  }, []);

  const handleSelectDate = async (dateStr: string) => {
    setSelectedDate(dateStr);
    await loadSchedules(dateStr);
  };

  const handleSaveSchedule = async (payload: ScheduleInputPayload) => {
    if (editingItem) {
      await schedulesApi.update(editingItem.id, payload);
      showToast('Đã cập nhật lịch công tác.');
    } else {
      await schedulesApi.create(payload);
      showToast('Đã thêm lịch công tác mới.');
    }
    await loadSchedules(selectedDate);
  };

  const handleMoveItem = async (index: number, delta: -1 | 1) => {
    const targetIdx = index + delta;
    if (targetIdx < 0 || targetIdx >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(index, 1);
    next.splice(targetIdx, 0, moved);
    setItems(next);
    await schedulesApi.reorder(
      selectedDate,
      next.map((i) => i.id),
    );
    showToast('Đã cập nhật thứ tự hiển thị.');
  };

  const handleDuplicate = async (item: ScheduleItem) => {
    await schedulesApi.create({
      workDate: selectedDate,
      attendee: item.attendee,
      content: item.content,
      timeDisplay: item.timeDisplay,
      startTime: item.startTime,
      endTime: item.endTime,
      location: item.location,
      status: item.status,
    });
    await loadSchedules(selectedDate);
    showToast('Đã nhân bản dòng lịch.');
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    await schedulesApi.remove(deleteTarget.id);
    setDeleteTarget(null);
    await loadSchedules(selectedDate);
    showToast('Đã xóa mục lịch.');
  };

  const handleLogout = async () => {
    await authApi.logout();
    navigate('/admin/login', { replace: true });
  };

  if (loading || !settings) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-100 text-slate-700">
        Đang tải trang quản trị...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white shadow-xs">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-600 text-white">
              <Calendar size={20} />
            </div>
            <div>
              <h1 className="text-base font-bold text-slate-900 sm:text-lg">
                Quản trị Lịch Công tác UBND Xã
              </h1>
              <div className="flex items-center gap-3 text-xs text-slate-500">
                <span>Xin chào: {user?.username}</span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 font-medium text-emerald-700">
                  <Tv size={12} />
                  {connectedDisplays} màn hình TV đang mở
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-semibold text-sky-700 hover:bg-sky-100"
            >
              <ExternalLink size={14} />
              <span>Mở màn hình TV</span>
            </a>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <LogOut size={14} />
              <span>Đăng xuất</span>
            </button>
          </div>
        </div>

        {/* Navigation tabs */}
        <div className="mx-auto flex max-w-7xl gap-1 px-4 sm:px-6">
          <button
            type="button"
            onClick={() => setActiveTab('schedules')}
            className={`inline-flex items-center gap-1.5 border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
              activeTab === 'schedules'
                ? 'border-sky-600 text-sky-700'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Calendar size={16} />
            <span>Quản lý Lịch ngày</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            className={`inline-flex items-center gap-1.5 border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
              activeTab === 'settings'
                ? 'border-sky-600 text-sky-700'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Settings size={16} />
            <span>Cài đặt hiển thị & Tài khoản</span>
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6">
        {user?.usingDefaultPassword && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <span>
              Tài khoản đang sử dụng mật khẩu mặc định. Vui lòng đổi mật khẩu để bảo đảm an toàn.
            </span>
            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className="rounded-lg bg-amber-600 px-3 py-1 text-xs font-semibold text-white hover:bg-amber-700"
            >
              Đổi mật khẩu ngay
            </button>
          </div>
        )}

        {toast && (
          <div className="fixed right-5 bottom-5 z-50 rounded-xl bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-xl">
            {toast}
          </div>
        )}

        {activeTab === 'settings' ? (
          <SettingsPanel
            settings={settings}
            onSettingsUpdated={(next) => setSettings(next)}
            onPasswordChanged={() =>
              setUser((prev) => (prev ? { ...prev, usingDefaultPassword: false } : prev))
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Sidebar chọn ngày & công cụ */}
            <aside className="space-y-4 lg:col-span-3">
              <MiniCalendar
                selectedDate={selectedDate}
                activeDates={activeDates}
                onSelectDate={(d) => void handleSelectDate(d)}
              />

              <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <p className="text-xs font-bold tracking-wide text-slate-500 uppercase">
                  Công cụ nhanh
                </p>
                <button
                  type="button"
                  onClick={() => setPreviewOpen(true)}
                  className="flex w-full items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-left text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Monitor size={16} className="text-sky-600" />
                  <span>Xem trước màn hình TV</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCopyModalOpen(true)}
                  className="flex w-full items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-left text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Copy size={16} className="text-indigo-600" />
                  <span>Sao chép từ ngày khác</span>
                </button>
                <button
                  type="button"
                  onClick={() => setImportModalOpen(true)}
                  className="flex w-full items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-left text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  <FileSpreadsheet size={16} className="text-emerald-600" />
                  <span>Import từ Excel / CSV</span>
                </button>
              </div>
            </aside>

            {/* Danh sách lịch trong ngày */}
            <section className="space-y-4 lg:col-span-9">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <div>
                  <p className="text-xs font-semibold text-sky-700 uppercase">Lịch công tác ngày</p>
                  <h2 className="text-lg font-bold text-slate-900">
                    {formatShortVNDate(selectedDate)}
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => void handleSelectDate(e.target.value)}
                    className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setEditingItem(null);
                      setFormModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-sky-700"
                  >
                    <Plus size={17} />
                    <span>Thêm lịch mới</span>
                  </button>
                </div>
              </div>

              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                {items.length === 0 ? (
                  <div className="p-10 text-center">
                    <p className="text-base font-semibold text-slate-700">
                      Ngày {formatShortVNDate(selectedDate)} chưa có lịch công tác.
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                      Bấm &ldquo;Thêm lịch mới&rdquo;, sao chép từ ngày khác hoặc import file Excel.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-sm">
                      <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold text-slate-600 uppercase">
                        <tr>
                          <th className="w-20 px-3 py-3 text-center">Thứ tự</th>
                          <th className="w-44 px-3 py-3">Người dự</th>
                          <th className="px-3 py-3">Nội dung</th>
                          <th className="w-36 px-3 py-3">Thời gian</th>
                          <th className="w-48 px-3 py-3">Nơi tham dự</th>
                          <th className="w-32 px-3 py-3 text-right">Thao tác</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {items.map((item, idx) => (
                          <tr key={item.id} className="hover:bg-slate-50/80">
                            <td className="px-2 py-3 text-center">
                              <div className="inline-flex items-center gap-0.5">
                                <button
                                  type="button"
                                  disabled={idx === 0}
                                  onClick={() => void handleMoveItem(idx, -1)}
                                  className="rounded p-1 text-slate-500 hover:bg-slate-200 disabled:opacity-30"
                                  title="Đưa lên"
                                >
                                  <ArrowUp size={14} />
                                </button>
                                <button
                                  type="button"
                                  disabled={idx === items.length - 1}
                                  onClick={() => void handleMoveItem(idx, 1)}
                                  className="rounded p-1 text-slate-500 hover:bg-slate-200 disabled:opacity-30"
                                  title="Đưa xuống"
                                >
                                  <ArrowDown size={14} />
                                </button>
                              </div>
                            </td>
                            <td className="px-3 py-3 font-medium text-slate-900">{item.attendee}</td>
                            <td className="px-3 py-3 text-slate-800">{item.content}</td>
                            <td className="px-3 py-3 font-medium whitespace-nowrap text-slate-800">
                              {item.timeDisplay}
                            </td>
                            <td className="px-3 py-3 text-slate-700">{item.location}</td>
                            <td className="px-3 py-3 text-right">
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingItem(item);
                                    setFormModalOpen(true);
                                  }}
                                  className="rounded-lg p-1.5 text-sky-600 hover:bg-sky-50"
                                  title="Chỉnh sửa"
                                >
                                  <Edit3 size={15} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleDuplicate(item)}
                                  className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"
                                  title="Nhân bản"
                                >
                                  <Files size={15} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDeleteTarget(item)}
                                  className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                                  title="Xóa"
                                >
                                  <Trash2 size={15} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </section>
          </div>
        )}
      </main>

      {/* Modals */}
      <ScheduleFormModal
        isOpen={formModalOpen}
        workDate={selectedDate}
        initialItem={editingItem}
        suggestions={suggestions}
        onClose={() => setFormModalOpen(false)}
        onSubmit={handleSaveSchedule}
      />

      <CopyScheduleModal
        isOpen={copyModalOpen}
        targetDate={selectedDate}
        onClose={() => setCopyModalOpen(false)}
        onCopied={async (count) => {
          await loadSchedules(selectedDate);
          showToast(`Đã sao chép ${count} mục lịch.`);
        }}
      />

      <ImportExcelModal
        isOpen={importModalOpen}
        fallbackDate={selectedDate}
        onClose={() => setImportModalOpen(false)}
        onImported={async (count) => {
          await loadSchedules(selectedDate);
          showToast(`Đã import thành công ${count} mục lịch.`);
        }}
      />

      <PreviewModal
        isOpen={previewOpen}
        workDate={selectedDate}
        items={items}
        settings={settings}
        onClose={() => setPreviewOpen(false)}
      />

      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="text-base font-bold text-slate-900">Xác nhận xóa lịch</h3>
            <p className="mt-2 text-sm text-slate-600">
              Bạn có chắc muốn xóa lịch <strong>{deleteTarget.content}</strong> ({deleteTarget.timeDisplay})?
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmDelete()}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
              >
                Xóa
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
