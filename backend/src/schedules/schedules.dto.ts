import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  ValidateNested,
} from 'class-validator';

export const SCHEDULE_STATUSES = ['normal', 'important', 'postponed', 'cancelled'] as const;
export type ScheduleStatus = (typeof SCHEDULE_STATUSES)[number];

export class CreateScheduleDto {
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'Ngày phải có định dạng YYYY-MM-DD.' })
  workDate!: string;

  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập Người dự.' })
  @MaxLength(200, { message: 'Người dự tối đa 200 ký tự.' })
  attendee!: string;

  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập Nội dung công tác.' })
  @MaxLength(1000, { message: 'Nội dung công tác tối đa 1000 ký tự.' })
  content!: string;

  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập Thời gian.' })
  @MaxLength(100, { message: 'Thời gian tối đa 100 ký tự.' })
  timeDisplay!: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  startTime?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  endTime?: string | null;

  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập Nơi tham dự.' })
  @MaxLength(300, { message: 'Nơi tham dự tối đa 300 ký tự.' })
  location!: string;

  @IsOptional()
  @IsIn(SCHEDULE_STATUSES, { message: 'Trạng thái không hợp lệ.' })
  status?: ScheduleStatus;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  sortOrder?: number;
}

export class UpdateScheduleDto {
  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'Ngày phải có định dạng YYYY-MM-DD.' })
  workDate?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'Người dự không được để trống.' })
  @MaxLength(200, { message: 'Người dự tối đa 200 ký tự.' })
  attendee?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'Nội dung không được để trống.' })
  @MaxLength(1000, { message: 'Nội dung tối đa 1000 ký tự.' })
  content?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'Thời gian không được để trống.' })
  @MaxLength(100, { message: 'Thời gian tối đa 100 ký tự.' })
  timeDisplay?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  startTime?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  endTime?: string | null;

  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'Nơi tham dự không được để trống.' })
  @MaxLength(300, { message: 'Nơi tham dự tối đa 300 ký tự.' })
  location?: string;

  @IsOptional()
  @IsIn(SCHEDULE_STATUSES, { message: 'Trạng thái không hợp lệ.' })
  status?: ScheduleStatus;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  sortOrder?: number;
}

export class ReorderSchedulesDto {
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'Ngày phải có định dạng YYYY-MM-DD.' })
  workDate!: string;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(500, { message: 'Tối đa 500 mục trong một lần sắp xếp.' })
  @Type(() => Number)
  @IsInt({ each: true })
  orderedIds!: number[];
}

export class CopySchedulesDto {
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'Ngày nguồn phải có định dạng YYYY-MM-DD.' })
  sourceDate!: string;

  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'Ngày đích phải có định dạng YYYY-MM-DD.' })
  targetDate!: string;

  @IsIn(['replace', 'append'])
  mode!: 'replace' | 'append';
}

export class ConfirmImportDto {
  @IsArray()
  @ArrayMinSize(1, { message: 'Không có dòng dữ liệu nào để lưu.' })
  @ArrayMaxSize(500, { message: 'Tối đa 500 dòng dữ liệu mỗi lần nhập.' })
  @ValidateNested({ each: true })
  @Type(() => CreateScheduleDto)
  items!: CreateScheduleDto[];

  @IsIn(['replace_dates', 'append'])
  mode!: 'replace_dates' | 'append';
}
