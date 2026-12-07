export type ScheduleStatus = 'normal' | 'important' | 'postponed' | 'cancelled';

export interface ScheduleItem {
  id: number;
  workDate: string;
  attendee: string;
  content: string;
  timeDisplay: string;
  startTime: string | null;
  endTime: string | null;
  location: string;
  sortOrder: number;
  status: ScheduleStatus;
  createdAt?: string;
  updatedAt?: string;
}

export type DisplayTheme = 'sky_blue' | 'red_admin' | 'dark';
export type FontScale = 'normal' | 'large' | 'xlarge';

export interface AppSettings {
  id: number;
  bannerTitle: string;
  theme: DisplayTheme;
  fontScale: FontScale;
  showDateTime: boolean;
  showLunarDate: boolean;
  highlightCurrent: boolean;
  autoPageSeconds: number;
  rowsPerPage: number;
  tickerEnabled: boolean;
  tickerText: string;
  updatedAt?: string;
}

export interface AdminUser {
  id: number;
  username: string;
  usingDefaultPassword: boolean;
}

export interface PublicTodayResponse {
  workDate: string;
  items: ScheduleItem[];
  settings: AppSettings;
  serverTime: string;
}

export interface AdminSchedulesResponse {
  workDate: string;
  items: ScheduleItem[];
  activeDatesInMonth: string[];
  suggestions: {
    attendees: string[];
    locations: string[];
  };
}

export interface ParsedImportRow {
  rowNumber: number;
  workDate: string;
  attendee: string;
  content: string;
  timeDisplay: string;
  startTime: string | null;
  endTime: string | null;
  location: string;
  status: ScheduleStatus;
  error?: string;
}
