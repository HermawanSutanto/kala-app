export type SpaceMode = 'couple' | 'circle';
export type ThemePresetId = 'terracotta' | 'pine' | 'cobalt' | 'ochre';
export type CalendarFrameStyle = 'minimal' | 'polaroid' | 'film';
export type ReactionEmoji = '❤️' | '😂' | '🔥' | '🥹';
export type DateCategory = 'Trip' | 'Anniversary' | 'Ulang Tahun' | 'Inside Joke' | 'Keluarga';
export type SyncStatus = 'local_only' | 'pending_sync' | 'synced' | 'failed';
export type AppTabKey = 'calendar' | 'archive' | 'dates' | 'space';
export type ArchiveViewMode = 'grid' | 'map';
export type ArchiveFaceFilter = 'all' | 'with_faces' | 'couple_group' | 'smiles';
export type PapMoodTag = 'bahagia' | 'tenang' | 'seru' | 'kangen' | 'lelah';

export interface SpaceMember {
  id: string;
  name: string;
  role: 'Pemilik' | 'Pasangan' | 'Admin' | 'Anggota';
  birthdayIso?: string | null;
  birthdayLabel?: string | null;
}

export interface PhotoLocation {
  id: string;
  name: string;
  shortName: string;
  latitude: number;
  longitude: number;
}

export interface PhotoComment {
  id: string;
  photoId: string;
  authorId: string;
  authorName: string;
  text: string;
  createdAt: string;
  syncStatus: SyncStatus;
}

export interface PapPhoto {
  id: string;
  spaceId: string;
  dateKey: string; // YYYY-MM-DD
  senderId: string;
  senderName: string;
  capturedAt: string; // ISO 8601
  timeLabel: string; // HH:mm
  localPath: string; // Relative path under FileSystem.documentDirectory
  remoteUrl?: string | null;
  caption: string;
  location: PhotoLocation | null;
  special: boolean;
  sticker?: string | null;
  qualityMode: 'webp_saver' | 'hd_original';
  sizeBytes: number;
  sizeLabel: string;
  reactions: Record<ReactionEmoji, number>;
  myReacts: ReactionEmoji[];
  comments: PhotoComment[];
  focalX: number; // 0..1 normalized horizontal focal center (default 0.5)
  focalY: number; // 0..1 normalized vertical focal center (default 0.5)
  faceCount: number;
  smileScore: number;
  moodTag?: PapMoodTag | null;
  syncStatus: SyncStatus;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
}

export interface ImportantDate {
  id: string;
  spaceId: string;
  title: string;
  dateIso: string; // YYYY-MM-DD
  category: DateCategory;
  reminderEnabled: boolean;
  notificationId?: string | null;
  autoBirthday: boolean;
  syncStatus: SyncStatus;
  createdAt: string;
  updatedAt: string;
}

export interface OnThisDayMemory {
  dateLabel: string;
  title: string;
  photoId: string;
  localPath: string;
  yearsAgo: number;
}

export interface Space {
  id: string;
  name: string;
  type: SpaceMode;
  memberCap: 2 | 10;
  isShared: boolean;
  members: SpaceMember[];
  themeId: ThemePresetId;
  frameStyle: CalendarFrameStyle;
  hdQuality: boolean;
  streakDays: number;
  dailyPrompt: string | null;
  syncStatus: SyncStatus;
  createdAt: string;
  updatedAt: string;
}

export interface WidgetSnapshot {
  updatedAt: string;
  spaceId: string;
  spaceName: string;
  themeId: ThemePresetId;
  accentColor: string;
  streakDays: number;
  latestPhotoUri: string | null;
  latestDateKey?: string | null;
  latestFocalX: number;
  latestFocalY: number;
  latestCaption: string;
  latestSender: string;
  nextDateTitle: string | null;
  nextDateDaysLeft: number | null;
}

export interface SpaceThemePreset {
  id: ThemePresetId;
  name: string;
  accent: string;
  tint: string;
  tintInk: string;
  ring: string;
  washA: string;
  washB: string;
}
