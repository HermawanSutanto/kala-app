import { getDatabase } from '@/db/database';
import { generateUuid } from '@/utils/id.utils';
import type {
  CalendarFrameStyle,
  Space,
  SpaceMember,
  SpaceMode,
  SyncStatus,
  ThemePresetId,
} from '@/types/domain.types';

interface SpaceRow {
  id: string;
  name: string;
  type: string;
  member_cap: number;
  is_shared: number;
  owner_uid: string | null;
  invite_code: string | null;
  member_uids_json: string | null;
  last_synced_at: string | null;
  members_json: string;
  theme_id: string;
  frame_style: string;
  hd_quality: number;
  streak_days: number;
  daily_prompt: string | null;
  sync_status: string;
  created_at: string;
  updated_at: string;
}

function mapSpaceRow(row: SpaceRow): Space {
  let members: SpaceMember[] = [];
  try {
    members = JSON.parse(row.members_json) as SpaceMember[];
  } catch {
    members = [];
  }
  let memberUids: string[] = [];
  try {
    if (row.member_uids_json) {
      memberUids = JSON.parse(row.member_uids_json) as string[];
    }
  } catch {
    memberUids = [];
  }
  const type: SpaceMode =
    row.type === 'personal' ? 'personal' : row.type === 'couple' ? 'couple' : 'circle';
  const memberCap: 1 | 2 | 10 =
    type === 'personal' || row.member_cap === 1 ? 1 : row.member_cap === 2 ? 2 : 10;
  return {
    id: row.id,
    name: row.name,
    type,
    memberCap,
    isShared: type !== 'personal' && row.is_shared === 1,
    ownerUid: row.owner_uid ?? null,
    inviteCode: row.invite_code ?? null,
    memberUids,
    lastSyncedAt: row.last_synced_at ?? null,
    members,
    themeId: row.theme_id as ThemePresetId,
    frameStyle: row.frame_style as CalendarFrameStyle,
    hdQuality: row.hd_quality === 1,
    streakDays: row.streak_days,
    dailyPrompt: row.daily_prompt,
    syncStatus: row.sync_status as SyncStatus,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export const spaceRepository = {
  getAllSpaces(): Space[] {
    const db = getDatabase();
    const rows = db.getAllSync<SpaceRow>('SELECT * FROM spaces ORDER BY created_at ASC;');
    return rows.map(mapSpaceRow);
  },

  insertRawSpace(space: Space): void {
    const db = getDatabase();
    db.runSync(
      `INSERT INTO spaces (
        id, name, type, member_cap, is_shared, owner_uid, invite_code, member_uids_json, last_synced_at,
        members_json, theme_id, frame_style, hd_quality, streak_days, daily_prompt,
        sync_status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        space.id,
        space.name,
        space.type,
        space.memberCap,
        space.type !== 'personal' && space.isShared ? 1 : 0,
        space.ownerUid ?? null,
        space.inviteCode ?? null,
        space.memberUids ? JSON.stringify(space.memberUids) : null,
        space.lastSyncedAt ?? null,
        JSON.stringify(space.members),
        space.themeId,
        space.frameStyle,
        space.hdQuality ? 1 : 0,
        space.streakDays,
        space.dailyPrompt,
        space.syncStatus,
        space.createdAt,
        space.updatedAt,
      ]
    );
  },

  upsertCloudSpace(space: Space): void {
    const db = getDatabase();
    const isPersonal = space.type === 'personal';
    db.runSync(
      `INSERT INTO spaces (
        id, name, type, member_cap, is_shared, owner_uid, invite_code, member_uids_json, last_synced_at,
        members_json, theme_id, frame_style, hd_quality, streak_days, daily_prompt,
        sync_status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        name = excluded.name,
        type = excluded.type,
        member_cap = excluded.member_cap,
        is_shared = excluded.is_shared,
        owner_uid = excluded.owner_uid,
        invite_code = excluded.invite_code,
        member_uids_json = excluded.member_uids_json,
        last_synced_at = excluded.last_synced_at,
        members_json = excluded.members_json,
        theme_id = excluded.theme_id,
        frame_style = excluded.frame_style,
        hd_quality = excluded.hd_quality,
        daily_prompt = excluded.daily_prompt,
        sync_status = excluded.sync_status,
        updated_at = excluded.updated_at;`,
      [
        space.id,
        space.name,
        space.type,
        space.memberCap,
        !isPersonal && space.isShared ? 1 : 0,
        space.ownerUid ?? null,
        space.inviteCode ?? null,
        space.memberUids ? JSON.stringify(space.memberUids) : null,
        space.lastSyncedAt ?? null,
        JSON.stringify(space.members),
        space.themeId,
        space.frameStyle,
        space.hdQuality ? 1 : 0,
        space.streakDays,
        space.dailyPrompt,
        space.syncStatus,
        space.createdAt,
        space.updatedAt,
      ]
    );
  },

  updateCloudMeta(
    spaceId: string,
    patch: {
      isShared?: boolean;
      ownerUid?: string | null;
      inviteCode?: string | null;
      memberUids?: string[];
      syncStatus?: SyncStatus;
      lastSyncedAt?: string | null;
    }
  ): void {
    const db = getDatabase();
    const row = db.getFirstSync<SpaceRow>('SELECT * FROM spaces WHERE id = ?;', [spaceId]);
    if (!row) return;
    const current = mapSpaceRow(row);
    const nextIsShared =
      current.type === 'personal' ? false : patch.isShared ?? current.isShared;
    const now = new Date().toISOString();
    db.runSync(
      `UPDATE spaces
       SET is_shared = ?, owner_uid = ?, invite_code = ?, member_uids_json = ?,
           sync_status = ?, last_synced_at = ?, updated_at = ?
       WHERE id = ?;`,
      [
        nextIsShared ? 1 : 0,
        patch.ownerUid !== undefined ? patch.ownerUid : (current.ownerUid ?? null),
        patch.inviteCode !== undefined ? patch.inviteCode : (current.inviteCode ?? null),
        JSON.stringify(patch.memberUids !== undefined ? patch.memberUids : (current.memberUids ?? [])),
        patch.syncStatus ?? current.syncStatus,
        patch.lastSyncedAt !== undefined ? patch.lastSyncedAt : (current.lastSyncedAt ?? null),
        now,
        spaceId,
      ]
    );
  },

  clearSpaceSyncState(spaceId: string): void {
    const db = getDatabase();
    db.runSync(
      `UPDATE spaces
       SET is_shared = 0, invite_code = NULL, sync_status = 'local_only', last_synced_at = NULL
       WHERE id = ?;`,
      [spaceId]
    );
  },

  createSpace(params: {
    name: string;
    type: SpaceMode;
    themeId: ThemePresetId;
    ownerName?: string;
    ownerUid?: string | null;
    isShared?: boolean;
  }): Space {
    const now = new Date().toISOString();
    const memberCap: 1 | 2 | 10 =
      params.type === 'personal' ? 1 : params.type === 'couple' ? 2 : 10;
    const isShared = params.type === 'personal' ? false : Boolean(params.isShared);
    const newSpace: Space = {
      id: generateUuid(),
      name: params.name.trim(),
      type: params.type,
      memberCap,
      isShared,
      ownerUid: isShared ? (params.ownerUid ?? null) : null,
      inviteCode: null,
      memberUids: isShared && params.ownerUid ? [params.ownerUid] : [],
      lastSyncedAt: null,
      members: [
        {
          id: params.ownerUid ?? generateUuid(),
          name: params.ownerName?.trim() || 'Kamu',
          role: params.type === 'circle' ? 'Admin' : 'Pemilik',
          birthdayLabel: '14 Apr',
        },
      ],
      themeId: params.themeId,
      frameStyle: 'minimal',
      hdQuality: false,
      streakDays: 0,
      dailyPrompt: params.type === 'circle' ? 'PAP momen seru hari ini' : null,
      syncStatus: isShared ? 'pending_sync' : 'local_only',
      createdAt: now,
      updatedAt: now,
    };
    this.insertRawSpace(newSpace);
    return newSpace;
  },

  updateTheme(spaceId: string, themeId: ThemePresetId): void {
    const db = getDatabase();
    db.runSync('UPDATE spaces SET theme_id = ?, updated_at = ? WHERE id = ?;', [
      themeId,
      new Date().toISOString(),
      spaceId,
    ]);
  },

  updateFrameStyle(spaceId: string, frameStyle: CalendarFrameStyle): void {
    const db = getDatabase();
    db.runSync('UPDATE spaces SET frame_style = ?, updated_at = ? WHERE id = ?;', [
      frameStyle,
      new Date().toISOString(),
      spaceId,
    ]);
  },

  updateHdQuality(spaceId: string, hdQuality: boolean): void {
    const db = getDatabase();
    db.runSync('UPDATE spaces SET hd_quality = ?, updated_at = ? WHERE id = ?;', [
      hdQuality ? 1 : 0,
      new Date().toISOString(),
      spaceId,
    ]);
  },

  updateStreak(spaceId: string, streakDays: number): void {
    const db = getDatabase();
    db.runSync('UPDATE spaces SET streak_days = ?, updated_at = ? WHERE id = ?;', [
      streakDays,
      new Date().toISOString(),
      spaceId,
    ]);
  },

  renameSpace(spaceId: string, name: string): void {
    const db = getDatabase();
    db.runSync('UPDATE spaces SET name = ?, updated_at = ? WHERE id = ?;', [
      name.trim(),
      new Date().toISOString(),
      spaceId,
    ]);
  },

  updateMembers(spaceId: string, members: SpaceMember[]): void {
    const db = getDatabase();
    db.runSync('UPDATE spaces SET members_json = ?, updated_at = ? WHERE id = ?;', [
      JSON.stringify(members),
      new Date().toISOString(),
      spaceId,
    ]);
  },

  deleteSpace(spaceId: string): void {
    const db = getDatabase();
    db.runSync('DELETE FROM spaces WHERE id = ?;', [spaceId]);
    this.deletePreferencesByPrefix(`delta_cursor:${spaceId}:`);
  },

  getLocalUserName(): string {
    const saved = this.getPreference('localUserName');
    return saved && saved.trim().length > 0 ? saved.trim() : 'Kamu';
  },

  setLocalUserName(name: string): void {
    this.setPreference('localUserName', name.trim() || 'Kamu');
  },

  clearAllData(): void {
    const db = getDatabase();
    db.execSync(`
      DELETE FROM sync_queue;
      DELETE FROM photo_comments;
      DELETE FROM important_dates;
      DELETE FROM pap_photos;
      DELETE FROM spaces;
    `);
    this.deletePreferencesByPrefix('delta_cursor:');
    this.deletePreference('lastPushRegistrationSig');
  },

  getPreference(key: string): string | null {
    const db = getDatabase();
    const row = db.getFirstSync<{ value: string }>(
      'SELECT value FROM app_preferences WHERE key = ?;',
      [key]
    );
    return row?.value ?? null;
  },

  setPreference(key: string, value: string): void {
    const db = getDatabase();
    db.runSync(
      'INSERT INTO app_preferences (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value;',
      [key, value]
    );
  },

  deletePreference(key: string): void {
    const db = getDatabase();
    db.runSync('DELETE FROM app_preferences WHERE key = ?;', [key]);
  },

  deletePreferencesByPrefix(prefix: string): void {
    const db = getDatabase();
    db.runSync('DELETE FROM app_preferences WHERE key LIKE ?;', [`${prefix}%`]);
  },
};
