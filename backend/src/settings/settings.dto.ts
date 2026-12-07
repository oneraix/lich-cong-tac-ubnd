import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class UpdateSettingsDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'Tiêu đề hiển thị không được để trống.' })
  @MaxLength(200, { message: 'Tiêu đề hiển thị tối đa 200 ký tự.' })
  bannerTitle?: string;

  @IsOptional()
  @IsIn(['sky_blue', 'red_admin', 'dark'])
  theme?: string;

  @IsOptional()
  @IsIn(['normal', 'large', 'xlarge'])
  fontScale?: string;

  @IsOptional()
  @IsBoolean()
  showDateTime?: boolean;

  @IsOptional()
  @IsBoolean()
  showLunarDate?: boolean;

  @IsOptional()
  @IsBoolean()
  highlightCurrent?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(5)
  @Max(120)
  autoPageSeconds?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(20)
  rowsPerPage?: number;

  @IsOptional()
  @IsBoolean()
  tickerEnabled?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(1000, { message: 'Nội dung chữ chạy tối đa 1000 ký tự.' })
  tickerText?: string;
}
