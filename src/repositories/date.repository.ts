import { getDatabase } from '@/db/database';
import { generateUuid } from '@/utils/id.utils';
import type { DateCategory, ImportantDate, SyncStatus } from '@/types/domain.types';

interface DateRow {
  id: string;
  space_id: string;
  title: string;
  date_iso: string;
  category: string;
  reminder_enabled: number;
  notification_id: string | null;
  auto_birthday: number;
  sync_status: string;
  created_at: string;
  updated_at: string;
}

function mapDateRow(row: DateRow): ImportantDate {
  return {
    id: row.id,
    spaceId: row.space_id,
    title: row.title,
    dateIso: row.date_iso,
    category: row.category as DateCategory,
    reminderEnabled: row.reminder_enabled === 1,
    notificationId: row.notification_id,
    autoBirthday: row.auto_birthday === 1,
    syncStatus: row.sync_status as SyncStatus,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export const dateRepository = {
  getDatesBySpace(spaceId: string): ImportantDate[] {
    const db = getDatabase();
    const rows = db.getAllSync<DateRow>(
      'SELECT * FROM important_dates WHERE space_id = ? ORDER BY date_iso ASC;',
      [spaceId]
    );
    return rows.map(mapDateRow);
  },

  insertRawDate(item: ImportantDate): void {
    const db = getDatabase();
    db.runSync(
      `INSERT INTO important_dates (
        id, space_id, title, date_iso, category,
        reminder_enabled, notification_id, auto_birthday,
        sync_status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        item.id,
        item.spaceId,
        item.title,
        item.dateIso,
        item.category,
        item.reminderEnabled ? 1 : 0,
        item.notificationId ?? null,
        item.autoBirthday ? 1 : 0,
        item.syncStatus,
        item.createdAt,
        item.updatedAt,
      ]
    );
  },

  createDate(params: {
    spaceId: string;
    title: string;
    dateIso: string;
    category: DateCategory;
    reminderEnabled: boolean;
    notificationId?: string | null;
    autoBirthday?: boolean;
  }): ImportantDate {
    const now = new Date().toISOString();
    const item: ImportantDate = {
      id: generateUuid(),
      spaceId: params.spaceId,
      title: params.title.trim(),
      dateIso: params.dateIso,
      category: params.category,
      reminderEnabled: params.reminderEnabled,
      notificationId: params.notificationId ?? null,
      autoBirthday: params.autoBirthday ?? false,
      syncStatus: 'local_only',
      createdAt: now,
      updatedAt: now,
    };
    this.insertRawDate(item);
    return item;
  },

  updateReminder(dateId: string, reminderEnabled: boolean, notificationId: string | null): void {
    const db = getDatabase();
    db.runSync(
      `UPDATE important_dates
       SET reminder_enabled = ?, notification_id = ?, updated_at = ?
       WHERE id = ?;`,
      [reminderEnabled ? 1 : 0, notificationId, new Date().toISOString(), dateId]
    );
  },

  updateDate(
    dateId: string,
    params: {
      title: string;
      dateIso: string;
      category: DateCategory;
      notificationId: string | null;
    }
  ): void {
    const db = getDatabase();
    db.runSync(
      `UPDATE important_dates
       SET title = ?, date_iso = ?, category = ?, notification_id = ?, updated_at = ?
       WHERE id = ?;`,
      [
        params.title.trim(),
        params.dateIso,
        params.category,
        params.notificationId,
        new Date().toISOString(),
        dateId,
      ]
    );
  },

  deleteDate(dateId: string): void {
    const db = getDatabase();
    db.runSync('DELETE FROM important_dates WHERE id = ?;', [dateId]);
  },

  deleteAutoBirthdayDates(spaceId: string): void {
    const db = getDatabase();
    db.runSync('DELETE FROM important_dates WHERE space_id = ? AND auto_birthday = 1;', [
      spaceId,
    ]);
  },

  renameAutoBirthdayTitle(oldName: string, newName: string): ImportantDate[] {
    const cleanOld = oldName.trim();
    const cleanNew = newName.trim();
    if (!cleanOld || !cleanNew || cleanOld === cleanNew) return [];
    const db = getDatabase();
    const oldTitle = `Ulang Tahun ${cleanOld}`;
    const newTitle = `Ulang Tahun ${cleanNew}`;
    const now = new Date().toISOString();
    const rows = db.getAllSync<DateRow>(
      'SELECT * FROM important_dates WHERE auto_birthday = 1 AND title = ?;',
      [oldTitle]
    );
    if (rows.length === 0) return [];
    db.runSync(
      'UPDATE important_dates SET title = ?, updated_at = ? WHERE auto_birthday = 1 AND title = ?;',
      [newTitle, now, oldTitle]
    );
    return rows.map((r) => ({ ...mapDateRow(r), title: newTitle, updatedAt: now }));
  },

  upsertRemoteDate(item: ImportantDate): void {
    const db = getDatabase();
    const existing = db.getFirstSync<{
      sync_status: string;
      updated_at: string;
    }>('SELECT sync_status, updated_at FROM important_dates WHERE id = ?;', [item.id]);

    if (
      existing &&
      ((existing.sync_status === 'pending_sync' && existing.updated_at >= item.updatedAt) ||
        existing.updated_at > item.updatedAt)
    ) {
      return;
    }

    db.runSync(
      `INSERT INTO important_dates (
        id, space_id, title, date_iso, category,
        reminder_enabled, notification_id, auto_birthday,
        sync_status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        title = excluded.title,
        date_iso = excluded.date_iso,
        category = excluded.category,
        auto_birthday = excluded.auto_birthday,
        sync_status = excluded.sync_status,
        updated_at = excluded.updated_at;`,
      [
        item.id,
        item.spaceId,
        item.title,
        item.dateIso,
        item.category,
        item.reminderEnabled ? 1 : 0,
        item.notificationId ?? null,
        item.autoBirthday ? 1 : 0,
        item.syncStatus,
        item.createdAt,
        item.updatedAt,
      ]
    );
  },

  reconcileRemoteDatesForSpace(
    spaceId: string,
    remoteDates: ImportantDate[]
  ): { deletedNotificationIds: string[] } {
    const db = getDatabase();
    for (const rd of remoteDates) {
      this.upsertRemoteDate(rd);
    }
    const remoteIds = new Set(remoteDates.map((d) => d.id));
    const localSyncedDates = db.getAllSync<{ id: string; notification_id: string | null }>(
      `SELECT id, notification_id
       FROM important_dates
       WHERE space_id = ? AND sync_status = 'synced';`,
      [spaceId]
    );
    const deletedNotificationIds: string[] = [];
    for (const row of localSyncedDates) {
      if (!remoteIds.has(row.id)) {
        db.runSync('DELETE FROM important_dates WHERE id = ?;', [row.id]);
        if (row.notification_id) {
          deletedNotificationIds.push(row.notification_id);
        }
      }
    }
    return { deletedNotificationIds };
  },

  applyRemoteDateDeltas(
    spaceId: string,
    upserts: ImportantDate[],
    purgedIds: string[]
  ): { deletedNotificationIds: string[] } {
    const db = getDatabase();
    for (const rd of upserts) {
      this.upsertRemoteDate(rd);
    }
    const deletedNotificationIds: string[] = [];
    for (const id of purgedIds) {
      const existing = db.getFirstSync<{ notification_id: string | null }>(
        'SELECT notification_id FROM important_dates WHERE id = ? AND space_id = ?;',
        [id, spaceId]
      );
      if (existing) {
        db.runSync('DELETE FROM important_dates WHERE id = ?;', [id]);
        if (existing.notification_id) {
          deletedNotificationIds.push(existing.notification_id);
        }
      }
    }
    return { deletedNotificationIds };
  },
};
