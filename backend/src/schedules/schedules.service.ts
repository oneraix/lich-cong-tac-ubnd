import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import ExcelJS from 'exceljs';
import { Readable } from 'stream';
import {
  extractTimeBounds,
  getMonthPrefix,
  getVietnamDateString,
} from '../common/date.util';
import { PrismaService } from '../prisma/prisma.service';
import { RealtimeService } from '../realtime/realtime.service';
import {
  ConfirmImportDto,
  CopySchedulesDto,
  CreateScheduleDto,
  ReorderSchedulesDto,
  ScheduleStatus,
  UpdateScheduleDto,
} from './schedules.dto';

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

const FIXED_ATTENDEE_SUGGESTIONS = [
  'Thường trực UBND xã',
  'Ông Võ Hoàng Trung Dũng',
  'Ông Nguyễn Đức Thịnh',
  'Ông Nguyễn Văn Nhựt',
];

const FIXED_LOCATION_SUGGESTIONS = [
  'Phòng họp số 1',
  'Phòng họp số 2',
  'Hội trường UBND xã',
  'Phòng Tiếp công dân',
];

@Injectable()
export class SchedulesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly realtime: RealtimeService,
  ) {}

  async findByDate(workDate: string) {
    const items = await this.prisma.scheduleItem.findMany({
      where: { workDate },
      orderBy: [{ sortOrder: 'asc' }, { startTime: 'asc' }, { id: 'asc' }],
    });

    const monthPrefix = getMonthPrefix(workDate);
    const monthItems = await this.prisma.scheduleItem.findMany({
      where: { workDate: { startsWith: monthPrefix } },
      select: { workDate: true },
      distinct: ['workDate'],
    });

    return {
      workDate,
      items,
      activeDatesInMonth: monthItems.map((m) => m.workDate),
      suggestions: {
        attendees: FIXED_ATTENDEE_SUGGESTIONS,
        locations: FIXED_LOCATION_SUGGESTIONS,
      },
    };
  }

  async findPublicToday() {
    const today = getVietnamDateString();
    const items = await this.prisma.scheduleItem.findMany({
      where: { workDate: today },
      orderBy: [{ sortOrder: 'asc' }, { startTime: 'asc' }, { id: 'asc' }],
    });
    return { today, items };
  }

  async create(dto: CreateScheduleDto) {
    const bounds = extractTimeBounds(dto.timeDisplay);
    const maxSort = await this.prisma.scheduleItem.aggregate({
      where: { workDate: dto.workDate },
      _max: { sortOrder: true },
    });

    const item = await this.prisma.scheduleItem.create({
      data: {
        workDate: dto.workDate,
        attendee: dto.attendee.trim(),
        content: dto.content.trim(),
        timeDisplay: dto.timeDisplay.trim(),
        startTime: dto.startTime !== undefined ? dto.startTime : bounds.startTime,
        endTime: dto.endTime !== undefined ? dto.endTime : bounds.endTime,
        location: dto.location.trim(),
        status: dto.status ?? 'normal',
        sortOrder: dto.sortOrder ?? (maxSort._max.sortOrder ?? 0) + 1,
      },
    });

    this.realtime.emitScheduleUpdated(item.workDate);
    return item;
  }

  async update(id: number, dto: UpdateScheduleDto) {
    const existing = await this.prisma.scheduleItem.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Không tìm thấy mục lịch công tác.');
    }

    const nextTimeDisplay = dto.timeDisplay?.trim() ?? existing.timeDisplay;
    const bounds =
      dto.timeDisplay !== undefined
        ? extractTimeBounds(nextTimeDisplay)
        : { startTime: existing.startTime, endTime: existing.endTime };

    const updated = await this.prisma.scheduleItem.update({
      where: { id },
      data: {
        workDate: dto.workDate ?? existing.workDate,
        attendee: dto.attendee !== undefined ? dto.attendee.trim() : existing.attendee,
        content: dto.content !== undefined ? dto.content.trim() : existing.content,
        timeDisplay: nextTimeDisplay,
        startTime: dto.startTime !== undefined ? dto.startTime : bounds.startTime,
        endTime: dto.endTime !== undefined ? dto.endTime : bounds.endTime,
        location: dto.location !== undefined ? dto.location.trim() : existing.location,
        status: dto.status ?? existing.status,
        sortOrder: dto.sortOrder ?? existing.sortOrder,
      },
    });

    this.realtime.emitScheduleUpdated(updated.workDate);
    if (existing.workDate !== updated.workDate) {
      this.realtime.emitScheduleUpdated(existing.workDate);
    }
    return updated;
  }

  async remove(id: number) {
    const existing = await this.prisma.scheduleItem.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Không tìm thấy mục lịch công tác.');
    }

    await this.prisma.scheduleItem.delete({ where: { id } });
    this.realtime.emitScheduleUpdated(existing.workDate);
    return { deletedId: id };
  }

  async reorder(dto: ReorderSchedulesDto) {
    await this.prisma.$transaction(
      dto.orderedIds.map((id, index) =>
        this.prisma.scheduleItem.updateMany({
          where: { id, workDate: dto.workDate },
          data: { sortOrder: index + 1 },
        }),
      ),
    );
    this.realtime.emitScheduleUpdated(dto.workDate);
    return { workDate: dto.workDate, orderedIds: dto.orderedIds };
  }

  async copyFromDate(dto: CopySchedulesDto) {
    if (dto.sourceDate === dto.targetDate) {
      throw new BadRequestException('Ngày nguồn và ngày đích không được trùng nhau.');
    }

    const sourceItems = await this.prisma.scheduleItem.findMany({
      where: { workDate: dto.sourceDate },
      orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
    });

    if (sourceItems.length === 0) {
      throw new BadRequestException('Ngày nguồn không có lịch công tác để sao chép.');
    }

    await this.prisma.$transaction(async (tx) => {
      let baseOrder = 0;
      if (dto.mode === 'replace') {
        await tx.scheduleItem.deleteMany({ where: { workDate: dto.targetDate } });
      } else {
        const agg = await tx.scheduleItem.aggregate({
          where: { workDate: dto.targetDate },
          _max: { sortOrder: true },
        });
        baseOrder = agg._max.sortOrder ?? 0;
      }

      await tx.scheduleItem.createMany({
        data: sourceItems.map((item, idx) => ({
          workDate: dto.targetDate,
          attendee: item.attendee,
          content: item.content,
          timeDisplay: item.timeDisplay,
          startTime: item.startTime,
          endTime: item.endTime,
          location: item.location,
          status: item.status,
          sortOrder: baseOrder + idx + 1,
        })),
      });
    });

    this.realtime.emitScheduleUpdated(dto.targetDate);
    return { copiedCount: sourceItems.length, targetDate: dto.targetDate };
  }

  async generateTemplateBuffer(): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('LichCongTac');

    sheet.columns = [
      { header: 'Ngày (YYYY-MM-DD hoặc DD/MM/YYYY)', key: 'workDate', width: 28 },
      { header: 'Người dự', key: 'attendee', width: 28 },
      { header: 'Nội dung', key: 'content', width: 55 },
      { header: 'Thời gian', key: 'timeDisplay', width: 20 },
      { header: 'Nơi tham dự', key: 'location', width: 35 },
      { header: 'Trạng thái', key: 'status', width: 18 },
    ];

    const headerRow = sheet.getRow(1);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF0284C7' },
    };
    headerRow.alignment = { vertical: 'middle', horizontal: 'center' };
    headerRow.height = 28;

    const today = getVietnamDateString();
    sheet.addRows([
      {
        workDate: today,
        attendee: 'Thường trực UBND xã',
        content: 'Hội nghị giao ban đầu tuần đánh giá công tác tuần qua và triển khai nhiệm vụ mới',
        timeDisplay: '08h00 – 10h00',
        location: 'Phòng họp số 1',
        status: 'Bình thường',
      },
      {
        workDate: today,
        attendee: 'Ông Nguyễn Văn Nhựt',
        content: 'Làm việc với Phòng Văn hóa - Xã hội về nhiệm vụ năm tới',
        timeDisplay: '14h00 – 16h30',
        location: 'Phòng họp số 2',
        status: 'Quan trọng',
      },
    ]);

    const raw = await workbook.xlsx.writeBuffer();
    return Buffer.from(raw);
  }

  async parseExcelUpload(
    file: Express.Multer.File,
    fallbackDate: string,
  ): Promise<{ rows: ParsedImportRow[]; validCount: number; errorCount: number }> {
    const workbook = new ExcelJS.Workbook();
    const lowerName = file.originalname.toLowerCase();

    if (lowerName.endsWith('.csv')) {
      await workbook.csv.read(Readable.from(file.buffer));
    } else if (lowerName.endsWith('.xlsx')) {
      await workbook.xlsx.load(file.buffer as unknown as ArrayBuffer);
    } else {
      throw new BadRequestException('Chỉ hỗ trợ định dạng file .xlsx hoặc .csv.');
    }

    const sheet = workbook.worksheets[0];
    if (!sheet) {
      throw new BadRequestException('File không có dữ liệu.');
    }

    const headerMap = this.buildHeaderMap(sheet.getRow(1));
    const rows: ParsedImportRow[] = [];

    sheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return;

      const rawDate = this.extractCellText(row.getCell(headerMap.workDate).value);
      const attendee = this.extractCellText(row.getCell(headerMap.attendee).value);
      const content = this.extractCellText(row.getCell(headerMap.content).value);
      const timeDisplay = this.extractCellText(row.getCell(headerMap.timeDisplay).value);
      const location = this.extractCellText(row.getCell(headerMap.location).value);
      const rawStatus =
        headerMap.status > 0 ? this.extractCellText(row.getCell(headerMap.status).value) : '';

      if (!rawDate && !attendee && !content && !timeDisplay && !location) {
        return;
      }

      if (rows.length >= 500) {
        throw new BadRequestException('File vượt quá giới hạn tối đa 500 dòng dữ liệu mỗi lần nhập.');
      }

      const workDate = rawDate ? this.normalizeImportDate(rawDate) : fallbackDate;
      const errors: string[] = [];
      if (!workDate) errors.push('Ngày không hợp lệ');
      if (!attendee) errors.push('Thiếu Người dự');
      if (!content) errors.push('Thiếu Nội dung');
      if (!timeDisplay) errors.push('Thiếu Thời gian');
      if (!location) errors.push('Thiếu Nơi tham dự');

      const bounds = extractTimeBounds(timeDisplay);
      rows.push({
        rowNumber,
        workDate: workDate || fallbackDate,
        attendee,
        content,
        timeDisplay,
        startTime: bounds.startTime,
        endTime: bounds.endTime,
        location,
        status: this.normalizeStatus(rawStatus),
        error: errors.length > 0 ? errors.join('; ') : undefined,
      });
    });

    if (rows.length === 0) {
      throw new BadRequestException('Không tìm thấy dòng dữ liệu nào trong file.');
    }

    const validCount = rows.filter((r) => !r.error).length;
    return {
      rows,
      validCount,
      errorCount: rows.length - validCount,
    };
  }

  async confirmImport(dto: ConfirmImportDto) {
    const affectedDates = Array.from(new Set(dto.items.map((item) => item.workDate)));

    await this.prisma.$transaction(async (tx) => {
      if (dto.mode === 'replace_dates') {
        await tx.scheduleItem.deleteMany({
          where: { workDate: { in: affectedDates } },
        });
      }

      const maxOrderByDate = new Map<string, number>();
      if (dto.mode === 'append') {
        for (const d of affectedDates) {
          const agg = await tx.scheduleItem.aggregate({
            where: { workDate: d },
            _max: { sortOrder: true },
          });
          maxOrderByDate.set(d, agg._max.sortOrder ?? 0);
        }
      }

      for (const item of dto.items) {
        const nextOrder = (maxOrderByDate.get(item.workDate) ?? 0) + 1;
        maxOrderByDate.set(item.workDate, nextOrder);
        const bounds = extractTimeBounds(item.timeDisplay);

        await tx.scheduleItem.create({
          data: {
            workDate: item.workDate,
            attendee: item.attendee.trim(),
            content: item.content.trim(),
            timeDisplay: item.timeDisplay.trim(),
            startTime: item.startTime ?? bounds.startTime,
            endTime: item.endTime ?? bounds.endTime,
            location: item.location.trim(),
            status: item.status ?? 'normal',
            sortOrder: nextOrder,
          },
        });
      }
    });

    for (const workDate of affectedDates) {
      this.realtime.emitScheduleUpdated(workDate);
    }

    return { importedCount: dto.items.length, affectedDates };
  }

  private buildHeaderMap(headerRow: ExcelJS.Row) {
    const map = {
      workDate: 1,
      attendee: 2,
      content: 3,
      timeDisplay: 4,
      location: 5,
      status: 6,
    };

    let matchedByName = false;
    headerRow.eachCell((cell, colNumber) => {
      const text = this.normalizeText(this.extractCellText(cell.value));
      if (text.includes('ngay')) {
        map.workDate = colNumber;
        matchedByName = true;
      } else if (text.includes('nguoi du') || text.includes('thanh phan') || text.includes('chu tri')) {
        map.attendee = colNumber;
        matchedByName = true;
      } else if (text.includes('noi dung')) {
        map.content = colNumber;
        matchedByName = true;
      } else if (text.includes('thoi gian') || text.includes('gio')) {
        map.timeDisplay = colNumber;
        matchedByName = true;
      } else if (text.includes('noi tham du') || text.includes('dia diem') || text.includes('phong')) {
        map.location = colNumber;
        matchedByName = true;
      } else if (text.includes('trang thai')) {
        map.status = colNumber;
        matchedByName = true;
      }
    });

    if (!matchedByName) {
      return { workDate: 1, attendee: 2, content: 3, timeDisplay: 4, location: 5, status: 6 };
    }
    return map;
  }

  private normalizeText(value: string): string {
    return value
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .trim();
  }

  private extractCellText(value: ExcelJS.CellValue): string {
    if (value === null || value === undefined) return '';
    if (typeof value === 'string') return value.trim();
    if (typeof value === 'number' || typeof value === 'boolean') return String(value).trim();
    if (value instanceof Date) {
      return value.toISOString().slice(0, 10);
    }
    if (typeof value === 'object') {
      if ('richText' in value && Array.isArray(value.richText)) {
        return value.richText.map((part) => part.text).join('').trim();
      }
      if ('text' in value && typeof value.text === 'string') {
        return value.text.trim();
      }
      if ('result' in value && value.result !== undefined) {
        return this.extractCellText(value.result as ExcelJS.CellValue);
      }
    }
    return String(value).trim();
  }

  private normalizeImportDate(raw: string): string | null {
    const clean = raw.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) {
      return clean;
    }
    const vnMatch = clean.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
    if (vnMatch) {
      const dd = vnMatch[1].padStart(2, '0');
      const mm = vnMatch[2].padStart(2, '0');
      const yyyy = vnMatch[3];
      return `${yyyy}-${mm}-${dd}`;
    }
    return null;
  }

  private normalizeStatus(raw: string): ScheduleStatus {
    const clean = this.normalizeText(raw);
    if (clean.includes('quan trong') || clean.includes('khan') || clean === 'important') {
      return 'important';
    }
    if (clean.includes('hoan') || clean === 'postponed') {
      return 'postponed';
    }
    if (clean.includes('huy') || clean === 'cancelled') {
      return 'cancelled';
    }
    return 'normal';
  }
}
