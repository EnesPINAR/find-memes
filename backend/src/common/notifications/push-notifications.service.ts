import { Injectable, Logger } from '@nestjs/common';
import { Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  AdminPermissionKey,
  resolveAdminPermissions,
} from '../constants/admin-permissions';

export interface PushNotificationPayload {
  title: string;
  body: string;
  data?: Record<string, any>;
}

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';
const EXPO_PUSH_TOKEN_REGEX = /^Expo(nent)?PushToken\[.+\]$/;

@Injectable()
export class PushNotificationsService {
  private readonly logger = new Logger(PushNotificationsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async sendPushToUser(
    userId: string,
    payload: PushNotificationPayload,
  ): Promise<void> {
    if (!userId) return;

    try {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: {
          notificationsEnabled: true,
          expoPushToken: true,
        },
      });

      if (!user?.notificationsEnabled || !user?.expoPushToken) {
        return;
      }

      if (!EXPO_PUSH_TOKEN_REGEX.test(user.expoPushToken)) {
        return;
      }

      const response = await fetch(EXPO_PUSH_URL, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Accept-encoding': 'gzip, deflate',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          to: user.expoPushToken,
          sound: 'default',
          title: payload.title,
          body: payload.body,
          data: payload.data || {},
          channelId: 'default',
        }),
      });

      if (!response.ok) {
        this.logger.warn(
          `Expo Push API returned HTTP ${response.status} for user ${userId}`,
        );
        return;
      }

      const json = (await response.json().catch(() => null)) as any;
      const ticket = Array.isArray(json?.data) ? json.data[0] : json?.data;

      if (ticket?.status === 'error') {
        const errCode = ticket?.details?.error;
        this.logger.warn(
          `Expo Push ticket error (${errCode || 'unknown'}) for user ${userId}: ${ticket?.message || ''}`,
        );
        if (errCode === 'DeviceNotRegistered') {
          await this.prisma.user
            .update({
              where: { id: userId },
              data: { expoPushToken: null },
            })
            .catch(() => {});
        }
      }
    } catch (err: any) {
      this.logger.warn(
        `Failed to send push notification to user ${userId}: ${err?.message || err}`,
      );
    }
  }

  async createAndPushNotification(params: {
    userId: string;
    type: string;
    title: string;
    message: string;
    targetType?: string;
    targetId?: string;
  }): Promise<void> {
    if (!params.userId) return;
    try {
      await this.prisma.notification.create({
        data: {
          userId: params.userId,
          type: params.type,
          title: params.title,
          message: params.message,
          ...(params.targetType ? { targetType: params.targetType } : {}),
          ...(params.targetId ? { targetId: params.targetId } : {}),
        },
      });
    } catch (err: any) {
      this.logger.warn(
        `Failed to persist notification for user ${params.userId}: ${err?.message || err}`,
      );
    }

    void this.sendPushToUser(params.userId, {
      title: params.title,
      body: params.message,
      data: {
        type: params.type,
        ...(params.targetType ? { targetType: params.targetType } : {}),
        ...(params.targetId ? { targetId: params.targetId } : {}),
      },
    });
  }

  async notifyAdminsByPermission(
    permission: AdminPermissionKey,
    params: {
      type: string;
      title: string;
      message: string;
      targetType?: string;
      targetId?: string;
      excludeUserId?: string;
    },
  ): Promise<void> {
    try {
      const staff = await this.prisma.user.findMany({
        where: {
          role: { in: [Role.ADMIN, Role.CEO] },
          isActive: true,
          deletedAt: null,
        },
        select: {
          id: true,
          role: true,
          adminPermissions: true,
        },
      });

      const targets = staff.filter((u) => {
        if (params.excludeUserId && u.id === params.excludeUserId) {
          return false;
        }
        const perms = resolveAdminPermissions(u.role, u.adminPermissions);
        return Boolean(perms[permission]);
      });

      await Promise.all(
        targets.map((admin) =>
          this.createAndPushNotification({
            userId: admin.id,
            type: params.type,
            title: params.title,
            message: params.message,
            targetType: params.targetType || 'admin_queue',
            targetId: params.targetId,
          }),
        ),
      );
    } catch (err: any) {
      this.logger.warn(
        `Failed to notify admins for ${permission}: ${err?.message || err}`,
      );
    }
  }
}
