import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { getVietnamDateString } from '../common/date.util';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  async onModuleInit(): Promise<void> {
    await this.$connect();
    await this.ensureInitialData();
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }

  /**
   * Seeds default Admin account, AppSettings, and initial sample items on a fresh database.
   */
  private async ensureInitialData(): Promise<void> {
    const defaultUsername = process.env.ADMIN_USERNAME || 'admin';
    const defaultPassword = process.env.ADMIN_PASSWORD || 'Admin@123';

    const existingAdmin = await this.adminUser.findFirst();
    if (!existingAdmin) {
      const passwordHash = await bcrypt.hash(defaultPassword, 10);
      await this.adminUser.create({
        data: {
          id: 1,
          username: defaultUsername,
          passwordHash,
        },
      });
      this.logger.log(`Created default admin account "${defaultUsername}".`);
    }

    const existingSettings = await this.appSettings.findUnique({ where: { id: 1 } });
    if (!existingSettings) {
      await this.appSettings.create({
        data: {
          id: 1,
          bannerTitle: 'LỊCH CÔNG TÁC CỦA THƯỜNG TRỰC ỦY BAN NHÂN DÂN XÃ',
          theme: 'sky_blue',
          fontScale: 'normal',
          showDateTime: true,
          showLunarDate: false,
          highlightCurrent: true,
          autoPageSeconds: 12,
          rowsPerPage: 0,
          tickerEnabled: false,
          tickerText: '',
        },
      });

      const scheduleCount = await this.scheduleItem.count();
      if (scheduleCount === 0) {
        const today = getVietnamDateString();
        await this.scheduleItem.createMany({
          data: [
            {
              workDate: today,
              attendee: 'Thường trực UBND xã',
              content:
                'Dự Hội thảo “Phát triển sản xuất hoa, cây cảnh và sinh vật cảnh gắn với kết nối thị trường trên địa bàn Thành phố Hồ Chí Minh”',
              timeDisplay: '08h00 – 11h30',
              startTime: '08:00',
              endTime: '11:30',
              location: 'Hội trường Hội Liên hiệp Khoa học và Kỹ thuật Thành phố Hồ Chí Minh',
              sortOrder: 1,
              status: 'normal',
            },
            {
              workDate: today,
              attendee: 'Ông Nguyễn Văn Nhựt',
              content:
                'Làm việc với lãnh đạo Phòng Văn hóa - Xã hội xã và Trạm Y tế về các nhiệm vụ, chỉ tiêu năm 2027',
              timeDisplay: '08h00 – 10h00',
              startTime: '08:00',
              endTime: '10:00',
              location: 'Phòng họp số 1',
              sortOrder: 2,
              status: 'normal',
            },
            {
              workDate: today,
              attendee: 'Ông Võ Hoàng Trung Dũng',
              content: 'Họp Tổ vận hành IOC',
              timeDisplay: '08h00 – 11h30',
              startTime: '08:00',
              endTime: '11:30',
              location: 'Phòng họp số 2',
              sortOrder: 3,
              status: 'normal',
            },
          ],
        });
        this.logger.log(`Seeded sample daily schedule items for ${today}.`);
      }
    }
  }
}
