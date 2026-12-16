import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { PushNotificationsService } from '../../common/notifications/push-notifications.service';
import { CreateReportDto } from './dto/create-report.dto';
import { ReportStatus } from '@prisma/client';

@Injectable()
export class ReportsService {
  constructor(
    private prisma: PrismaService,
    private pushNotifications: PushNotificationsService,
  ) {}

  async createReport(userId: string, dto: CreateReportDto) {
    const meme = await this.prisma.meme.findUnique({
      where: { id: dto.memeId },
    });

    if (!meme) {
      throw new NotFoundException('Şikayet edilmek istenen meme bulunamadı');
    }

    const report = await this.prisma.report.create({
      data: {
        memeId: dto.memeId,
        reporterId: userId,
        reason: dto.reason.trim(),
        description: dto.description?.trim(),
        status: ReportStatus.PENDING,
      },
    });

    void this.pushNotifications.notifyAdminsByPermission('manageReports', {
      type: 'system',
      title: 'Yeni Şikayet / Rapor 🚩',
      message: `"${meme.title}" meme'i şikayet edildi (${dto.reason.trim()}).`,
      targetType: 'admin_queue',
      targetId: report.id,
      excludeUserId: userId,
    });

    return {
      message: 'Şikayetiniz alındı, moderasyon ekibimiz inceleyecektir',
      reportId: report.id,
    };
  }
}
