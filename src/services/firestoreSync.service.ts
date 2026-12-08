import {
  Timestamp,
  collection,
  deleteField,
  doc,
  getDoc,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';

import { getFirebaseDb, isFirebaseConfigured } from '@/services/firebase.service';
import { aggregateReactionsFromMap, generateInviteCode, normalizeInviteCode } from '@/utils/sync.utils';
import type {
  AuthUserProfile,
  CalendarFrameStyle,
  DateCategory,
  ImportantDate,
  PapMoodTag,
  PapPhoto,
  PhotoComment,
  PhotoLocation,
  ReactionEmoji,
  Space,
  SpaceMember,
  SpaceMode,
  ThemePresetId,
} from '@/types/domain.types';

function serializeSpaceForFirestore(space: Space, ownerUid: string): Record<string, unknown> {
  const memberUids = Array.from(
    new Set([...(space.memberUids ?? []), ownerUid].filter((id) => id.length > 0))
  );
  return {
    id: space.id,
    name: space.name,
    type: space.type,
    memberCap: space.memberCap,
    isShared: true,
    ownerUid: space.ownerUid || ownerUid,
    inviteCode: space.inviteCode ?? null,
    memberUids,
    members: space.members.map((m) => ({
      id: m.id,
      name: m.name,
      role: m.role,
      birthdayIso: m.birthdayIso ?? null,
      birthdayLabel: m.birthdayLabel ?? null,
    })),
    themeId: space.themeId,
    frameStyle: space.frameStyle,
    hdQuality: space.hdQuality,
    dailyPrompt: space.dailyPrompt ?? null,
    createdAt: space.createdAt,
    updatedAt: space.updatedAt,
  };
}

function serializePhotoForFirestore(photo: PapPhoto): Record<string, unknown> {
  return {
    id: photo.id,
    spaceId: photo.spaceId,
    dateKey: photo.dateKey,
    senderId: photo.senderId,
    senderName: photo.senderName,
    capturedAt: photo.capturedAt,
    timeLabel: photo.timeLabel,
    r2Key: photo.r2Key ?? null,
    remoteUrl: photo.remoteUrl ?? null,
    mediaVersion: photo.mediaVersion ?? 1,
    caption: photo.caption,
    location: photo.location ?? null,
    special: photo.special,
    sticker: photo.sticker ?? null,
    qualityMode: photo.qualityMode,
    sizeBytes: photo.sizeBytes,
    sizeLabel: photo.sizeLabel,
    reactionsByUser: photo.reactionsByUser ?? {
      [photo.senderId]: photo.myReacts,
    },
    focalX: photo.focalX,
    focalY: photo.focalY,
    faceCount: photo.faceCount,
    smileScore: photo.smileScore,
    moodTag: photo.moodTag ?? null,
    createdAt: photo.createdAt,
    updatedAt: photo.updatedAt,
    deletedAt: photo.deletedAt ?? null,
    purged: false,
    serverUpdatedAt: serverTimestamp(),
  };
}

function serializeCommentForFirestore(comment: PhotoComment): Record<string, unknown> {
  return {
    id: comment.id,
    photoId: comment.photoId,
    authorId: comment.authorId,
    authorName: comment.authorName,
    text: comment.text,
    createdAt: comment.createdAt,
    purged: false,
    serverUpdatedAt: serverTimestamp(),
  };
}

function serializeDateForFirestore(item: ImportantDate): Record<string, unknown> {
  return {
    id: item.id,
    spaceId: item.spaceId,
    title: item.title,
    dateIso: item.dateIso,
    category: item.category,
    reminderEnabled: item.reminderEnabled,
    autoBirthday: item.autoBirthday,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
    purged: false,
    serverUpdatedAt: serverTimestamp(),
  };
}

function extractServerUpdatedMs(raw: Record<string, unknown>): number | null {
  const value = raw.serverUpdatedAt as
    | { toMillis?: () => number; seconds?: number }
    | null
    | undefined;
  if (!value) return null;
  if (typeof value.toMillis === 'function') {
    const ms = value.toMillis();
    return Number.isFinite(ms) ? ms : null;
  }
  if (typeof value.seconds === 'number' && Number.isFinite(value.seconds)) {
    return value.seconds * 1000;
  }
  return null;
}

function parseRemoteSpace(data: Record<string, unknown>): Space {
  const type: SpaceMode =
    data.type === 'couple' ? 'couple' : 'circle';
  const memberCap: 1 | 2 | 10 =
    type === 'couple' || data.memberCap === 2 ? 2 : 10;
  return {
    id: String(data.id),
    name: String(data.name ?? 'Ruang Bersama'),
    type,
    memberCap,
    isShared: true,
    ownerUid: typeof data.ownerUid === 'string' ? data.ownerUid : null,
    inviteCode: typeof data.inviteCode === 'string' ? data.inviteCode : null,
    memberUids: Array.isArray(data.memberUids)
      ? data.memberUids.filter((u): u is string => typeof u === 'string')
      : [],
    lastSyncedAt: new Date().toISOString(),
    members: Array.isArray(data.members) ? (data.members as SpaceMember[]) : [],
    themeId: (data.themeId as ThemePresetId) ?? 'terracotta',
    frameStyle: (data.frameStyle as CalendarFrameStyle) ?? 'minimal',
    hdQuality: Boolean(data.hdQuality),
    streakDays: 0,
    dailyPrompt: typeof data.dailyPrompt === 'string' ? data.dailyPrompt : null,
    syncStatus: 'synced',
    createdAt: String(data.createdAt ?? new Date().toISOString()),
    updatedAt: String(data.updatedAt ?? new Date().toISOString()),
  };
}

function parseRemotePhoto(
  data: Record<string, unknown>,
  commentsByPhoto: Map<string, PhotoComment[]>,
  currentUid: string
): PapPhoto {
  const reactionsByUser =
    data.reactionsByUser && typeof data.reactionsByUser === 'object'
      ? (data.reactionsByUser as Record<string, ReactionEmoji[]>)
      : undefined;
  const { reactions, myReacts } = aggregateReactionsFromMap(reactionsByUser, currentUid);
  const photoId = String(data.id);
  const spaceId = String(data.spaceId);
  const qualityMode = data.qualityMode === 'hd_original' ? 'hd_original' : 'webp_saver';

  return {
    id: photoId,
    spaceId,
    dateKey: String(data.dateKey),
    senderId: String(data.senderId ?? ''),
    senderName: String(data.senderName ?? 'Anggota'),
    capturedAt: String(data.capturedAt ?? new Date().toISOString()),
    timeLabel: String(data.timeLabel ?? '00:00'),
    localPath: '',
    remoteUrl: typeof data.remoteUrl === 'string' ? data.remoteUrl : null,
    r2Key: typeof data.r2Key === 'string' ? data.r2Key : null,
    mediaVersion: typeof data.mediaVersion === 'number' ? data.mediaVersion : 1,
    caption: String(data.caption ?? 'PAP harian'),
    location: (data.location as PhotoLocation | null) ?? null,
    special: Boolean(data.special),
    sticker: typeof data.sticker === 'string' ? data.sticker : null,
    qualityMode,
    sizeBytes: typeof data.sizeBytes === 'number' ? data.sizeBytes : 0,
    sizeLabel: String(data.sizeLabel ?? 'WebP'),
    reactions,
    myReacts,
    reactionsByUser,
    comments: commentsByPhoto.get(photoId) ?? [],
    focalX: typeof data.focalX === 'number' ? data.focalX : 0.5,
    focalY: typeof data.focalY === 'number' ? data.focalY : 0.5,
    faceCount: typeof data.faceCount === 'number' ? data.faceCount : 0,
    smileScore: typeof data.smileScore === 'number' ? data.smileScore : 0,
    moodTag: (data.moodTag as PapMoodTag | null) ?? null,
    syncStatus: 'synced',
    createdAt: String(data.createdAt ?? new Date().toISOString()),
    updatedAt: String(data.updatedAt ?? new Date().toISOString()),
    deletedAt: typeof data.deletedAt === 'string' ? data.deletedAt : null,
  };
}

export async function pushSpaceToCloud(space: Space, uid: string): Promise<void> {
  if (!isFirebaseConfigured() || space.type === 'personal' || !space.isShared) return;
  const db = getFirebaseDb();
  await setDoc(doc(db, 'spaces', space.id), serializeSpaceForFirestore(space, uid), {
    merge: true,
  });
  if (space.inviteCode) {
    try {
      await setDoc(
        doc(db, 'invites', space.inviteCode),
        {
          code: space.inviteCode,
          spaceId: space.id,
          spaceName: space.name,
          spaceType: space.type,
          memberCap: space.memberCap,
          updatedAt: space.updatedAt,
        },
        { merge: true }
      );
    } catch {
      // Non-blocking: spaces/{id} sudah tersinkron; jangan menggagalkan antrean rename/edit space
    }
  }
}

export async function ensureSpaceInviteCode(space: Space, uid: string): Promise<string> {
  if (!isFirebaseConfigured()) {
    throw new Error('Firebase belum dikonfigurasi');
  }
  const db = getFirebaseDb();
  const code = space.inviteCode || generateInviteCode();

  await pushSpaceToCloud({ ...space, isShared: true, inviteCode: code }, uid);
  await setDoc(
    doc(db, 'invites', code),
    {
      code,
      spaceId: space.id,
      spaceName: space.name,
      spaceType: space.type,
      memberCap: space.memberCap,
      createdByUid: uid,
      active: true,
      updatedAt: new Date().toISOString(),
    },
    { merge: true }
  );
  return code;
}

export async function joinSpaceByInviteCode(
  rawCode: string,
  user: AuthUserProfile
): Promise<Space> {
  if (!isFirebaseConfigured()) {
    throw new Error('Firebase belum dikonfigurasi');
  }
  const code = normalizeInviteCode(rawCode);
  if (!code) {
    throw new Error('Kode undangan tidak valid');
  }

  const db = getFirebaseDb();
  const inviteSnap = await getDoc(doc(db, 'invites', code));
  if (!inviteSnap.exists()) {
    throw new Error('Kode undangan tidak ditemukan');
  }
  const inviteData = inviteSnap.data();
  if (inviteData.active === false) {
    throw new Error('Kode undangan sudah tidak aktif');
  }
  const spaceId = String(inviteData.spaceId ?? '');
  if (!spaceId) {
    throw new Error('Data undangan tidak valid');
  }

  const spaceRef = doc(db, 'spaces', spaceId);
  const joinedSpace = await runTransaction(db, async (tx) => {
    const snap = await tx.get(spaceRef);
    if (!snap.exists()) {
      throw new Error('Ruang sudah dihapus oleh pemiliknya');
    }
    const raw = snap.data();
    const parsed = parseRemoteSpace(raw);
    const currentUids = parsed.memberUids ?? [];

    if (currentUids.includes(user.uid)) {
      return parsed;
    }
    if (currentUids.length >= parsed.memberCap) {
      throw new Error(
        parsed.type === 'couple'
          ? `Ruang Couple sudah penuh (${currentUids.length}/2 anggota)`
          : `Ruang Circle sudah penuh (${currentUids.length}/${parsed.memberCap} anggota)`
      );
    }

    const nextUids = [...currentUids, user.uid];
    const nextMember: SpaceMember = {
      id: user.uid,
      name: user.displayName,
      role: parsed.type === 'couple' ? 'Pasangan' : 'Anggota',
      birthdayIso: user.birthdayIso ?? null,
    };
    const nextMembers = [
      ...parsed.members.filter((m) => m.id !== user.uid),
      nextMember,
    ];

    const updatedAt = new Date().toISOString();
    tx.update(spaceRef, {
      memberUids: nextUids,
      members: nextMembers,
      updatedAt,
    });

    return {
      ...parsed,
      memberUids: nextUids,
      members: nextMembers,
      updatedAt,
    };
  });

  return joinedSpace;
}

export async function leaveCloudSpace(spaceId: string, uid: string): Promise<void> {
  if (!isFirebaseConfigured()) return;
  const db = getFirebaseDb();
  const spaceRef = doc(db, 'spaces', spaceId);
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(spaceRef);
    if (!snap.exists()) return;
    const raw = snap.data();
    const memberUids = Array.isArray(raw.memberUids)
      ? (raw.memberUids as string[]).filter((id) => id !== uid)
      : [];
    const members = Array.isArray(raw.members)
      ? (raw.members as SpaceMember[]).filter((m) => m.id !== uid)
      : [];
    if (memberUids.length === 0) {
      tx.delete(spaceRef);
      return;
    }
    const nextOwner = raw.ownerUid === uid ? memberUids[0] : raw.ownerUid;
    tx.update(spaceRef, {
      ownerUid: nextOwner,
      memberUids,
      members,
      [`memberPushTokens.${uid}`]: deleteField(),
      updatedAt: new Date().toISOString(),
    });
  });
}

export async function saveMemberPushTokenToCloud(
  uid: string,
  sharedSpaceIds: string[],
  expoPushToken: string
): Promise<void> {
  if (!isFirebaseConfigured() || !expoPushToken) return;
  const db = getFirebaseDb();
  const now = new Date().toISOString();
  await setDoc(
    doc(db, 'users', uid),
    {
      expoPushToken,
      updatedAt: now,
    },
    { merge: true }
  );

  for (const spaceId of sharedSpaceIds) {
    await setDoc(
      doc(db, 'spaces', spaceId),
      {
        memberPushTokens: {
          [uid]: expoPushToken,
        },
      },
      { merge: true }
    );
  }
}

export async function pushPhotoMetadataToCloud(photo: PapPhoto): Promise<void> {
  if (!isFirebaseConfigured()) return;
  const db = getFirebaseDb();
  await setDoc(
    doc(db, 'spaces', photo.spaceId, 'photos', photo.id),
    serializePhotoForFirestore(photo),
    { merge: true }
  );
}

export async function pushCommentToCloud(spaceId: string, comment: PhotoComment): Promise<void> {
  if (!isFirebaseConfigured()) return;
  const db = getFirebaseDb();
  await setDoc(
    doc(db, 'spaces', spaceId, 'comments', comment.id),
    serializeCommentForFirestore(comment),
    { merge: true }
  );
}

export async function deleteCommentFromCloud(spaceId: string, commentId: string): Promise<void> {
  if (!isFirebaseConfigured()) return;
  const db = getFirebaseDb();
  await setDoc(
    doc(db, 'spaces', spaceId, 'comments', commentId),
    {
      id: commentId,
      purged: true,
      serverUpdatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

export async function deletePhotoDocFromCloud(spaceId: string, photoId: string): Promise<void> {
  if (!isFirebaseConfigured()) return;
  const db = getFirebaseDb();
  await setDoc(
    doc(db, 'spaces', spaceId, 'photos', photoId),
    {
      id: photoId,
      spaceId,
      purged: true,
      deletedAt: new Date().toISOString(),
      serverUpdatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

export async function pushDateToCloud(item: ImportantDate): Promise<void> {
  if (!isFirebaseConfigured()) return;
  const db = getFirebaseDb();
  await setDoc(
    doc(db, 'spaces', item.spaceId, 'dates', item.id),
    serializeDateForFirestore(item),
    { merge: true }
  );
}

export async function deleteDateFromCloud(spaceId: string, dateId: string): Promise<void> {
  if (!isFirebaseConfigured()) return;
  const db = getFirebaseDb();
  await setDoc(
    doc(db, 'spaces', spaceId, 'dates', dateId),
    {
      id: dateId,
      spaceId,
      purged: true,
      deletedAt: new Date().toISOString(),
      serverUpdatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

export function subscribeUserSharedSpaces(
  uid: string,
  onSpaces: (spaces: Space[], cloudTokenBySpace: Record<string, string>) => void,
  onError?: (err: Error) => void
): () => void {
  if (!isFirebaseConfigured()) return () => undefined;
  const db = getFirebaseDb();
  const q = query(collection(db, 'spaces'), where('memberUids', 'array-contains', uid));
  return onSnapshot(
    q,
    (snapshot) => {
      const cloudTokenBySpace: Record<string, string> = {};
      const list = snapshot.docs.map((d) => {
        const raw = d.data() as Record<string, unknown>;
        const parsed = parseRemoteSpace(raw);
        const rawTokens =
          raw.memberPushTokens && typeof raw.memberPushTokens === 'object'
            ? (raw.memberPushTokens as Record<string, unknown>)
            : {};
        const uidToken = rawTokens[uid];
        cloudTokenBySpace[parsed.id] = typeof uidToken === 'string' ? uidToken.trim() : '';
        return parsed;
      });
      onSpaces(list, cloudTokenBySpace);
    },
    (err) => {
      onError?.(err);
    }
  );
}

export interface DeltaSyncCursors {
  photosMs?: number | null;
  commentsMs?: number | null;
  datesMs?: number | null;
}

function resolveNextCursorMs(
  docs: { data: () => Record<string, unknown> }[],
  prevCursorMs: number | null | undefined,
  isFullSync: boolean,
  fromCache: boolean
): number {
  let maxMs = 0;
  for (const d of docs) {
    const ms = extractServerUpdatedMs(d.data());
    if (ms && ms > maxMs) {
      maxMs = ms;
    }
  }
  if (maxMs > 0) {
    return Math.max(prevCursorMs ?? 0, maxMs);
  }
  if (isFullSync && !fromCache) {
    return Math.max(prevCursorMs ?? 0, Date.now() - 30_000);
  }
  return prevCursorMs ?? 0;
}

export function subscribeSharedSpaceContent(
  spaceId: string,
  currentUid: string,
  callbacks: {
    cursors?: DeltaSyncCursors;
    onPhotosDelta: (payload: {
      upserts: PapPhoto[];
      purgedIds: string[];
      isFullSync: boolean;
      nextCursorMs: number;
    }) => void;
    onCommentsDelta: (payload: {
      upserts: PhotoComment[];
      purgedIds: string[];
      isFullSync: boolean;
      nextCursorMs: number;
    }) => void;
    onDatesDelta: (payload: {
      upserts: ImportantDate[];
      purgedIds: string[];
      isFullSync: boolean;
      nextCursorMs: number;
    }) => void;
    onError?: (err: Error) => void;
  }
): () => void {
  if (!isFirebaseConfigured()) return () => undefined;
  const db = getFirebaseDb();

  const emptyCommentMap = new Map<string, PhotoComment[]>();

  const photosCursorMs = callbacks.cursors?.photosMs;
  const photosFullSync = !(photosCursorMs && photosCursorMs > 0);
  const photosTarget = photosFullSync
    ? collection(db, 'spaces', spaceId, 'photos')
    : query(
        collection(db, 'spaces', spaceId, 'photos'),
        where('serverUpdatedAt', '>', Timestamp.fromMillis(Math.max(0, photosCursorMs - 1000)))
      );

  const unsubPhotos = onSnapshot(
    photosTarget,
    (snap) => {
      const upserts: PapPhoto[] = [];
      const purgedIds: string[] = [];
      for (const d of snap.docs) {
        const raw = d.data() as Record<string, unknown>;
        if (raw.purged === true) {
          purgedIds.push(String(raw.id ?? d.id));
        } else {
          upserts.push(parseRemotePhoto(raw, emptyCommentMap, currentUid));
        }
      }
      const nextCursorMs = resolveNextCursorMs(
        snap.docs,
        photosCursorMs,
        photosFullSync,
        snap.metadata.fromCache
      );
      callbacks.onPhotosDelta({
        upserts,
        purgedIds,
        isFullSync: photosFullSync,
        nextCursorMs,
      });
    },
    (err) => callbacks.onError?.(err)
  );

  const commentsCursorMs = callbacks.cursors?.commentsMs;
  const commentsFullSync = !(commentsCursorMs && commentsCursorMs > 0);
  const commentsTarget = commentsFullSync
    ? collection(db, 'spaces', spaceId, 'comments')
    : query(
        collection(db, 'spaces', spaceId, 'comments'),
        where('serverUpdatedAt', '>', Timestamp.fromMillis(Math.max(0, commentsCursorMs - 1000)))
      );

  const unsubComments = onSnapshot(
    commentsTarget,
    (snap) => {
      const upserts: PhotoComment[] = [];
      const purgedIds: string[] = [];
      for (const d of snap.docs) {
        const raw = d.data() as Record<string, unknown>;
        if (raw.purged === true) {
          purgedIds.push(String(raw.id ?? d.id));
        } else {
          upserts.push({
            id: String(raw.id ?? d.id),
            photoId: String(raw.photoId ?? ''),
            authorId: String(raw.authorId ?? ''),
            authorName: String(raw.authorName ?? 'Anggota'),
            text: String(raw.text ?? ''),
            syncStatus: 'synced',
            createdAt: String(raw.createdAt ?? new Date().toISOString()),
          });
        }
      }
      const nextCursorMs = resolveNextCursorMs(
        snap.docs,
        commentsCursorMs,
        commentsFullSync,
        snap.metadata.fromCache
      );
      callbacks.onCommentsDelta({
        upserts,
        purgedIds,
        isFullSync: commentsFullSync,
        nextCursorMs,
      });
    },
    (err) => callbacks.onError?.(err)
  );

  const datesCursorMs = callbacks.cursors?.datesMs;
  const datesFullSync = !(datesCursorMs && datesCursorMs > 0);
  const datesTarget = datesFullSync
    ? collection(db, 'spaces', spaceId, 'dates')
    : query(
        collection(db, 'spaces', spaceId, 'dates'),
        where('serverUpdatedAt', '>', Timestamp.fromMillis(Math.max(0, datesCursorMs - 1000)))
      );

  const unsubDates = onSnapshot(
    datesTarget,
    (snap) => {
      const upserts: ImportantDate[] = [];
      const purgedIds: string[] = [];
      for (const d of snap.docs) {
        const raw = d.data() as Record<string, unknown>;
        if (raw.purged === true) {
          purgedIds.push(String(raw.id ?? d.id));
        } else {
          upserts.push({
            id: String(raw.id ?? d.id),
            spaceId,
            title: String(raw.title ?? ''),
            dateIso: String(raw.dateIso ?? ''),
            category: (raw.category as DateCategory) ?? 'Trip',
            reminderEnabled: Boolean(raw.reminderEnabled),
            notificationId: null,
            autoBirthday: Boolean(raw.autoBirthday),
            syncStatus: 'synced',
            createdAt: String(raw.createdAt ?? new Date().toISOString()),
            updatedAt: String(raw.updatedAt ?? new Date().toISOString()),
          });
        }
      }
      const nextCursorMs = resolveNextCursorMs(
        snap.docs,
        datesCursorMs,
        datesFullSync,
        snap.metadata.fromCache
      );
      callbacks.onDatesDelta({
        upserts,
        purgedIds,
        isFullSync: datesFullSync,
        nextCursorMs,
      });
    },
    (err) => callbacks.onError?.(err)
  );

  return () => {
    unsubPhotos();
    unsubComments();
    unsubDates();
  };
}
