import type { UserRole } from '../types';

export interface RolePermissions {
  id: UserRole;
  labelAr: string;
  labelEn: string;
  descriptionAr: string;
  descriptionEn: string;
  canViewLive: boolean;
  canTakeSnapshot: boolean;
  canRecord: boolean;
  canTriggerMotion: boolean;
  canAddCamera: boolean;
  canManageIpCameras: boolean;
  canBroadcast: boolean;
  canManageBilling: boolean;
}

export const ROLE_PERMS: Record<UserRole, RolePermissions> = {
  owner: {
    id: 'owner',
    labelAr: 'مالك',
    labelEn: 'Owner',
    descriptionAr: 'صلاحيات كاملة تشمل الاشتراكات وكاميرات IP.',
    descriptionEn: 'Full platform control including billing and IP cameras.',
    canViewLive: true,
    canTakeSnapshot: true,
    canRecord: true,
    canTriggerMotion: true,
    canAddCamera: true,
    canManageIpCameras: true,
    canBroadcast: true,
    canManageBilling: true,
  },
  admin: {
    id: 'admin',
    labelAr: 'مدير',
    labelEn: 'Admin',
    descriptionAr: 'إدارة الكاميرات والأحداث واللقطات وMediaMTX.',
    descriptionEn: 'Manage cameras, events, recordings, and MediaMTX.',
    canViewLive: true,
    canTakeSnapshot: true,
    canRecord: true,
    canTriggerMotion: true,
    canAddCamera: true,
    canManageIpCameras: true,
    canBroadcast: true,
    canManageBilling: false,
  },
  supervisor: {
    id: 'supervisor',
    labelAr: 'مشرف',
    labelEn: 'Supervisor',
    descriptionAr: 'المراقبة، التقاط الصور، التسجيل، واختبار الحركة.',
    descriptionEn: 'Live monitoring, snapshots, recording, and motion tests.',
    canViewLive: true,
    canTakeSnapshot: true,
    canRecord: true,
    canTriggerMotion: true,
    canAddCamera: false,
    canManageIpCameras: false,
    canBroadcast: false,
    canManageBilling: false,
  },
  viewer: {
    id: 'viewer',
    labelAr: 'مشاهد',
    labelEn: 'Viewer',
    descriptionAr: 'عرض البث المباشر فقط بدون تعديل أو تسجيل.',
    descriptionEn: 'View-only live monitoring without modifications.',
    canViewLive: true,
    canTakeSnapshot: false,
    canRecord: false,
    canTriggerMotion: false,
    canAddCamera: false,
    canManageIpCameras: false,
    canBroadcast: false,
    canManageBilling: false,
  },
  sender: {
    id: 'sender',
    labelAr: 'مرسل كاميرا',
    labelEn: 'Sender',
    descriptionAr: 'مخصص لهواتف البث فقط (P2P / WHIP).',
    descriptionEn: 'Dedicated to broadcasting camera phones only.',
    canViewLive: false,
    canTakeSnapshot: false,
    canRecord: false,
    canTriggerMotion: false,
    canAddCamera: false,
    canManageIpCameras: false,
    canBroadcast: true,
    canManageBilling: false,
  },
};

export const ROLE_LIST: RolePermissions[] = Object.values(ROLE_PERMS);
