import { SetMetadata } from '@nestjs/common';
import { AdminPermissionKey } from '../constants/admin-permissions';

export const ADMIN_PERMISSIONS_KEY = 'admin_permissions';
export const RequireAdminPermission = (...permissions: AdminPermissionKey[]) =>
  SetMetadata(ADMIN_PERMISSIONS_KEY, permissions);
