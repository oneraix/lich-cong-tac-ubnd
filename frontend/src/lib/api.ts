import type {
  AdminSchedulesResponse,
  AdminUser,
  AppSettings,
  ParsedImportRow,
  PublicTodayResponse,
  ScheduleItem,
  ScheduleStatus,
} from '../types';

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function apiRequest<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(url, {
    ...options,
    headers,
    credentials: 'include',
  });

  if (!response.ok) {
    let message = 'Đã xảy ra lỗi khi kết nối máy chủ.';
    try {
      const data = (await response.json()) as { message?: string | string[] };
      if (Array.isArray(data.message)) {
        message = data.message.join(' ');
      } else if (data.message) {
        message = data.message;
      }
    } catch {
      // keep default message
    }
    throw new ApiError(response.status, message);
  }

  return (await response.json()) as T;
}

export const publicApi = {
  getToday: () => apiRequest<PublicTodayResponse>('/api/public/today'),
};

export const authApi = {
  login: (username: string, password: string) =>
    apiRequest<{ user: AdminUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),
  logout: () =>
    apiRequest<{ message: string }>('/api/auth/logout', {
      method: 'POST',
    }),
  me: () => apiRequest<{ user: AdminUser }>('/api/auth/me'),
  changePassword: (currentPassword: string, newPassword: string) =>
    apiRequest<{ message: string }>('/api/auth/password', {
      method: 'PUT',
      body: JSON.stringify({ currentPassword, newPassword }),
    }),
};

export interface ScheduleInputPayload {
  workDate: string;
  attendee: string;
  content: string;
  timeDisplay: string;
  startTime?: string | null;
  endTime?: string | null;
  location: string;
  status?: ScheduleStatus;
}

export const schedulesApi = {
  getByDate: (date: string) =>
    apiRequest<AdminSchedulesResponse>(`/api/admin/schedules?date=${encodeURIComponent(date)}`),

  create: (payload: ScheduleInputPayload) =>
    apiRequest<ScheduleItem>('/api/admin/schedules', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  update: (id: number, payload: Partial<ScheduleInputPayload>) =>
    apiRequest<ScheduleItem>(`/api/admin/schedules/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  remove: (id: number) =>
    apiRequest<{ deletedId: number }>(`/api/admin/schedules/${id}`, {
      method: 'DELETE',
    }),

  reorder: (workDate: string, orderedIds: number[]) =>
    apiRequest<{ workDate: string; orderedIds: number[] }>('/api/admin/schedules/reorder', {
      method: 'PATCH',
      body: JSON.stringify({ workDate, orderedIds }),
    }),

  copy: (sourceDate: string, targetDate: string, mode: 'replace' | 'append') =>
    apiRequest<{ copiedCount: number; targetDate: string }>('/api/admin/schedules/copy', {
      method: 'POST',
      body: JSON.stringify({ sourceDate, targetDate, mode }),
    }),

  previewImport: (file: File, fallbackDate: string) => {
    const formData = new FormData();
    formData.append('file', file);
    return apiRequest<{ rows: ParsedImportRow[]; validCount: number; errorCount: number }>(
      `/api/admin/schedules/import/preview?fallbackDate=${encodeURIComponent(fallbackDate)}`,
      {
        method: 'POST',
        body: formData,
      },
    );
  },

  confirmImport: (items: ScheduleInputPayload[], mode: 'replace_dates' | 'append') =>
    apiRequest<{ importedCount: number; affectedDates: string[] }>(
      '/api/admin/schedules/import/confirm',
      {
        method: 'POST',
        body: JSON.stringify({ items, mode }),
      },
    ),
};

export const settingsApi = {
  get: () =>
    apiRequest<{ settings: AppSettings; connectedDisplays: number }>('/api/admin/settings'),

  update: (payload: Partial<AppSettings>) =>
    apiRequest<{ settings: AppSettings; connectedDisplays: number }>('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
};
