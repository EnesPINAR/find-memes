import { Role } from '@prisma/client';

export type AdminPermissionKey =
  | 'manageUploads'
  | 'manageDeletes'
  | 'manageTags'
  | 'manageReports';

export interface AdminPermissions {
  manageUploads: boolean;
  manageDeletes: boolean;
  manageTags: boolean;
  manageReports: boolean;
}

export const DEFAULT_ADMIN_PERMISSIONS: AdminPermissions = {
  manageUploads: true,
  manageDeletes: true,
  manageTags: true,
  manageReports: true,
};

export const EMPTY_ADMIN_PERMISSIONS: AdminPermissions = {
  manageUploads: false,
  manageDeletes: false,
  manageTags: false,
  manageReports: false,
};

export function resolveAdminPermissions(
  role: Role | string,
  raw?: unknown,
): AdminPermissions {
  if (role === Role.CEO || role === 'CEO') {
    return { ...DEFAULT_ADMIN_PERMISSIONS };
  }
  if (role !== Role.ADMIN && role !== 'ADMIN') {
    return { ...EMPTY_ADMIN_PERMISSIONS };
  }

  const obj =
    raw && typeof raw === 'object' && !Array.isArray(raw)
      ? (raw as Record<string, unknown>)
      : {};

  return {
    manageUploads:
      typeof obj.manageUploads === 'boolean'
        ? obj.manageUploads
        : DEFAULT_ADMIN_PERMISSIONS.manageUploads,
    manageDeletes:
      typeof obj.manageDeletes === 'boolean'
        ? obj.manageDeletes
        : DEFAULT_ADMIN_PERMISSIONS.manageDeletes,
    manageTags:
      typeof obj.manageTags === 'boolean'
        ? obj.manageTags
        : DEFAULT_ADMIN_PERMISSIONS.manageTags,
    manageReports:
      typeof obj.manageReports === 'boolean'
        ? obj.manageReports
        : DEFAULT_ADMIN_PERMISSIONS.manageReports,
  };
}
