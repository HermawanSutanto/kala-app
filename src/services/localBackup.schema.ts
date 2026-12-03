import { z } from 'zod';

const backupPhotoSchema = z.object({
  id: z.string(),
  spaceId: z.string(),
  dateKey: z.string(),
  senderId: z.string(),
  senderName: z.string(),
  capturedAt: z.string(),
  timeLabel: z.string(),
  localPath: z.string(),
  caption: z.string(),
  location: z
    .object({
      id: z.string(),
      name: z.string(),
      shortName: z.string(),
      latitude: z.number(),
      longitude: z.number(),
    })
    .nullable(),
  special: z.boolean(),
  sticker: z.string().nullable().optional(),
  qualityMode: z.enum(['webp_saver', 'hd_original']),
  sizeBytes: z.number(),
  sizeLabel: z.string(),
  reactions: z.object({
    '❤️': z.number(),
    '😂': z.number(),
    '🔥': z.number(),
    '🥹': z.number(),
  }),
  myReacts: z.array(z.enum(['❤️', '😂', '🔥', '🥹'])),
  comments: z.array(
    z.object({
      id: z.string(),
      photoId: z.string(),
      authorId: z.string(),
      authorName: z.string(),
      text: z.string(),
      syncStatus: z.enum(['local_only', 'pending_sync', 'synced', 'failed']),
      createdAt: z.string(),
    })
  ),
  syncStatus: z.enum(['local_only', 'pending_sync', 'synced', 'failed']),
  focalX: z.number().min(0).max(1).optional(),
  focalY: z.number().min(0).max(1).optional(),
  faceCount: z.number().int().min(0).optional(),
  smileScore: z.number().min(0).max(1).optional(),
  moodTag: z.enum(['bahagia', 'tenang', 'seru', 'kangen', 'lelah']).nullable().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
  deletedAt: z.string().nullable().optional(),
  imageBase64: z.string().optional(),
});

export const localBackupSchema = z.object({
  version: z.literal(1),
  exportedAt: z.string(),
  preferences: z.object({
    localUserName: z.string(),
    darkMode: z.boolean(),
    activeSpaceId: z.string(),
    streakReminderEnabled: z.boolean().optional(),
    hapticsEnabled: z.boolean().optional(),
  }),
  spaces: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      type: z.enum(['personal', 'couple', 'circle']),
      memberCap: z.union([z.literal(1), z.literal(2), z.literal(10)]),
      isShared: z.boolean(),
      ownerUid: z.string().nullable().optional(),
      inviteCode: z.string().nullable().optional(),
      memberUids: z.array(z.string()).optional(),
      lastSyncedAt: z.string().nullable().optional(),
      members: z.array(
        z.object({
          id: z.string(),
          name: z.string(),
          role: z.enum(['Pemilik', 'Pasangan', 'Admin', 'Anggota']),
          birthdayIso: z.string().nullable().optional(),
          birthdayLabel: z.string().nullable().optional(),
        })
      ),
      themeId: z.enum(['terracotta', 'pine', 'cobalt', 'ochre']),
      frameStyle: z.enum(['minimal', 'polaroid', 'film']),
      hdQuality: z.boolean(),
      streakDays: z.number(),
      dailyPrompt: z.string().nullable(),
      syncStatus: z.enum(['local_only', 'pending_sync', 'synced', 'failed']),
      createdAt: z.string(),
      updatedAt: z.string(),
    })
  ),
  photos: z.array(backupPhotoSchema),
  dates: z.array(
    z.object({
      id: z.string(),
      spaceId: z.string(),
      title: z.string(),
      dateIso: z.string(),
      category: z.enum(['Trip', 'Anniversary', 'Ulang Tahun', 'Inside Joke', 'Keluarga']),
      reminderEnabled: z.boolean(),
      notificationId: z.string().nullable().optional(),
      autoBirthday: z.boolean(),
      syncStatus: z.enum(['local_only', 'pending_sync', 'synced', 'failed']),
      createdAt: z.string(),
      updatedAt: z.string(),
    })
  ),
});

export type LocalBackupPayload = z.infer<typeof localBackupSchema>;
