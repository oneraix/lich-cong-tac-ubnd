import { KeyRound, Save } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { authApi, settingsApi } from '../../lib/api';
import type { AppSettings, DisplayTheme, FontScale } from '../../types';

interface SettingsPanelProps {
  settings: AppSettings;
  onSettingsUpdated: (settings: AppSettings) => void;
  onPasswordChanged: () => void;
}

const THEME_CHOICES: Array<{
  id: DisplayTheme;
  name: string;
  desc: string;
  swatch: string;
}> = [
  {
    id: 'sky_blue',
    name: 'Xanh Hành chính chuẩn (Mặc định)',
    desc: 'Tông xanh cơ quan Nhà nước trang nhã, nền trắng - xanh dịu tương phản cao.',
    swatch: 'bg-[#0B5FA5]',
  },
  {
    id: 'red_admin',
    name: 'Đỏ - Vàng Hành chính',
    desc: 'Trang trọng, nổi bật phù hợp hội nghị hoặc ngày lễ lớn.',
    swatch: 'bg-[#B91C1C]',
  },
  {
    id: 'dark',
    name: 'Nền tối (Dark TV/LED)',
    desc: 'Dịu mắt cho màn hình LED cỡ lớn hoặc sảnh thiếu sáng.',
    swatch: 'bg-[#0F172A]',
  },
];

export function SettingsPanel({
  settings,
  onSettingsUpdated,
  onPasswordChanged,
}: SettingsPanelProps) {
  const [form, setForm] = useState<AppSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [settingsMsg, setSettingsMsg] = useState('');
  const [settingsErr, setSettingsErr] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwSaving, setPwSaving] = useState(false);
  const [pwMsg, setPwMsg] = useState('');
  const [pwErr, setPwErr] = useState('');

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    setSettingsMsg('');
    setSettingsErr('');
    setSaving(true);
    try {
      const res = await settingsApi.update({
        bannerTitle: form.bannerTitle,
        theme: form.theme,
        fontScale: form.fontScale,
        showDateTime: form.showDateTime,
        showLunarDate: form.showLunarDate,
        highlightCurrent: form.highlightCurrent,
        autoPageSeconds: form.autoPageSeconds,
        rowsPerPage: form.rowsPerPage,
        tickerEnabled: form.tickerEnabled,
        tickerText: form.tickerText,
      });
      onSettingsUpdated(res.settings);
      setSettingsMsg('Đã lưu cài đặt và tự động cập nhật lên các màn hình TV.');
    } catch (err) {
      setSettingsErr(err instanceof Error ? err.message : 'Lưu cài đặt thất bại.');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    setPwMsg('');
    setPwErr('');
    if (newPassword !== confirmPassword) {
      setPwErr('Mật khẩu xác nhận không khớp.');
      return;
    }
    setPwSaving(true);
    try {
      const res = await authApi.changePassword(currentPassword, newPassword);
      setPwMsg(res.message);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      onPasswordChanged();
    } catch (err) {
      setPwErr(err instanceof Error ? err.message : 'Đổi mật khẩu thất bại.');
    } finally {
      setPwSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      {/* Cài đặt hiển thị */}
      <form
        onSubmit={handleSaveSettings}
        className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h2 className="text-lg font-bold text-slate-900">Cài đặt Giao diện Trình chiếu TV</h2>
        </div>

        {settingsMsg && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800">
            {settingsMsg}
          </div>
        )}
        {settingsErr && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
            {settingsErr}
          </div>
        )}

        <div>
          <label className="mb-1.5 block text-sm font-semibold text-slate-700">
            Tiêu đề thanh banner trên TV
          </label>
          <input
            type="text"
            value={form.bannerTitle}
            onChange={(e) => setForm({ ...form, bannerTitle: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm font-medium focus:border-sky-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-semibold text-slate-700">Chủ đề màu sắc</label>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {THEME_CHOICES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setForm({ ...form, theme: t.id })}
                className={`flex flex-col items-start rounded-xl border p-3 text-left transition ${
                  form.theme === t.id
                    ? 'border-sky-600 bg-sky-50 ring-2 ring-sky-500/20'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <span className={`mb-2 h-4 w-full rounded ${t.swatch}`} />
                <span className="text-xs font-bold text-slate-900">{t.name}</span>
                <span className="mt-1 text-[11px] text-slate-500">{t.desc}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">Cỡ chữ TV</label>
            <select
              value={form.fontScale}
              onChange={(e) => setForm({ ...form, fontScale: e.target.value as FontScale })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="normal">Tiêu chuẩn</option>
              <option value="large">Lớn</option>
              <option value="xlarge">Rất lớn</option>
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
              Chu kỳ lật trang (giây)
            </label>
            <input
              type="number"
              min={5}
              max={120}
              value={form.autoPageSeconds}
              onChange={(e) =>
                setForm({ ...form, autoPageSeconds: Math.max(5, Number(e.target.value) || 12) })
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
              Số dòng/trang (0 = Mặc định 3 hàng/trang)
            </label>
            <input
              type="number"
              min={0}
              max={20}
              value={form.rowsPerPage}
              onChange={(e) =>
                setForm({ ...form, rowsPerPage: Math.max(0, Number(e.target.value) || 0) })
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 px-4 py-3">
            <div>
              <p className="text-sm font-semibold text-slate-800">Hiển thị Ngày & Đồng hồ</p>
              <p className="text-xs text-slate-500">Thanh ngày tháng & đồng hồ ở cuối màn hình TV</p>
            </div>
            <input
              type="checkbox"
              checked={form.showDateTime}
              onChange={(e) => setForm({ ...form, showDateTime: e.target.checked })}
              className="h-4 w-4 accent-sky-600"
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 px-4 py-3">
            <div>
              <p className="text-sm font-semibold text-slate-800">Hiển thị Ngày Âm lịch</p>
              <p className="text-xs text-slate-500">Hiện thêm ngày Âm lịch bên cạnh Dương lịch</p>
            </div>
            <input
              type="checkbox"
              checked={form.showLunarDate}
              onChange={(e) => setForm({ ...form, showLunarDate: e.target.checked })}
              className="h-4 w-4 accent-sky-600"
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 px-4 py-3">
            <div>
              <p className="text-sm font-semibold text-slate-800">Nhấn mạnh lịch đang diễn ra</p>
              <p className="text-xs text-slate-500">Tô sáng dòng khớp khung giờ hiện tại</p>
            </div>
            <input
              type="checkbox"
              checked={form.highlightCurrent}
              onChange={(e) => setForm({ ...form, highlightCurrent: e.target.checked })}
              className="h-4 w-4 accent-sky-600"
            />
          </label>
        </div>

        {/* Thông báo chạy chữ */}
        <div className="space-y-2 rounded-xl border border-slate-200 p-4">
          <label className="flex cursor-pointer items-center justify-between">
            <span className="text-sm font-semibold text-slate-800">
              Dải thông báo chạy chữ cuối màn hình
            </span>
            <input
              type="checkbox"
              checked={form.tickerEnabled}
              onChange={(e) => setForm({ ...form, tickerEnabled: e.target.checked })}
              className="h-4 w-4 accent-sky-600"
            />
          </label>
          <input
            type="text"
            value={form.tickerText}
            onChange={(e) => setForm({ ...form, tickerText: e.target.value })}
            placeholder="Ví dụ: Bộ phận Một cửa làm việc từ 07h30 đến 11h30 và 13h30 đến 17h00..."
            className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-sky-500 focus:outline-none"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-60"
          >
            <Save size={16} />
            <span>{saving ? 'Đang lưu...' : 'Lưu cài đặt'}</span>
          </button>
        </div>
      </form>

      {/* Đổi mật khẩu */}
      <form
        onSubmit={handleChangePassword}
        className="h-fit space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <KeyRound size={18} className="text-sky-600" />
          <h2 className="text-base font-bold text-slate-900">Đổi mật khẩu Admin</h2>
        </div>

        {pwMsg && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
            {pwMsg}
          </div>
        )}
        {pwErr && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {pwErr}
          </div>
        )}

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">Mật khẩu hiện tại</label>
          <input
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">Mật khẩu mới</label>
          <input
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            Nhập lại mật khẩu mới
          </label>
          <input
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={pwSaving}
          className="w-full rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
        >
          {pwSaving ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}
        </button>
      </form>
    </div>
  );
}
