import Dexie, { type Table } from 'dexie';

export interface LocalPendingEvent {
  id?: number;
  familyGroupId: string;
  cameraId?: string;
  eventType: 'motion' | 'recording' | 'snapshot' | 'connection' | 'offline';
  details: string;
  occurredAt: string;
}

export interface LocalPendingUpload {
  id?: number;
  familyGroupId: string;
  cameraId: string;
  bucket: 'raqeeb-snapshots' | 'raqeeb-clips';
  mimeType: string;
  blob: Blob;
  createdAt: string;
}

/** قاعدة بيانات محلية عبر Dexie لتخزين الأحداث واللقطات عند انقطاع الإنترنت */
export class RaqeebLocalDB extends Dexie {
  pendingEvents!: Table<LocalPendingEvent, number>;
  pendingUploads!: Table<LocalPendingUpload, number>;

  constructor() {
    super('raqeeb_offline_db');
    this.version(1).stores({
      pendingEvents: '++id, familyGroupId, eventType, occurredAt',
      pendingUploads: '++id, familyGroupId, cameraId, createdAt',
    });
  }
}

export const localDb = new RaqeebLocalDB();
