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
  return {
    id: row.id,
    name: row.name,
    type: row.type === 'couple' ? 'couple' : 'circle',
    memberCap: row.member_cap === 2 ? 2 : 10,
    isShared: row.is_shared === 1,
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
        id, name, type, member_cap, is_shared, members_json,
        theme_id, frame_style, hd_quality, streak_days, daily_prompt,
        sync_status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        space.id,
        space.name,
        space.type,
        space.memberCap,
        space.isShared ? 1 : 0,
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

  createSpace(params: { name: string; type: SpaceMode; themeId: ThemePresetId }): Space {
    const now = new Date().toISOString();
    const newSpace: Space = {
      id: generateUuid(),
      name: params.name.trim(),
      type: params.type,
      memberCap: params.type === 'couple' ? 2 : 10,
      isShared: false,
      members: [
        {
          id: generateUuid(),
          name: 'Kamu',
          role: params.type === 'couple' ? 'Pemilik' : 'Admin',
          birthdayLabel: '14 Apr',
        },
      ],
      themeId: params.themeId,
      frameStyle: 'minimal',
      hdQuality: false,
      streakDays: 0,
      dailyPrompt: params.type === 'circle' ? 'PAP momen seru hari ini' : null,
      syncStatus: 'local_only',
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
      DELETE FROM photo_comments;
      DELETE FROM important_dates;
      DELETE FROM pap_photos;
      DELETE FROM spaces;
    `);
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
};
