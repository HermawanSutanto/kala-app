import { getDatabase } from '@/db/database';
import { generateUuid } from '@/utils/id.utils';
import type { SyncEntityType, SyncOperation, SyncQueueItem } from '@/types/domain.types';

interface SyncQueueRow {
  id: string;
  entity_type: string;
  entity_id: string;
  space_id: string;
  operation: string;
  payload_json: string | null;
  retry_count: number;
  last_error: string | null;
  created_at: string;
  updated_at: string;
}

function mapQueueRow(row: SyncQueueRow): SyncQueueItem {
  return {
    id: row.id,
    entityType: row.entity_type as SyncEntityType,
    entityId: row.entity_id,
    spaceId: row.space_id,
    operation: row.operation as SyncOperation,
    payloadJson: row.payload_json,
    retryCount: row.retry_count,
    lastError: row.last_error,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export const syncQueueRepository = {
  enqueue(params: {
    entityType: SyncEntityType;
    entityId: string;
    spaceId: string;
    operation: SyncOperation;
    payload?: unknown;
  }): void {
    const db = getDatabase();
    const now = new Date().toISOString();
    const payloadJson = params.payload !== undefined ? JSON.stringify(params.payload) : null;

    const existing = db.getFirstSync<{ id: string }>(
      `SELECT id FROM sync_queue
       WHERE entity_type = ? AND entity_id = ? AND operation = ?
       LIMIT 1;`,
      [params.entityType, params.entityId, params.operation]
    );

    if (existing) {
      db.runSync(
        `UPDATE sync_queue
         SET space_id = ?, payload_json = ?, last_error = NULL, updated_at = ?
         WHERE id = ?;`,
        [params.spaceId, payloadJson, now, existing.id]
      );
      return;
    }

    db.runSync(
      `INSERT INTO sync_queue (
        id, entity_type, entity_id, space_id, operation,
        payload_json, retry_count, last_error, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, 0, NULL, ?, ?);`,
      [
        generateUuid(),
        params.entityType,
        params.entityId,
        params.spaceId,
        params.operation,
        payloadJson,
        now,
        now,
      ]
    );
  },

  getPendingItems(): SyncQueueItem[] {
    const db = getDatabase();
    const rows = db.getAllSync<SyncQueueRow>(
      'SELECT * FROM sync_queue ORDER BY created_at ASC;'
    );
    return rows.map(mapQueueRow);
  },

  getPendingCount(): number {
    const db = getDatabase();
    const row = db.getFirstSync<{ count: number }>('SELECT COUNT(*) as count FROM sync_queue;');
    return row?.count ?? 0;
  },

  markFailed(id: string, errorMsg: string): void {
    const db = getDatabase();
    db.runSync(
      `UPDATE sync_queue
       SET retry_count = retry_count + 1, last_error = ?, updated_at = ?
       WHERE id = ?;`,
      [errorMsg.slice(0, 280), new Date().toISOString(), id]
    );
  },

  remove(id: string): void {
    const db = getDatabase();
    db.runSync('DELETE FROM sync_queue WHERE id = ?;', [id]);
  },

  removeBySpace(spaceId: string): void {
    const db = getDatabase();
    db.runSync('DELETE FROM sync_queue WHERE space_id = ?;', [spaceId]);
  },

  clearAll(): void {
    const db = getDatabase();
    db.runSync('DELETE FROM sync_queue;');
  },
};
