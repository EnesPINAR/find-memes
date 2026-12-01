import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from '@prisma/client';
import { ADMIN_PERMISSIONS_KEY } from '../decorators/admin-permission.decorator';
import {
  AdminPermissionKey,
  resolveAdminPermissions,
} from '../constants/admin-permissions';

@Injectable()
export class AdminPermissionGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<AdminPermissionKey[]>(
      ADMIN_PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!required || required.length === 0) {
      return true;
    }

    const { user } = context.switchToHttp().getRequest();
    if (!user) {
      throw new ForbiddenException('Bu işlem için yetkiniz bulunmamaktadır');
    }

    if (user.role === Role.CEO) {
      return true;
    }

    if (user.role !== Role.ADMIN) {
      throw new ForbiddenException('Bu işlem için yönetici yetkisi gereklidir');
    }

    const perms = resolveAdminPermissions(user.role, user.adminPermissions);
    const hasAny = required.some((key) => perms[key]);

    if (!hasAny) {
      throw new ForbiddenException(
        'Bu işlem için gerekli yönetici yetkiniz bulunmamaktadır',
      );
    }

    return true;
  }
}
