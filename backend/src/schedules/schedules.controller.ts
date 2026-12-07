import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  Query,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import { memoryStorage } from 'multer';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { getVietnamDateString } from '../common/date.util';
import {
  ConfirmImportDto,
  CopySchedulesDto,
  CreateScheduleDto,
  ReorderSchedulesDto,
  UpdateScheduleDto,
} from './schedules.dto';
import { SchedulesService } from './schedules.service';

@Controller('api/admin/schedules')
@UseGuards(JwtAuthGuard)
export class SchedulesController {
  constructor(private readonly schedulesService: SchedulesService) {}

  @Get()
  findByDate(@Query('date') date?: string) {
    const targetDate =
      date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : getVietnamDateString();
    return this.schedulesService.findByDate(targetDate);
  }

  @Get('template')
  async downloadTemplate(@Res() res: Response) {
    const buffer = await this.schedulesService.generateTemplateBuffer();
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    res.setHeader('Content-Disposition', 'attachment; filename="mau-lich-cong-tac-ubnd.xlsx"');
    res.send(buffer);
  }

  @Post()
  create(@Body() dto: CreateScheduleDto) {
    return this.schedulesService.create(dto);
  }

  @Patch('reorder')
  reorder(@Body() dto: ReorderSchedulesDto) {
    return this.schedulesService.reorder(dto);
  }

  @Post('copy')
  copy(@Body() dto: CopySchedulesDto) {
    return this.schedulesService.copyFromDate(dto);
  }

  @Post('import/preview')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: 5 * 1024 * 1024, files: 1 },
    }),
  )
  previewImport(
    @UploadedFile() file: Express.Multer.File | undefined,
    @Query('fallbackDate') fallbackDate?: string,
  ) {
    if (!file) {
      throw new BadRequestException('Vui lòng chọn file Excel (.xlsx) hoặc CSV.');
    }
    const targetFallback =
      fallbackDate && /^\d{4}-\d{2}-\d{2}$/.test(fallbackDate)
        ? fallbackDate
        : getVietnamDateString();
    return this.schedulesService.parseExcelUpload(file, targetFallback);
  }

  @Post('import/confirm')
  confirmImport(@Body() dto: ConfirmImportDto) {
    return this.schedulesService.confirmImport(dto);
  }

  @Put(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateScheduleDto) {
    return this.schedulesService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.schedulesService.remove(id);
  }
}
