import { create } from 'zustand';

import { getDatabase } from '@/db/database';
import { seedInitialDataIfEmpty } from '@/db/seed';
import { dateRepository } from '@/repositories/date.repository';
import { photoRepository } from '@/repositories/photo.repository';
import { spaceRepository } from '@/repositories/space.repository';
import { syncQueueRepository } from '@/repositories/syncQueue.repository';
import {
  signInWithGoogleAccount,
  signOutGoogleAccount,
  subscribeAuthState,
  updateAuthDisplayNameInCloud,
} from '@/services/auth.service';
import {
  calculateLocalPhotosStorageBytes,
  copyBundledSampleToLocal,
  deleteAllLocalPhotos,
  deleteLocalPhoto,
  deleteSpacePhotoDir,
  saveProcessedPhoto,
} from '@/services/fileStorage.service';
import { getCurrentFirebaseIdToken } from '@/services/firebase.service';
import {
  ensureSpaceInviteCode,
  joinSpaceByInviteCode,
  leaveCloudSpace,
  saveMemberPushTokenToCloud,
  subscribeSharedSpaceContent,
  subscribeUserSharedSpaces,
} from '@/services/firestoreSync.service';
import {
  initNotificationChannels,
  registerExpoPushTokenDetailed,
  sendSpacePushNotification,
} from '@/services/pushNotification.service';
import {
  cancelScheduledReminder,
  scheduleDailyStreakReminder,
  scheduleDateReminderH1,
  sendImmediateLocalTestNotification,
} from '@/services/localNotification.service';
import {
  exportLocalBackupFile,
  importLocalBackupFile,
} from '@/services/localBackup.service';
import {
  processSyncQueue,
  promoteSpacesToCloud,
  syncMissingOrUpdatedMediaForSpace,
} from '@/services/syncEngine.service';
import { syncLocalWidgetSnapshot } from '@/services/widgetBridge.service';
import { SAMPLE_PHOTO_ASSETS } from '@/utils/constants';
import {
  formatDayMonthShort,
  formatTimeHHMM,
  getTodayDateKey,
  isAnnualRecurringCategory,
  parseIsoDate,
  shiftMonth,
} from '@/utils/date.utils';
import { setHapticsEnabled, triggerHaptic } from '@/utils/haptics.utils';
import { generateUuid } from '@/utils/id.utils';
import {
  computeNextStreakAfterAdd,
  computeNextStreakAfterDelete,
  computeStreakStatus,
} from '@/utils/streak.utils';
import {
  aggregateReactionsFromMap,
  collectUserOwnershipSets,
  shouldSyncSpaceToCloud,
} from '@/utils/sync.utils';
import type {
  AppTabKey,
  ArchiveFaceFilter,
  ArchiveViewMode,
  AuthUserProfile,
  CalendarCharacterId,
  CalendarFrameStyle,
  DateCategory,
  ImportantDate,
  OnThisDayMemory,
  PapMoodTag,
  PapPhoto,
  PhotoLocation,
  ReactionEmoji,
  Space,
  SpaceMember,
  SpaceMode,
  ThemePresetId,
} from '@/types/domain.types';

export interface PhotoStackTarget {
  dateKey: string;
  initialIndex: number;
}

interface AppState {
  isReady: boolean;
  darkMode: boolean;
  localUserName: string;
  spaces: Space[];
  activeSpaceId: string;
  photosBySpace: Record<string, PapPhoto[]>;
  trashedBySpace: Record<string, PapPhoto[]>;
  datesBySpace: Record<string, ImportantDate[]>;
  onThisDayBySpace: Record<string, OnThisDayMemory | null>;
  storageBytes: number;

  // Navigation & View state
  viewAllSpaces: boolean;
  activeTab: AppTabKey;
  tabMinimized: boolean;
  calendarCharacter: CalendarCharacterId;
  calYear: number;
  calMonth: number;
  archiveView: ArchiveViewMode;
  archiveMonthFilter: string; // 'all' or 'YYYY-MM'
  archiveSpecialOnly: boolean;
  archiveSenderFilter: string;
  archiveSearchQuery: string;
  archiveFaceFilter: ArchiveFaceFilter;
  archiveMoodFilter: PapMoodTag | 'all';
  selectedMapPhotoId: string | null;
  dismissedOnThisDay: boolean;
  lastAddedDateKey: string | null;

  // Feedback
  toastMessage: string | null;
  toastNonce: number;
  confettiNonce: number;

  // Modal / Sheet flags
  composerOpen: boolean;
  composerPrefillPrompt: string;
  composerDateKey: string | null;
  photoStackTarget: PhotoStackTarget | null;
  spaceSwitcherOpen: boolean;
  createSpaceOpen: boolean;
  addDateOpen: boolean;
  editingDate: ImportantDate | null;
  recapOpen: boolean;
  onThisDayOpen: boolean;
  widgetPreviewOpen: boolean;
  storyOpen: boolean;
  insightsOpen: boolean;
  yearHeatmapOpen: boolean;
  membersModalOpen: boolean;
  trashModalOpen: boolean;
  joinSpaceModalOpen: boolean;
  shareSpaceModalOpen: boolean;
  cloudMigrationModalOpen: boolean;
  pendingInviteCode: string;
  streakReminderEnabled: boolean;
  hapticsEnabled: boolean;
  onboardingCompleted: boolean;

  // Cloud & Auth (Tahap 2)
  authUser: AuthUserProfile | null;
  authLoading: boolean;
  syncState: 'idle' | 'syncing' | 'error';
  syncMessage: string | null;
  pendingSyncCount: number;

  // Actions
  bootstrap: () => Promise<void>;
  completeOnboarding: (params: {
    userName: string;
    spaceName: string;
    spaceType: SpaceMode;
    themeId: ThemePresetId;
    mode: 'sample' | 'empty';
  }) => Promise<void>;
  setActiveTab: (tab: AppTabKey) => void;
  setTabMinimized: (minimized: boolean) => void;
  setCalendarCharacter: (character: CalendarCharacterId) => void;
  shiftCalendarMonth: (delta: number) => void;
  setCalendarMonthYear: (year: number, month: number) => void;
  setArchiveView: (mode: ArchiveViewMode) => void;
  setArchiveMonthFilter: (filter: string) => void;
  toggleArchiveSpecialOnly: () => void;
  setArchiveSenderFilter: (sender: string) => void;
  setArchiveSearchQuery: (query: string) => void;
  setArchiveFaceFilter: (filter: ArchiveFaceFilter) => void;
  setArchiveMoodFilter: (filter: PapMoodTag | 'all') => void;
  resetArchiveFilters: () => void;
  setSelectedMapPhotoId: (photoId: string | null) => void;

  switchSpace: (spaceId: string) => void;
  setViewAllSpaces: (enabled: boolean) => void;
  createSpace: (params: { name: string; type: SpaceMode; themeId: ThemePresetId }) => void;
  renameActiveSpace: (name: string) => void;
  deleteSpace: (spaceId: string) => Promise<void>;
  setLocalUserName: (name: string) => void;
  saveSpaceMembers: (members: SpaceMember[]) => Promise<void>;
  resetDemoDataToFreshSpace: () => Promise<void>;
  toggleDarkMode: () => void;
  setSpaceTheme: (themeId: ThemePresetId) => void;
  setSpaceFrame: (frameStyle: CalendarFrameStyle) => void;
  toggleSpaceHd: () => void;
  toggleHapticsEnabled: () => void;

  openComposer: (prefillPrompt?: string, dateKey?: string | null) => void;
  closeComposer: () => void;
  openPhotoStack: (dateKey: string, initialIndex?: number) => void;
  closePhotoStack: () => void;
  setSpaceSwitcherOpen: (open: boolean) => void;
  setCreateSpaceOpen: (open: boolean) => void;
  setAddDateOpen: (open: boolean, editing?: ImportantDate | null) => void;
  setRecapOpen: (open: boolean) => void;
  setOnThisDayOpen: (open: boolean) => void;
  setWidgetPreviewOpen: (open: boolean) => void;
  setStoryOpen: (open: boolean) => void;
  setInsightsOpen: (open: boolean) => void;
  setYearHeatmapOpen: (open: boolean) => void;
  setMembersModalOpen: (open: boolean) => void;
  setTrashModalOpen: (open: boolean) => void;
  setJoinSpaceModalOpen: (open: boolean, prefillCode?: string) => void;
  setShareSpaceModalOpen: (open: boolean) => void;
  setCloudMigrationModalOpen: (open: boolean) => void;
  dismissOnThisDay: () => void;

  // Cloud Auth & Sync Actions (Tahap 2)
  signInWithGoogle: () => Promise<boolean>;
  signOutGoogle: () => Promise<void>;
  triggerCloudSync: () => Promise<void>;
  enableCloudSyncForSpace: (spaceId: string) => Promise<string | null>;
  migrateLocalSpacesToCloud: (spaceIds: string[]) => Promise<void>;
  joinSpaceByCode: (rawCode: string) => Promise<boolean>;
  leaveSharedSpace: (spaceId: string) => Promise<void>;
  jumpToTodayMonth: () => void;

  submitPap: (params: {
    spaceId: string;
    sourceUri: string | null;
    sampleKey?: 'coffee' | 'sunset' | 'dinner' | 'lunch' | 'campus' | 'concert';
    caption: string;
    location: PhotoLocation | null;
    special: boolean;
    sticker: string;
    targetDateKey?: string | null;
    focalX?: number;
    focalY?: number;
    faceCount?: number;
    smileScore?: number;
    moodTag?: PapMoodTag | null;
  }) => Promise<void>;
  submitBatchPaps: (
    items: {
      spaceId: string;
      sourceUri: string;
      dateKey: string;
      location: PhotoLocation | null;
      focalX: number;
      focalY: number;
      faceCount: number;
      smileScore: number;
      caption?: string;
    }[]
  ) => Promise<number>;
  updatePapDetails: (params: {
    photoId: string;
    caption: string;
    location: PhotoLocation | null;
    sticker: string | null;
    focalX?: number;
    focalY?: number;
    moodTag?: PapMoodTag | null;
  }) => void;
  deletePap: (photo: PapPhoto) => Promise<void>;
  restoreTrashedPap: (photoId: string) => Promise<void>;
  permanentlyDeleteTrashedPap: (photo: PapPhoto) => Promise<void>;
  emptyTrashForActiveSpace: () => Promise<void>;
  toggleSpecial: (photoId: string) => void;
  toggleReaction: (photoId: string, emoji: ReactionEmoji) => void;
  addComment: (photoId: string, text: string) => void;
  deleteComment: (photoId: string, commentId: string) => void;

  addImportantDate: (params: {
    title: string;
    dateIso: string;
    category: DateCategory;
  }) => Promise<void>;
  updateImportantDate: (params: {
    dateId: string;
    title: string;
    dateIso: string;
    category: DateCategory;
  }) => Promise<void>;
  toggleDateReminder: (dateId: string) => Promise<void>;
  deleteImportantDate: (dateId: string) => Promise<void>;
  toggleStreakReminder: () => Promise<void>;
  testPushNotification: () => Promise<{ ok: boolean; title: string; message: string }>;
  exportBackup: () => Promise<void>;
  importBackup: () => Promise<void>;

  jumpToMapPhoto: (photoId: string) => void;
  refreshWidgetSnapshot: () => void;
  showToast: (message: string) => void;
  triggerConfetti: () => void;
}

const nowDate = new Date();

let unsubAuth: (() => void) | null = null;
let unsubSharedSpaces: (() => void) | null = null;
const spaceContentUnsubs = new Map<string, () => void>();
let cachedSessionPushToken: string | null = null;
let pushRegistrationInFlight = false;
let pushRegistrationQueued = false;
let latestCloudTokenBySpace: Record<string, string> = {};

async function syncPushTokensForUid(
  uid: string,
  cloudTokenBySpace: Record<string, string>
): Promise<void> {
  latestCloudTokenBySpace = cloudTokenBySpace;
  if (Object.keys(cloudTokenBySpace).length === 0) return;

  if (pushRegistrationInFlight) {
    pushRegistrationQueued = true;
    return;
  }

  pushRegistrationInFlight = true;
  try {
    const token = cachedSessionPushToken
      ? cachedSessionPushToken
      : (await registerExpoPushTokenDetailed()).token;
    if (!token) return;
    cachedSessionPushToken = token;

    const targetMap = latestCloudTokenBySpace;
    const missingSpaceIds = Object.keys(targetMap).filter((sid) => targetMap[sid] !== token);
    if (missingSpaceIds.length > 0) {
      await saveMemberPushTokenToCloud(uid, missingSpaceIds, token);
    }
  } catch {
    // Abaikan kegagalan sementara agar bisa dicoba ulang di sesi/foreground berikutnya
  } finally {
    pushRegistrationInFlight = false;
    if (pushRegistrationQueued) {
      pushRegistrationQueued = false;
      void syncPushTokensForUid(uid, latestCloudTokenBySpace);
    }
  }
}

function readDeltaCursorMs(spaceId: string, kind: 'photos' | 'comments' | 'dates'): number | null {
  const raw = spaceRepository.getPreference(`delta_cursor:${spaceId}:${kind}`);
  if (!raw) return null;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function saveDeltaCursorMs(spaceId: string, kind: 'photos' | 'comments' | 'dates', ms: number): void {
  if (!Number.isFinite(ms) || ms <= 0) return;
  spaceRepository.setPreference(`delta_cursor:${spaceId}:${kind}`, String(Math.floor(ms)));
}

function teardownCloudListeners(includeAuth = false): void {
  if (unsubSharedSpaces) {
    unsubSharedSpaces();
    unsubSharedSpaces = null;
  }
  spaceContentUnsubs.forEach((unsub) => unsub());
  spaceContentUnsubs.clear();
  pushRegistrationInFlight = false;
  pushRegistrationQueued = false;
  latestCloudTokenBySpace = {};
  if (includeAuth && unsubAuth) {
    unsubAuth();
    unsubAuth = null;
  }
}

function findPhotoSpaceId(
  photosBySpace: Record<string, PapPhoto[]>,
  fallbackSpaceId: string,
  photoId: string
): string {
  if ((photosBySpace[fallbackSpaceId] ?? []).some((p) => p.id === photoId)) {
    return fallbackSpaceId;
  }
  for (const [sid, list] of Object.entries(photosBySpace)) {
    if (list.some((p) => p.id === photoId)) {
      return sid;
    }
  }
  return fallbackSpaceId;
}

function findDateSpaceId(
  datesBySpace: Record<string, ImportantDate[]>,
  fallbackSpaceId: string,
  dateId: string
): string {
  if ((datesBySpace[fallbackSpaceId] ?? []).some((d) => d.id === dateId)) {
    return fallbackSpaceId;
  }
  for (const [sid, list] of Object.entries(datesBySpace)) {
    if (list.some((d) => d.id === dateId)) {
      return sid;
    }
  }
  return fallbackSpaceId;
}

function syncWidgetForSpace(state: {
  spaces: Space[];
  activeSpaceId: string;
  photosBySpace: Record<string, PapPhoto[]>;
  datesBySpace: Record<string, ImportantDate[]>;
}) {
  const space = state.spaces.find((s) => s.id === state.activeSpaceId);
  if (!space) return;
  void syncLocalWidgetSnapshot({
    space,
    photos: state.photosBySpace[space.id] ?? [],
    dates: state.datesBySpace[space.id] ?? [],
  });
}

function computeNextBirthdayIso(rawIso: string, today: Date = new Date()): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(rawIso)) return null;
  const month = Number(rawIso.slice(5, 7));
  const day = Number(rawIso.slice(8, 10));
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const todayMid = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  let candidate = new Date(today.getFullYear(), month - 1, day);
  if (candidate < todayMid) {
    candidate = new Date(today.getFullYear() + 1, month - 1, day);
  }
  const mm = String(candidate.getMonth() + 1).padStart(2, '0');
  const dd = String(candidate.getDate()).padStart(2, '0');
  return `${candidate.getFullYear()}-${mm}-${dd}`;
}

export const useAppStore = create<AppState>((set, get) => ({
  isReady: false,
  darkMode: false,
  localUserName: 'Kamu',
  spaces: [],
  activeSpaceId: '',
  photosBySpace: {},
  trashedBySpace: {},
  datesBySpace: {},
  onThisDayBySpace: {},
  storageBytes: 0,

  activeTab: 'calendar',
  viewAllSpaces: false,
  tabMinimized: false,
  calendarCharacter: 'none',
  calYear: nowDate.getFullYear(),
  calMonth: nowDate.getMonth() + 1,
  archiveView: 'grid',
  archiveMonthFilter: 'all',
  archiveSpecialOnly: false,
  archiveSenderFilter: 'all',
  archiveSearchQuery: '',
  archiveFaceFilter: 'all',
  archiveMoodFilter: 'all',
  selectedMapPhotoId: null,
  dismissedOnThisDay: false,
  lastAddedDateKey: null,

  toastMessage: null,
  toastNonce: 0,
  confettiNonce: 0,

  composerOpen: false,
  composerPrefillPrompt: '',
  composerDateKey: null,
  photoStackTarget: null,
  spaceSwitcherOpen: false,
  createSpaceOpen: false,
  addDateOpen: false,
  editingDate: null,
  recapOpen: false,
  onThisDayOpen: false,
  widgetPreviewOpen: false,
  storyOpen: false,
  insightsOpen: false,
  yearHeatmapOpen: false,
  membersModalOpen: false,
  trashModalOpen: false,
  joinSpaceModalOpen: false,
  shareSpaceModalOpen: false,
  cloudMigrationModalOpen: false,
  pendingInviteCode: '',
  streakReminderEnabled: false,
  hapticsEnabled: true,
  onboardingCompleted: true,

  authUser: null,
  authLoading: false,
  syncState: 'idle',
  syncMessage: null,
  pendingSyncCount: 0,

  bootstrap: async () => {
    getDatabase();
    void initNotificationChannels();
    const existingSpaces = spaceRepository.getAllSpaces();
    const onboardingDonePref = spaceRepository.getPreference('onboardingCompleted');

    if (existingSpaces.length === 0 && onboardingDonePref !== 'true') {
      const savedDark = spaceRepository.getPreference('darkMode') === 'true';
      set({
        isReady: true,
        onboardingCompleted: false,
        darkMode: savedDark,
        spaces: [],
        activeSpaceId: '',
        photosBySpace: {},
        trashedBySpace: {},
        datesBySpace: {},
        onThisDayBySpace: {},
        storageBytes: 0,
      });
      return;
    }

    if (existingSpaces.length > 0 && onboardingDonePref !== 'true') {
      spaceRepository.setPreference('onboardingCompleted', 'true');
    }

    if (existingSpaces.length === 0) {
      await seedInitialDataIfEmpty();
    }

    await photoRepository.purgeExpiredTrash(30);

    const spaces = spaceRepository.getAllSpaces();
    const savedActiveId = spaceRepository.getPreference('activeSpaceId');
    const savedViewAll = spaceRepository.getPreference('viewAllSpaces') === 'true';
    const savedDark = spaceRepository.getPreference('darkMode') === 'true';
    const rawCharacter = spaceRepository.getPreference('calendarCharacter');
    const validCharacters: CalendarCharacterId[] = [
      'ghost',
      'kuyang',
      'santa',
      'astronaut',
      'cat',
      'frog',
      'snowman',
    ];
    const savedCharacter: CalendarCharacterId = validCharacters.includes(
      rawCharacter as CalendarCharacterId
    )
      ? (rawCharacter as CalendarCharacterId)
      : 'none';
    const streakReminderEnabled =
      spaceRepository.getPreference('streakReminderEnabled') === 'true';
    const hapticsPref = spaceRepository.getPreference('hapticsEnabled') !== 'false';
    setHapticsEnabled(hapticsPref);
    const localUserName = spaceRepository.getLocalUserName();
    const activeSpaceId =
      spaces.find((s) => s.id === savedActiveId)?.id ?? spaces[0]?.id ?? '';
    const pendingSyncCount = syncQueueRepository.getPendingCount();

    const photosBySpace: Record<string, PapPhoto[]> = {};
    const trashedBySpace: Record<string, PapPhoto[]> = {};
    const datesBySpace: Record<string, ImportantDate[]> = {};
    const onThisDayBySpace: Record<string, OnThisDayMemory | null> = {};

    for (const sp of spaces) {
      photosBySpace[sp.id] = photoRepository.getPhotosBySpace(sp.id);
      trashedBySpace[sp.id] = photoRepository.getTrashedPhotos(sp.id);
      datesBySpace[sp.id] = dateRepository.getDatesBySpace(sp.id);
      onThisDayBySpace[sp.id] = photoRepository.getOnThisDayMemory(sp.id);
    }

    const storageBytes = await calculateLocalPhotosStorageBytes();

    set({
      isReady: true,
      onboardingCompleted: true,
      darkMode: savedDark,
      calendarCharacter: savedCharacter,
      streakReminderEnabled,
      hapticsEnabled: hapticsPref,
      localUserName,
      viewAllSpaces: spaces.length > 1 ? savedViewAll : false,
      spaces,
      activeSpaceId,
      photosBySpace,
      trashedBySpace,
      datesBySpace,
      onThisDayBySpace,
      storageBytes,
      pendingSyncCount,
    });

    syncWidgetForSpace({ spaces, activeSpaceId, photosBySpace, datesBySpace });

    if (!unsubAuth) {
      unsubAuth = subscribeAuthState((fbUser) => {
        teardownCloudListeners(false);
        if (!fbUser) {
          set({ authUser: null });
          return;
        }

        const currentLocalName = get().localUserName;
        const effectiveProfile =
          currentLocalName && currentLocalName !== 'Kamu'
            ? { ...fbUser, displayName: currentLocalName }
            : fbUser;
        set({ authUser: effectiveProfile });

        if (currentLocalName === 'Kamu' && fbUser.displayName) {
          spaceRepository.setLocalUserName(fbUser.displayName);
          set({ localUserName: fbUser.displayName });
        }

        unsubSharedSpaces = subscribeUserSharedSpaces(
          fbUser.uid,
          (remoteSpaces, cloudTokenBySpace) => {
            for (const rs of remoteSpaces) {
              spaceRepository.upsertCloudSpace(rs);
            }
            const refreshedSpaces = spaceRepository.getAllSpaces();
            set((prev) => {
              const photosMap = { ...prev.photosBySpace };
              const trashedMap = { ...prev.trashedBySpace };
              const datesMap = { ...prev.datesBySpace };
              const otdMap = { ...prev.onThisDayBySpace };
              for (const sp of refreshedSpaces) {
                if (!photosMap[sp.id]) photosMap[sp.id] = photoRepository.getPhotosBySpace(sp.id);
                if (!trashedMap[sp.id]) trashedMap[sp.id] = photoRepository.getTrashedPhotos(sp.id);
                if (!datesMap[sp.id]) datesMap[sp.id] = dateRepository.getDatesBySpace(sp.id);
                if (otdMap[sp.id] === undefined) otdMap[sp.id] = photoRepository.getOnThisDayMemory(sp.id);
              }
              return {
                spaces: refreshedSpaces,
                photosBySpace: photosMap,
                trashedBySpace: trashedMap,
                datesBySpace: datesMap,
                onThisDayBySpace: otdMap,
              };
            });

            const remoteIds = new Set(remoteSpaces.map((s) => s.id));
            void syncPushTokensForUid(fbUser.uid, cloudTokenBySpace);
            for (const [subSpaceId, unsub] of spaceContentUnsubs.entries()) {
              if (!remoteIds.has(subSpaceId)) {
                unsub();
                spaceContentUnsubs.delete(subSpaceId);
              }
            }

            for (const rSpace of remoteSpaces) {
              if (spaceContentUnsubs.has(rSpace.id)) continue;
              const unsubContent = subscribeSharedSpaceContent(rSpace.id, fbUser.uid, {
                cursors: {
                  photosMs: readDeltaCursorMs(rSpace.id, 'photos'),
                  commentsMs: readDeltaCursorMs(rSpace.id, 'comments'),
                  datesMs: readDeltaCursorMs(rSpace.id, 'dates'),
                },
                onPhotosDelta: ({ upserts, purgedIds, isFullSync, nextCursorMs }) => {
                  const deletedFromReconcile = isFullSync
                    ? photoRepository.reconcileRemotePhotosForSpace(rSpace.id, upserts)
                    : [];
                  const deletedFromPurge = photoRepository.applyRemotePhotoDeltas(
                    rSpace.id,
                    isFullSync ? [] : upserts,
                    purgedIds
                  );
                  const deletedLocalPaths = [...deletedFromReconcile, ...deletedFromPurge];
                  saveDeltaCursorMs(rSpace.id, 'photos', nextCursorMs);

                  const activePhotos = photoRepository.getPhotosBySpace(rSpace.id);
                  const trashedPhotos = photoRepository.getTrashedPhotos(rSpace.id);
                  const computedStreak = computeStreakStatus(
                    activePhotos.map((p) => p.dateKey)
                  ).streakDays;
                  const currentSpace = spaceRepository
                    .getAllSpaces()
                    .find((sp) => sp.id === rSpace.id);
                  let updatedSpaces: Space[] | null = null;
                  if (currentSpace && currentSpace.streakDays !== computedStreak) {
                    spaceRepository.updateStreak(rSpace.id, computedStreak);
                    updatedSpaces = spaceRepository.getAllSpaces();
                  }

                  set((prev) => ({
                    ...(updatedSpaces ? { spaces: updatedSpaces } : {}),
                    photosBySpace: { ...prev.photosBySpace, [rSpace.id]: activePhotos },
                    trashedBySpace: { ...prev.trashedBySpace, [rSpace.id]: trashedPhotos },
                    onThisDayBySpace: {
                      ...prev.onThisDayBySpace,
                      [rSpace.id]: photoRepository.getOnThisDayMemory(rSpace.id),
                    },
                  }));

                  if (deletedLocalPaths.length > 0) {
                    void Promise.all(deletedLocalPaths.map((p) => deleteLocalPhoto(p)))
                      .then(() => calculateLocalPhotosStorageBytes())
                      .then((bytes) => set({ storageBytes: bytes }));
                  }

                  void syncMissingOrUpdatedMediaForSpace(rSpace, activePhotos, () => {
                    const updatedPhotos = photoRepository.getPhotosBySpace(rSpace.id);
                    void calculateLocalPhotosStorageBytes().then((bytes) => {
                      set((prev) => {
                        const photosBySpaceNext = {
                          ...prev.photosBySpace,
                          [rSpace.id]: updatedPhotos,
                        };
                        syncWidgetForSpace({
                          spaces: prev.spaces,
                          activeSpaceId: prev.activeSpaceId,
                          photosBySpace: photosBySpaceNext,
                          datesBySpace: prev.datesBySpace,
                        });
                        return {
                          storageBytes: bytes,
                          photosBySpace: photosBySpaceNext,
                        };
                      });
                    });
                  });
                },
                onCommentsDelta: ({ upserts, purgedIds, isFullSync, nextCursorMs }) => {
                  if (isFullSync) {
                    photoRepository.reconcileRemoteCommentsForSpace(rSpace.id, upserts);
                    photoRepository.applyRemoteCommentDeltas([], purgedIds);
                  } else {
                    photoRepository.applyRemoteCommentDeltas(upserts, purgedIds);
                  }
                  saveDeltaCursorMs(rSpace.id, 'comments', nextCursorMs);
                  const activePhotos = photoRepository.getPhotosBySpace(rSpace.id);
                  const trashedPhotos = photoRepository.getTrashedPhotos(rSpace.id);
                  set((prev) => ({
                    photosBySpace: { ...prev.photosBySpace, [rSpace.id]: activePhotos },
                    trashedBySpace: { ...prev.trashedBySpace, [rSpace.id]: trashedPhotos },
                  }));
                },
                onDatesDelta: ({ upserts, purgedIds, isFullSync, nextCursorMs }) => {
                  const reconciled = isFullSync
                    ? dateRepository.reconcileRemoteDatesForSpace(rSpace.id, upserts)
                    : { deletedNotificationIds: [] };
                  const purged = dateRepository.applyRemoteDateDeltas(
                    rSpace.id,
                    isFullSync ? [] : upserts,
                    purgedIds
                  );
                  for (const notifId of [
                    ...reconciled.deletedNotificationIds,
                    ...purged.deletedNotificationIds,
                  ]) {
                    void cancelScheduledReminder(notifId);
                  }
                  saveDeltaCursorMs(rSpace.id, 'dates', nextCursorMs);
                  const refreshedDates = dateRepository.getDatesBySpace(rSpace.id);
                  set((prev) => ({
                    datesBySpace: { ...prev.datesBySpace, [rSpace.id]: refreshedDates },
                  }));
                },
              });
              spaceContentUnsubs.set(rSpace.id, unsubContent);
            }
          },
          (err) => {
            set({ syncState: 'error', syncMessage: err.message });
          }
        );

        void get().triggerCloudSync();
      });
    }
  },

  completeOnboarding: async ({ userName, spaceName, spaceType, themeId, mode }) => {
    const cleanUser = userName.trim() || 'Kamu';
    const cleanSpace = spaceName.trim() || (spaceType === 'couple' ? 'Kita Berdua' : 'Circle Kami');

    spaceRepository.setLocalUserName(cleanUser);

    if (mode === 'sample') {
      await seedInitialDataIfEmpty();
      const seeded = spaceRepository.getAllSpaces();
      if (seeded[0]) {
        spaceRepository.renameSpace(seeded[0].id, cleanSpace);
        spaceRepository.updateTheme(seeded[0].id, themeId);
        spaceRepository.setPreference('activeSpaceId', seeded[0].id);
      }
    } else {
      const created = spaceRepository.createSpace({
        name: cleanSpace,
        type: spaceType,
        themeId,
      });
      spaceRepository.setPreference('activeSpaceId', created.id);
    }

    spaceRepository.setPreference('onboardingCompleted', 'true');
    await get().bootstrap();
    get().showToast(
      mode === 'sample'
        ? `Selamat datang, ${cleanUser}! Data contoh siap dijelajahi`
        : `Selamat datang, ${cleanUser}! Ruang "${cleanSpace}" siap diisi`
    );
  },

  setActiveTab: (tab) => set({ activeTab: tab, tabMinimized: false }),
  setTabMinimized: (minimized) => set({ tabMinimized: minimized }),
  setCalendarCharacter: (character) => {
    spaceRepository.setPreference('calendarCharacter', character);
    set({ calendarCharacter: character });
    const toastMessage: Record<CalendarCharacterId, string> = {
      ghost: 'Karakter Hantu Lucu aktif di pojok kalender 👻',
      kuyang: 'Karakter Kuyang aktif di pojok kalender 🏮',
      santa: 'Karakter Kereta Santa aktif di pojok kalender 🎅',
      astronaut: 'Karakter Astronot Melayang aktif di pojok kalender 👨‍🚀',
      cat: 'Karakter Kucing Oranye aktif di pojok kalender 🐱',
      frog: 'Karakter Katak Komedi aktif di pojok kalender 🐸',
      snowman: 'Karakter Snowman Bersin aktif di pojok kalender ⛄',
      none: 'Karakter dekoratif kalender dimatikan',
    };
    get().showToast(toastMessage[character]);
  },

  shiftCalendarMonth: (delta) =>
    set((state) => {
      const next = shiftMonth(state.calYear, state.calMonth, delta);
      return { calYear: next.year, calMonth: next.month };
    }),
  setCalendarMonthYear: (year, month) => set({ calYear: year, calMonth: month }),

  setArchiveView: (mode) => set({ archiveView: mode }),
  setArchiveMonthFilter: (filter) =>
    set({ archiveMonthFilter: filter, selectedMapPhotoId: null, tabMinimized: false }),
  toggleArchiveSpecialOnly: () =>
    set((s) => ({
      archiveSpecialOnly: !s.archiveSpecialOnly,
      selectedMapPhotoId: null,
      tabMinimized: false,
    })),
  setArchiveSenderFilter: (sender) =>
    set({ archiveSenderFilter: sender, selectedMapPhotoId: null, tabMinimized: false }),
  setArchiveSearchQuery: (query) =>
    set({ archiveSearchQuery: query, selectedMapPhotoId: null, tabMinimized: false }),
  setArchiveFaceFilter: (filter) =>
    set({ archiveFaceFilter: filter, selectedMapPhotoId: null, tabMinimized: false }),
  setArchiveMoodFilter: (filter) =>
    set({ archiveMoodFilter: filter, selectedMapPhotoId: null, tabMinimized: false }),
  resetArchiveFilters: () =>
    set({
      archiveMonthFilter: 'all',
      archiveSpecialOnly: false,
      archiveSenderFilter: 'all',
      archiveSearchQuery: '',
      archiveFaceFilter: 'all',
      archiveMoodFilter: 'all',
      selectedMapPhotoId: null,
      tabMinimized: false,
    }),
  setSelectedMapPhotoId: (photoId) => set({ selectedMapPhotoId: photoId }),

  switchSpace: (spaceId) => {
    const state = get();
    if (!state.spaces.some((s) => s.id === spaceId)) return;
    spaceRepository.setPreference('activeSpaceId', spaceId);
    spaceRepository.setPreference('viewAllSpaces', 'false');
    set({
      activeSpaceId: spaceId,
      viewAllSpaces: false,
      archiveSenderFilter: 'all',
      selectedMapPhotoId: null,
      dismissedOnThisDay: false,
      tabMinimized: false,
      spaceSwitcherOpen: false,
      photoStackTarget: null,
    });
    syncWidgetForSpace({
      spaces: state.spaces,
      activeSpaceId: spaceId,
      photosBySpace: state.photosBySpace,
      datesBySpace: state.datesBySpace,
    });
  },

  setViewAllSpaces: (enabled) => {
    const state = get();
    const next = enabled && state.spaces.length > 1;
    spaceRepository.setPreference('viewAllSpaces', next ? 'true' : 'false');
    set({
      viewAllSpaces: next,
      spaceSwitcherOpen: false,
      archiveSenderFilter: 'all',
      selectedMapPhotoId: null,
      tabMinimized: false,
      photoStackTarget: null,
    });
  },

  createSpace: ({ name, type, themeId }) => {
    const { localUserName, authUser } = get();
    const created = spaceRepository.createSpace({
      name,
      type,
      themeId,
      ownerName: localUserName,
      ownerUid: authUser?.uid ?? null,
      isShared: false,
    });
    spaceRepository.setPreference('activeSpaceId', created.id);
    spaceRepository.setPreference('viewAllSpaces', 'false');
    set((state) => {
      const spaces = [...state.spaces, created];
      const photosBySpace = { ...state.photosBySpace, [created.id]: [] };
      const trashedBySpace = { ...state.trashedBySpace, [created.id]: [] };
      const datesBySpace = { ...state.datesBySpace, [created.id]: [] };
      const onThisDayBySpace = { ...state.onThisDayBySpace, [created.id]: null };
      syncWidgetForSpace({ spaces, activeSpaceId: created.id, photosBySpace, datesBySpace });
      return {
        spaces,
        activeSpaceId: created.id,
        viewAllSpaces: false,
        photosBySpace,
        trashedBySpace,
        datesBySpace,
        onThisDayBySpace,
        createSpaceOpen: false,
        spaceSwitcherOpen: false,
        archiveSenderFilter: 'all',
        selectedMapPhotoId: null,
      };
    });
    get().showToast(`Space "${created.name}" berhasil dibuat`);
  },

  renameActiveSpace: (name) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const { activeSpaceId, spaces: curSpaces, authUser } = get();
    const activeSpace = curSpaces.find((s) => s.id === activeSpaceId);
    spaceRepository.renameSpace(activeSpaceId, trimmed);
    set((state) => {
      const spaces = state.spaces.map((s) =>
        s.id === activeSpaceId ? { ...s, name: trimmed } : s
      );
      syncWidgetForSpace({ ...state, spaces });
      return { spaces };
    });
    if (activeSpace && shouldSyncSpaceToCloud(activeSpace) && authUser) {
      syncQueueRepository.enqueue({
        entityType: 'space',
        entityId: activeSpaceId,
        spaceId: activeSpaceId,
        operation: 'upsert',
      });
      set({ pendingSyncCount: syncQueueRepository.getPendingCount() });
      void get().triggerCloudSync();
    }
    get().showToast(`Nama Space diubah menjadi "${trimmed}"`);
  },

  deleteSpace: async (spaceId) => {
    const state = get();
    if (state.spaces.length <= 1) {
      get().showToast('Minimal harus tersisa 1 Space aktif');
      return;
    }
    const target = state.spaces.find((s) => s.id === spaceId);
    if (!target) return;

    const spaceDates = state.datesBySpace[spaceId] ?? [];
    for (const d of spaceDates) {
      if (d.notificationId) {
        await cancelScheduledReminder(d.notificationId);
      }
    }

    if (target.isShared && state.authUser) {
      const existingUnsub = spaceContentUnsubs.get(spaceId);
      if (existingUnsub) {
        existingUnsub();
        spaceContentUnsubs.delete(spaceId);
      }
      try {
        await leaveCloudSpace(spaceId, state.authUser.uid);
      } catch {
        // Tetap lanjut hapus lokal jika offline atau sudah dihapus di cloud
      }
    }

    spaceRepository.deleteSpace(spaceId);
    syncQueueRepository.removeBySpace(spaceId);
    await deleteSpacePhotoDir(spaceId);
    const storageBytes = await calculateLocalPhotosStorageBytes();

    set((prev) => {
      const spaces = prev.spaces.filter((s) => s.id !== spaceId);
      const nextActiveId =
        prev.activeSpaceId === spaceId ? (spaces[0]?.id ?? '') : prev.activeSpaceId;
      spaceRepository.setPreference('activeSpaceId', nextActiveId);

      const nextViewAll = spaces.length > 1 ? prev.viewAllSpaces : false;
      if (!nextViewAll) {
        spaceRepository.setPreference('viewAllSpaces', 'false');
      }

      const photosBySpace = { ...prev.photosBySpace };
      delete photosBySpace[spaceId];
      const trashedBySpace = { ...prev.trashedBySpace };
      delete trashedBySpace[spaceId];
      const datesBySpace = { ...prev.datesBySpace };
      delete datesBySpace[spaceId];
      const onThisDayBySpace = { ...prev.onThisDayBySpace };
      delete onThisDayBySpace[spaceId];

      syncWidgetForSpace({ spaces, activeSpaceId: nextActiveId, photosBySpace, datesBySpace });
      return {
        spaces,
        activeSpaceId: nextActiveId,
        viewAllSpaces: nextViewAll,
        photosBySpace,
        trashedBySpace,
        datesBySpace,
        onThisDayBySpace,
        storageBytes,
        selectedMapPhotoId: null,
        spaceSwitcherOpen: false,
        pendingSyncCount: syncQueueRepository.getPendingCount(),
      };
    });
    get().showToast(`Space "${target.name}" dihapus`);
  },

  setLocalUserName: (name) => {
    const state = get();
    const oldName = state.localUserName || 'Kamu';
    const trimmed = name.trim() || 'Kamu';
    const { authUser } = state;

    spaceRepository.setLocalUserName(trimmed);

    const { ownedUserIds, otherMemberIds, sharedSpaceIds } = collectUserOwnershipSets(
      state.spaces,
      authUser?.uid ?? null
    );

    const updatedSpaceIds = new Set<string>();
    for (const sp of state.spaces) {
      let changedMember = false;
      const nextMembers = sp.members.map((m, idx) => {
        const isCurrentUser =
          (authUser && m.id === authUser.uid) ||
          (!sp.isShared &&
            (m.id === 'local-user' || (idx === 0 && (m.name === oldName || m.name === 'Kamu'))));
        if (isCurrentUser && m.name !== trimmed) {
          changedMember = true;
          return { ...m, name: trimmed };
        }
        return m;
      });
      if (changedMember) {
        spaceRepository.updateMembers(sp.id, nextMembers);
        updatedSpaceIds.add(sp.id);
      }
    }

    const { updatedPhotos, updatedComments } = photoRepository.renameLocalUserAcrossAllSpaces({
      oldName,
      newName: trimmed,
      ownedUserIds,
      otherMemberIds,
      sharedSpaceIds,
    });
    const updatedAutoDates = dateRepository.renameAutoBirthdayTitle(oldName, trimmed);

    const refreshedSpaces = spaceRepository.getAllSpaces();
    const photosBySpace: Record<string, PapPhoto[]> = {};
    const trashedBySpace: Record<string, PapPhoto[]> = {};
    const datesBySpace: Record<string, ImportantDate[]> = {};
    for (const sp of refreshedSpaces) {
      photosBySpace[sp.id] = photoRepository.getPhotosBySpace(sp.id);
      trashedBySpace[sp.id] = photoRepository.getTrashedPhotos(sp.id);
      datesBySpace[sp.id] = dateRepository.getDatesBySpace(sp.id);
    }

    const nextAuthUser = authUser ? { ...authUser, displayName: trimmed } : null;
    if (nextAuthUser) {
      void updateAuthDisplayNameInCloud(nextAuthUser);
      for (const sp of refreshedSpaces) {
        if (!shouldSyncSpaceToCloud(sp)) continue;
        if (updatedSpaceIds.has(sp.id)) {
          syncQueueRepository.enqueue({
            entityType: 'space',
            entityId: sp.id,
            spaceId: sp.id,
            operation: 'upsert',
          });
        }
      }
      for (const p of updatedPhotos) {
        const sp = refreshedSpaces.find((s) => s.id === p.spaceId);
        if (sp && shouldSyncSpaceToCloud(sp)) {
          syncQueueRepository.enqueue({
            entityType: 'photo',
            entityId: p.id,
            spaceId: p.spaceId,
            operation: 'upsert',
          });
        }
      }
      for (const c of updatedComments) {
        const sp = refreshedSpaces.find((s) => s.id === c.spaceId);
        if (sp && shouldSyncSpaceToCloud(sp)) {
          syncQueueRepository.enqueue({
            entityType: 'comment',
            entityId: c.comment.id,
            spaceId: c.spaceId,
            operation: 'upsert',
            payload: c.comment,
          });
        }
      }
      for (const d of updatedAutoDates) {
        const sp = refreshedSpaces.find((s) => s.id === d.spaceId);
        if (sp && shouldSyncSpaceToCloud(sp)) {
          syncQueueRepository.enqueue({
            entityType: 'date',
            entityId: d.id,
            spaceId: d.spaceId,
            operation: 'upsert',
          });
        }
      }
    }

    syncWidgetForSpace({
      spaces: refreshedSpaces,
      activeSpaceId: state.activeSpaceId,
      photosBySpace,
      datesBySpace,
    });

    set({
      localUserName: trimmed,
      authUser: nextAuthUser,
      spaces: refreshedSpaces,
      photosBySpace,
      trashedBySpace,
      datesBySpace,
      archiveSenderFilter:
        state.archiveSenderFilter === oldName ? trimmed : state.archiveSenderFilter,
      pendingSyncCount: syncQueueRepository.getPendingCount(),
    });

    if (nextAuthUser) {
      void get().triggerCloudSync();
    }
    get().showToast(`Nama profil diperbarui ke semua ruang ("${trimmed}")`);
  },

  saveSpaceMembers: async (members) => {
    const state = get();
    const space = state.spaces.find((s) => s.id === state.activeSpaceId);
    if (!space) return;

    const cleaned = members
      .slice(0, space.memberCap)
      .map((m) => ({
        ...m,
        name: m.name.trim() || 'Anggota',
        birthdayLabel: m.birthdayIso ? formatDayMonthShort(m.birthdayIso) : m.birthdayLabel ?? null,
      }));

    spaceRepository.updateMembers(space.id, cleaned);

    const existingDates = state.datesBySpace[space.id] ?? [];
    const oldAutoBirthdayDates = existingDates.filter((d) => d.autoBirthday);
    for (const d of oldAutoBirthdayDates) {
      if (d.notificationId) {
        await cancelScheduledReminder(d.notificationId);
      }
    }
    dateRepository.deleteAutoBirthdayDates(space.id);

    const manualDates = existingDates.filter((d) => !d.autoBirthday);
    const createdAutoDates: ImportantDate[] = [];
    for (const member of cleaned) {
      if (!member.birthdayIso) continue;
      const nextIso = computeNextBirthdayIso(member.birthdayIso);
      if (!nextIso) continue;
      const title = `Ulang Tahun ${member.name}`;
      const notifId = await scheduleDateReminderH1({
        dateId: `${space.id}-bday-${member.id}`,
        title,
        dateIso: nextIso,
        spaceName: space.name,
        recurring: true,
      });
      createdAutoDates.push(
        dateRepository.createDate({
          spaceId: space.id,
          title,
          dateIso: nextIso,
          category: 'Ulang Tahun',
          reminderEnabled: true,
          notificationId: notifId,
          autoBirthday: true,
        })
      );
    }

    const nextDates = [...manualDates, ...createdAutoDates].sort((a, b) =>
      a.dateIso.localeCompare(b.dateIso)
    );

    const myMember = state.authUser
      ? cleaned.find((m) => m.id === state.authUser?.uid)
      : !space.isShared
        ? cleaned[0]
        : undefined;
    const renamedSelfName =
      myMember && myMember.name !== state.localUserName ? myMember.name : null;

    set((prev) => {
      const spaces = prev.spaces.map((s) =>
        s.id === space.id ? { ...s, members: cleaned } : s
      );
      const datesBySpace = { ...prev.datesBySpace, [space.id]: nextDates };
      syncWidgetForSpace({ ...prev, spaces, datesBySpace });
      return {
        spaces,
        datesBySpace,
        membersModalOpen: false,
      };
    });
    if (shouldSyncSpaceToCloud(space) && state.authUser) {
      syncQueueRepository.enqueue({
        entityType: 'space',
        entityId: space.id,
        spaceId: space.id,
        operation: 'upsert',
      });
      for (const oldDate of oldAutoBirthdayDates) {
        syncQueueRepository.enqueue({
          entityType: 'date',
          entityId: oldDate.id,
          spaceId: space.id,
          operation: 'delete',
        });
      }
      for (const d of createdAutoDates) {
        syncQueueRepository.enqueue({
          entityType: 'date',
          entityId: d.id,
          spaceId: space.id,
          operation: 'upsert',
        });
      }
      set({ pendingSyncCount: syncQueueRepository.getPendingCount() });
      if (!renamedSelfName) {
        void get().triggerCloudSync();
      }
    }
    if (renamedSelfName) {
      get().setLocalUserName(renamedSelfName);
    } else {
      get().showToast('Daftar anggota & ulang tahun otomatis diperbarui');
    }
  },

  resetDemoDataToFreshSpace: async () => {
    const state = get();
    for (const sp of state.spaces) {
      for (const d of state.datesBySpace[sp.id] ?? []) {
        if (d.notificationId) await cancelScheduledReminder(d.notificationId);
      }
    }
    spaceRepository.clearAllData();
    await deleteAllLocalPhotos();

    const freshSpace = spaceRepository.createSpace({
      name: 'Ruang Utamaku',
      type: 'couple',
      themeId: 'terracotta',
    });
    spaceRepository.setPreference('activeSpaceId', freshSpace.id);
    spaceRepository.setPreference('viewAllSpaces', 'false');
    const storageBytes = await calculateLocalPhotosStorageBytes();

    const photosBySpace: Record<string, PapPhoto[]> = { [freshSpace.id]: [] };
    const trashedBySpace: Record<string, PapPhoto[]> = { [freshSpace.id]: [] };
    const datesBySpace: Record<string, ImportantDate[]> = { [freshSpace.id]: [] };
    const onThisDayBySpace: Record<string, OnThisDayMemory | null> = { [freshSpace.id]: null };

    set({
      spaces: [freshSpace],
      activeSpaceId: freshSpace.id,
      viewAllSpaces: false,
      photosBySpace,
      trashedBySpace,
      datesBySpace,
      onThisDayBySpace,
      storageBytes,
      activeTab: 'calendar',
      archiveMonthFilter: 'all',
      archiveSenderFilter: 'all',
      archiveSpecialOnly: false,
      archiveSearchQuery: '',
      archiveFaceFilter: 'all',
      archiveMoodFilter: 'all',
      selectedMapPhotoId: null,
      photoStackTarget: null,
      dismissedOnThisDay: false,
      pendingSyncCount: 0,
    });
    syncWidgetForSpace({
      spaces: [freshSpace],
      activeSpaceId: freshSpace.id,
      photosBySpace,
      datesBySpace,
    });
    get().showToast('Data demo dibersihkan. Siap mulai ruang pribadimu!');
  },

  toggleDarkMode: () =>
    set((state) => {
      const next = !state.darkMode;
      spaceRepository.setPreference('darkMode', next ? 'true' : 'false');
      return { darkMode: next };
    }),

  toggleHapticsEnabled: () => {
    const next = !get().hapticsEnabled;
    spaceRepository.setPreference('hapticsEnabled', next ? 'true' : 'false');
    setHapticsEnabled(next);
    set({ hapticsEnabled: next });
    if (next) {
      triggerHaptic('light');
    }
    get().showToast(next ? 'Getar & haptic feedback aktif' : 'Getar & haptic feedback dimatikan');
  },

  setSpaceTheme: (themeId) => {
    const { activeSpaceId, spaces: curSpaces, authUser } = get();
    const targetSpace = curSpaces.find((s) => s.id === activeSpaceId);
    spaceRepository.updateTheme(activeSpaceId, themeId);
    set((state) => {
      const spaces = state.spaces.map((s) =>
        s.id === activeSpaceId ? { ...s, themeId } : s
      );
      syncWidgetForSpace({ ...state, spaces });
      return { spaces };
    });
    if (targetSpace && shouldSyncSpaceToCloud(targetSpace) && authUser) {
      syncQueueRepository.enqueue({
        entityType: 'space',
        entityId: activeSpaceId,
        spaceId: activeSpaceId,
        operation: 'upsert',
      });
      set({ pendingSyncCount: syncQueueRepository.getPendingCount() });
      void get().triggerCloudSync();
    }
    get().showToast('Warna tema Space diperbarui');
  },

  setSpaceFrame: (frameStyle) => {
    const { activeSpaceId, spaces: curSpaces, authUser } = get();
    const targetSpace = curSpaces.find((s) => s.id === activeSpaceId);
    spaceRepository.updateFrameStyle(activeSpaceId, frameStyle);
    set((state) => ({
      spaces: state.spaces.map((s) =>
        s.id === activeSpaceId ? { ...s, frameStyle } : s
      ),
    }));
    if (targetSpace && shouldSyncSpaceToCloud(targetSpace) && authUser) {
      syncQueueRepository.enqueue({
        entityType: 'space',
        entityId: activeSpaceId,
        spaceId: activeSpaceId,
        operation: 'upsert',
      });
      set({ pendingSyncCount: syncQueueRepository.getPendingCount() });
      void get().triggerCloudSync();
    }
    const label = frameStyle.charAt(0).toUpperCase() + frameStyle.slice(1);
    get().showToast(`Frame kalender: ${label}`);
  },

  toggleSpaceHd: () => {
    const { activeSpaceId, spaces, authUser } = get();
    const cur = spaces.find((s) => s.id === activeSpaceId);
    if (!cur) return;
    const nextHd = !cur.hdQuality;
    spaceRepository.updateHdQuality(activeSpaceId, nextHd);
    set((state) => ({
      spaces: state.spaces.map((s) =>
        s.id === activeSpaceId ? { ...s, hdQuality: nextHd } : s
      ),
    }));
    if (shouldSyncSpaceToCloud(cur) && authUser) {
      syncQueueRepository.enqueue({
        entityType: 'space',
        entityId: activeSpaceId,
        spaceId: activeSpaceId,
        operation: 'upsert',
      });
      set({ pendingSyncCount: syncQueueRepository.getPendingCount() });
      void get().triggerCloudSync();
    }
    get().showToast(nextHd ? 'Foto HD Original aktif' : 'Kualitas WebP hemat aktif');
  },

  openComposer: (prefillPrompt = '', dateKey = null) =>
    set({ composerOpen: true, composerPrefillPrompt: prefillPrompt, composerDateKey: dateKey }),
  closeComposer: () =>
    set({ composerOpen: false, composerPrefillPrompt: '', composerDateKey: null }),
  openPhotoStack: (dateKey, initialIndex = 0) =>
    set({ photoStackTarget: { dateKey, initialIndex } }),
  closePhotoStack: () => set({ photoStackTarget: null }),
  setSpaceSwitcherOpen: (open) => set({ spaceSwitcherOpen: open }),
  setCreateSpaceOpen: (open) => set({ createSpaceOpen: open }),
  setAddDateOpen: (open, editing = null) =>
    set({ addDateOpen: open, editingDate: open ? editing : null }),
  setRecapOpen: (open) => set({ recapOpen: open }),
  setOnThisDayOpen: (open) => set({ onThisDayOpen: open }),
  setWidgetPreviewOpen: (open) => set({ widgetPreviewOpen: open }),
  setStoryOpen: (open) => set({ storyOpen: open }),
  setInsightsOpen: (open) => set({ insightsOpen: open }),
  setYearHeatmapOpen: (open) => set({ yearHeatmapOpen: open }),
  setMembersModalOpen: (open) => set({ membersModalOpen: open }),
  setTrashModalOpen: (open) => set({ trashModalOpen: open }),
  setJoinSpaceModalOpen: (open, prefillCode = '') =>
    set({ joinSpaceModalOpen: open, pendingInviteCode: open ? prefillCode : '' }),
  setShareSpaceModalOpen: (open) => set({ shareSpaceModalOpen: open }),
  setCloudMigrationModalOpen: (open) => set({ cloudMigrationModalOpen: open }),
  dismissOnThisDay: () => set({ dismissedOnThisDay: true }),
  jumpToTodayMonth: () => {
    const now = new Date();
    set({ calYear: now.getFullYear(), calMonth: now.getMonth() + 1 });
  },

  submitPap: async ({
    spaceId,
    sourceUri,
    sampleKey = 'coffee',
    caption,
    location,
    special,
    sticker,
    targetDateKey,
    focalX = 0.5,
    focalY = 0.5,
    faceCount = 0,
    smileScore = 0,
    moodTag = null,
  }) => {
    const state = get();
    const targetSpace = state.spaces.find((s) => s.id === spaceId);
    if (!targetSpace) return;

    const photoId = generateUuid();
    const now = new Date();
    const nowIso = now.toISOString();
    const todayKey = getTodayDateKey(now);
    const effectiveDateKey = targetDateKey && /^\d{4}-\d{2}-\d{2}$/.test(targetDateKey)
      ? targetDateKey
      : todayKey;
    const effectiveParsed = parseIsoDate(effectiveDateKey) ?? now;

    const savedFile = sourceUri
      ? await saveProcessedPhoto({
          sourceUri,
          spaceId: targetSpace.id,
          photoId,
          hdQuality: targetSpace.hdQuality,
          stripExif: location === null,
        })
      : await copyBundledSampleToLocal(
          (SAMPLE_PHOTO_ASSETS.find((a) => a.key === sampleKey) ?? SAMPLE_PHOTO_ASSETS[0]!)
            .asset,
          targetSpace.id,
          photoId,
          targetSpace.hdQuality
        );

    const isSharedTarget = shouldSyncSpaceToCloud(targetSpace);
    const actorUid = state.authUser?.uid ?? targetSpace.members[0]?.id ?? 'local-user';
    const actorName =
      state.localUserName && state.localUserName !== 'Kamu'
        ? state.localUserName
        : state.authUser?.displayName || state.localUserName || 'Kamu';

    const newPhoto: PapPhoto = {
      id: photoId,
      spaceId: targetSpace.id,
      dateKey: effectiveDateKey,
      senderId: actorUid,
      senderName: actorName,
      capturedAt: nowIso,
      timeLabel: formatTimeHHMM(now),
      localPath: savedFile.relativePath,
      remoteUrl: null,
      r2Key: null,
      mediaVersion: 1,
      localMediaVersion: 1,
      caption: caption.trim() || 'PAP harian',
      location,
      special,
      sticker: special ? sticker : null,
      qualityMode: savedFile.qualityMode,
      sizeBytes: savedFile.sizeBytes,
      sizeLabel: savedFile.sizeLabel,
      reactions: { '❤️': 1, '😂': 0, '🔥': 0, '🥹': 0 },
      myReacts: ['❤️'],
      reactionsByUser: { [actorUid]: ['❤️'] },
      comments: [],
      focalX,
      focalY,
      faceCount,
      smileScore,
      moodTag,
      syncStatus: isSharedTarget ? 'pending_sync' : 'local_only',
      createdAt: nowIso,
      updatedAt: nowIso,
      deletedAt: null,
    };

    const existingDateKeys = (state.photosBySpace[targetSpace.id] ?? []).map((p) => p.dateKey);
    const nextStreak = computeNextStreakAfterAdd(
      targetSpace.streakDays,
      existingDateKeys,
      effectiveDateKey,
      todayKey
    );

    photoRepository.insertPhoto(newPhoto);
    spaceRepository.updateStreak(targetSpace.id, nextStreak);
    spaceRepository.setPreference('activeSpaceId', targetSpace.id);
    if (isSharedTarget && state.authUser) {
      syncQueueRepository.enqueue({
        entityType: 'photo',
        entityId: newPhoto.id,
        spaceId: targetSpace.id,
        operation: 'upsert',
      });
    }

    const updatedStorageBytes = await calculateLocalPhotosStorageBytes();

    set((prev) => {
      const prevPhotos = prev.photosBySpace[targetSpace.id] ?? [];
      const photosBySpace = {
        ...prev.photosBySpace,
        [targetSpace.id]: [newPhoto, ...prevPhotos],
      };
      const spaces = prev.spaces.map((s) =>
        s.id === targetSpace.id ? { ...s, streakDays: nextStreak } : s
      );
      syncWidgetForSpace({
        spaces,
        activeSpaceId: targetSpace.id,
        photosBySpace,
        datesBySpace: prev.datesBySpace,
      });
      return {
        spaces,
        activeSpaceId: targetSpace.id,
        photosBySpace,
        storageBytes: updatedStorageBytes,
        activeTab: 'calendar',
        calYear: effectiveParsed.getFullYear(),
        calMonth: effectiveParsed.getMonth() + 1,
        tabMinimized: false,
        composerOpen: false,
        composerPrefillPrompt: '',
        composerDateKey: null,
        lastAddedDateKey: effectiveDateKey,
      };
    });

    triggerHaptic('success');
    get().triggerConfetti();
    get().showToast(
      nextStreak > targetSpace.streakDays
        ? `PAP tersimpan! Streak ${targetSpace.name} naik ke ${nextStreak} hari`
        : `PAP tersimpan ke ${targetSpace.name}`
    );

    setTimeout(() => {
      set({ lastAddedDateKey: null });
    }, 1000);

    if (isSharedTarget && state.authUser) {
      set({ pendingSyncCount: syncQueueRepository.getPendingCount() });
      void get().triggerCloudSync();
      void getCurrentFirebaseIdToken().then((idToken) =>
        sendSpacePushNotification({
          spaceId: targetSpace.id,
          title: `${newPhoto.senderName} kirim PAP baru di ${targetSpace.name}`,
          body: newPhoto.caption || 'Ketuk untuk melihat momen terbaru',
          data: {
            action: 'open-photo',
            spaceId: targetSpace.id,
            dateKey: newPhoto.dateKey,
          },
          idToken,
        })
      );
    }
  },

  submitBatchPaps: async (items) => {
    if (items.length === 0) return 0;
    const state = get();
    const targetSpace = state.spaces.find((s) => s.id === items[0]!.spaceId);
    if (!targetSpace) return 0;

    const now = new Date();
    const nowIso = now.toISOString();
    const todayKey = getTodayDateKey(now);
    const createdPhotos: PapPhoto[] = [];
    let runningStreak = targetSpace.streakDays;
    const runningDateKeys = (state.photosBySpace[targetSpace.id] ?? []).map((p) => p.dateKey);

    for (const item of items) {
      const photoId = generateUuid();
      const savedFile = await saveProcessedPhoto({
        sourceUri: item.sourceUri,
        spaceId: targetSpace.id,
        photoId,
        hdQuality: targetSpace.hdQuality,
        stripExif: item.location === null,
      });

      const isSharedBatch = shouldSyncSpaceToCloud(targetSpace);
      const actorUid = state.authUser?.uid ?? targetSpace.members[0]?.id ?? 'local-user';
      const actorName =
        state.localUserName && state.localUserName !== 'Kamu'
          ? state.localUserName
          : state.authUser?.displayName || state.localUserName || 'Kamu';
      const effectiveDate = /^\d{4}-\d{2}-\d{2}$/.test(item.dateKey) ? item.dateKey : todayKey;
      const newPhoto: PapPhoto = {
        id: photoId,
        spaceId: targetSpace.id,
        dateKey: effectiveDate,
        senderId: actorUid,
        senderName: actorName,
        capturedAt: nowIso,
        timeLabel: formatTimeHHMM(now),
        localPath: savedFile.relativePath,
        remoteUrl: null,
        r2Key: null,
        mediaVersion: 1,
        localMediaVersion: 1,
        caption: item.caption?.trim() || 'Impor kenangan',
        location: item.location,
        special: false,
        sticker: null,
        qualityMode: savedFile.qualityMode,
        sizeBytes: savedFile.sizeBytes,
        sizeLabel: savedFile.sizeLabel,
        reactions: { '❤️': 0, '😂': 0, '🔥': 0, '🥹': 0 },
        myReacts: [],
        reactionsByUser: {},
        comments: [],
        focalX: item.focalX,
        focalY: item.focalY,
        faceCount: item.faceCount,
        smileScore: item.smileScore,
        moodTag: null,
        syncStatus: isSharedBatch ? 'pending_sync' : 'local_only',
        createdAt: nowIso,
        updatedAt: nowIso,
        deletedAt: null,
      };

      photoRepository.insertPhoto(newPhoto);
      if (isSharedBatch && state.authUser) {
        syncQueueRepository.enqueue({
          entityType: 'photo',
          entityId: newPhoto.id,
          spaceId: targetSpace.id,
          operation: 'upsert',
        });
      }
      createdPhotos.push(newPhoto);
      runningStreak = computeNextStreakAfterAdd(
        runningStreak,
        runningDateKeys,
        effectiveDate,
        todayKey
      );
      runningDateKeys.push(effectiveDate);
    }

    spaceRepository.updateStreak(targetSpace.id, runningStreak);
    const updatedStorageBytes = await calculateLocalPhotosStorageBytes();
    const latestImported = createdPhotos[0]!;
    const latestParsed = parseIsoDate(latestImported.dateKey) ?? now;

    set((prev) => {
      const prevPhotos = prev.photosBySpace[targetSpace.id] ?? [];
      const photosBySpace = {
        ...prev.photosBySpace,
        [targetSpace.id]: [...createdPhotos, ...prevPhotos],
      };
      const spaces = prev.spaces.map((s) =>
        s.id === targetSpace.id ? { ...s, streakDays: runningStreak } : s
      );
      syncWidgetForSpace({
        spaces,
        activeSpaceId: targetSpace.id,
        photosBySpace,
        datesBySpace: prev.datesBySpace,
      });
      return {
        spaces,
        activeSpaceId: targetSpace.id,
        photosBySpace,
        storageBytes: updatedStorageBytes,
        activeTab: 'calendar',
        calYear: latestParsed.getFullYear(),
        calMonth: latestParsed.getMonth() + 1,
        composerOpen: false,
        composerPrefillPrompt: '',
        composerDateKey: null,
      };
    });

    triggerHaptic('success');
    get().triggerConfetti();
    get().showToast(`${createdPhotos.length} foto berhasil diimpor ke ${targetSpace.name}`);
    if (shouldSyncSpaceToCloud(targetSpace) && state.authUser) {
      set({ pendingSyncCount: syncQueueRepository.getPendingCount() });
      void get().triggerCloudSync();
      const senderName = createdPhotos[0]!.senderName;
      void getCurrentFirebaseIdToken().then((idToken) =>
        sendSpacePushNotification({
          spaceId: targetSpace.id,
          title: `${senderName} mengimpor ${createdPhotos.length} PAP di ${targetSpace.name}`,
          body: 'Ketuk untuk melihat kenangan terbaru di kalender',
          data: {
            action: 'open-photo',
            spaceId: targetSpace.id,
            dateKey: latestImported.dateKey,
          },
          idToken,
        })
      );
    }
    return createdPhotos.length;
  },

  updatePapDetails: ({ photoId, caption, location, sticker, focalX, focalY, moodTag }) => {
    const { activeSpaceId, photosBySpace, spaces, authUser } = get();
    const targetSpaceId = findPhotoSpaceId(photosBySpace, activeSpaceId, photoId);
    const targetSpace = spaces.find((s) => s.id === targetSpaceId);
    const cleanedCaption = caption.trim() || 'PAP harian';
    photoRepository.updatePhotoDetails(photoId, {
      caption: cleanedCaption,
      location,
      sticker,
      focalX,
      focalY,
      moodTag,
    });
    set((state) => {
      const photosBySpaceNext = {
        ...state.photosBySpace,
        [targetSpaceId]: (state.photosBySpace[targetSpaceId] ?? []).map((p) =>
          p.id === photoId
            ? {
                ...p,
                caption: cleanedCaption,
                location,
                sticker,
                focalX: focalX ?? p.focalX,
                focalY: focalY ?? p.focalY,
                moodTag: moodTag !== undefined ? moodTag : p.moodTag,
              }
            : p
        ),
      };
      syncWidgetForSpace({ ...state, photosBySpace: photosBySpaceNext });
      return { photosBySpace: photosBySpaceNext };
    });
    if (targetSpace && shouldSyncSpaceToCloud(targetSpace) && authUser) {
      syncQueueRepository.enqueue({
        entityType: 'photo',
        entityId: photoId,
        spaceId: targetSpaceId,
        operation: 'upsert',
      });
      set({ pendingSyncCount: syncQueueRepository.getPendingCount() });
      void get().triggerCloudSync();
    }
    get().showToast('Detail PAP diperbarui');
  },

  deletePap: async (photo) => {
    const deletedAt = photoRepository.softDeletePhoto(photo.id);
    const todayKey = getTodayDateKey();

    set((state) => {
      const nextList = (state.photosBySpace[photo.spaceId] ?? []).filter(
        (p) => p.id !== photo.id
      );
      const photosBySpace = { ...state.photosBySpace, [photo.spaceId]: nextList };
      const trashedList = [{ ...photo, deletedAt }, ...(state.trashedBySpace[photo.spaceId] ?? [])];
      const trashedBySpace = { ...state.trashedBySpace, [photo.spaceId]: trashedList };

      const space = state.spaces.find((s) => s.id === photo.spaceId);
      let spaces = state.spaces;

      if (space) {
        const nextStreak = computeNextStreakAfterDelete(
          space.streakDays,
          nextList.map((p) => p.dateKey),
          photo.dateKey,
          todayKey
        );
        if (nextStreak !== space.streakDays) {
          spaceRepository.updateStreak(space.id, nextStreak);
          spaces = state.spaces.map((s) =>
            s.id === space.id ? { ...s, streakDays: nextStreak } : s
          );
        }
      }

      syncWidgetForSpace({ ...state, spaces, photosBySpace });
      return {
        spaces,
        photosBySpace,
        trashedBySpace,
        photoStackTarget: null,
      };
    });
    const targetSpace = get().spaces.find((s) => s.id === photo.spaceId);
    if (targetSpace && shouldSyncSpaceToCloud(targetSpace) && get().authUser) {
      syncQueueRepository.enqueue({
        entityType: 'photo',
        entityId: photo.id,
        spaceId: photo.spaceId,
        operation: 'upsert',
      });
      set({ pendingSyncCount: syncQueueRepository.getPendingCount() });
      void get().triggerCloudSync();
    }
    get().showToast('PAP dipindahkan ke Baru Dihapus (30 hari)');
  },

  restoreTrashedPap: async (photoId) => {
    const { activeSpaceId, trashedBySpace, authUser } = get();
    const targetSpaceId = findPhotoSpaceId(trashedBySpace, activeSpaceId, photoId);
    const target = (trashedBySpace[targetSpaceId] ?? []).find((p) => p.id === photoId);
    if (!target) return;

    photoRepository.restorePhoto(photoId);
    const todayKey = getTodayDateKey();

    set((state) => {
      const nextTrashed = (state.trashedBySpace[targetSpaceId] ?? []).filter(
        (p) => p.id !== photoId
      );
      const restored: PapPhoto = { ...target, deletedAt: null };
      const nextPhotos = [restored, ...(state.photosBySpace[targetSpaceId] ?? [])];
      const space = state.spaces.find((s) => s.id === targetSpaceId);
      let spaces = state.spaces;
      if (space) {
        const nextStreak = computeNextStreakAfterAdd(
          space.streakDays,
          (state.photosBySpace[targetSpaceId] ?? []).map((p) => p.dateKey),
          restored.dateKey,
          todayKey
        );
        if (nextStreak !== space.streakDays) {
          spaceRepository.updateStreak(space.id, nextStreak);
          spaces = state.spaces.map((s) =>
            s.id === space.id ? { ...s, streakDays: nextStreak } : s
          );
        }
      }
      const photosBySpace = { ...state.photosBySpace, [targetSpaceId]: nextPhotos };
      const trashedBySpaceNext = { ...state.trashedBySpace, [targetSpaceId]: nextTrashed };
      syncWidgetForSpace({ ...state, spaces, photosBySpace });
      return {
        spaces,
        photosBySpace,
        trashedBySpace: trashedBySpaceNext,
      };
    });
    const space = get().spaces.find((s) => s.id === targetSpaceId);
    if (space && shouldSyncSpaceToCloud(space) && authUser) {
      syncQueueRepository.enqueue({
        entityType: 'photo',
        entityId: photoId,
        spaceId: targetSpaceId,
        operation: 'upsert',
      });
      set({ pendingSyncCount: syncQueueRepository.getPendingCount() });
      void get().triggerCloudSync();
    }
    get().showToast('PAP berhasil dipulihkan ke kalender');
  },

  permanentlyDeleteTrashedPap: async (photo) => {
    const space = get().spaces.find((s) => s.id === photo.spaceId);
    const isShared = space ? shouldSyncSpaceToCloud(space) : false;
    await photoRepository.permanentlyDeletePhoto(photo);
    const storageBytes = await calculateLocalPhotosStorageBytes();
    set((state) => ({
      storageBytes,
      trashedBySpace: {
        ...state.trashedBySpace,
        [photo.spaceId]: (state.trashedBySpace[photo.spaceId] ?? []).filter(
          (p) => p.id !== photo.id
        ),
      },
    }));
    if (isShared && get().authUser) {
      syncQueueRepository.enqueue({
        entityType: 'photo',
        entityId: photo.id,
        spaceId: photo.spaceId,
        operation: 'purge_media',
        payload: { r2Key: photo.r2Key ?? null },
      });
      set({ pendingSyncCount: syncQueueRepository.getPendingCount() });
      void get().triggerCloudSync();
    }
    get().showToast('Foto dihapus permanen dari perangkat');
  },

  emptyTrashForActiveSpace: async () => {
    const { activeSpaceId, trashedBySpace, spaces, authUser } = get();
    const items = trashedBySpace[activeSpaceId] ?? [];
    const space = spaces.find((s) => s.id === activeSpaceId);
    const isShared = space ? shouldSyncSpaceToCloud(space) : false;
    for (const p of items) {
      await photoRepository.permanentlyDeletePhoto(p);
      if (isShared && authUser) {
        syncQueueRepository.enqueue({
          entityType: 'photo',
          entityId: p.id,
          spaceId: p.spaceId,
          operation: 'purge_media',
          payload: { r2Key: p.r2Key ?? null },
        });
      }
    }
    const storageBytes = await calculateLocalPhotosStorageBytes();
    set((state) => ({
      storageBytes,
      trashedBySpace: {
        ...state.trashedBySpace,
        [activeSpaceId]: [],
      },
      pendingSyncCount: syncQueueRepository.getPendingCount(),
    }));
    if (isShared && authUser) {
      void get().triggerCloudSync();
    }
    get().showToast('Folder Baru Dihapus dikosongkan');
  },

  toggleSpecial: (photoId) => {
    const { activeSpaceId, photosBySpace, spaces, authUser } = get();
    const targetSpaceId = findPhotoSpaceId(photosBySpace, activeSpaceId, photoId);
    const list = photosBySpace[targetSpaceId] ?? [];
    const target = list.find((p) => p.id === photoId);
    if (!target) return;

    const nextSpecial = !target.special;
    const nextSticker = nextSpecial ? target.sticker || '✨' : null;
    photoRepository.updateSpecial(photoId, nextSpecial, nextSticker);

    set((state) => ({
      photosBySpace: {
        ...state.photosBySpace,
        [targetSpaceId]: (state.photosBySpace[targetSpaceId] ?? []).map((p) =>
          p.id === photoId ? { ...p, special: nextSpecial, sticker: nextSticker } : p
        ),
      },
    }));

    const space = spaces.find((s) => s.id === targetSpaceId);
    if (space && shouldSyncSpaceToCloud(space) && authUser) {
      syncQueueRepository.enqueue({
        entityType: 'photo',
        entityId: photoId,
        spaceId: targetSpaceId,
        operation: 'upsert',
      });
      set({ pendingSyncCount: syncQueueRepository.getPendingCount() });
      void get().triggerCloudSync();
    }

    if (nextSpecial) {
      get().triggerConfetti();
      get().showToast('Ditandai sebagai Tanggal Memorable');
    } else {
      get().showToast('Penanda spesial dilepas');
    }
  },

  toggleReaction: (photoId, emoji) => {
    const { activeSpaceId, photosBySpace, spaces, authUser } = get();
    const targetSpaceId = findPhotoSpaceId(photosBySpace, activeSpaceId, photoId);
    const list = photosBySpace[targetSpaceId] ?? [];
    const target = list.find((p) => p.id === photoId);
    if (!target) return;

    const actorId = authUser?.uid ?? 'local-user';
    const baseMap: Record<string, ReactionEmoji[]> = {
      ...(target.reactionsByUser ?? { [actorId]: target.myReacts }),
    };
    const currentMine = baseMap[actorId] ?? target.myReacts;
    const already = currentMine.includes(emoji);
    const nextMine = already
      ? currentMine.filter((r) => r !== emoji)
      : [...currentMine, emoji];
    baseMap[actorId] = nextMine;

    const aggregated = target.reactionsByUser
      ? aggregateReactionsFromMap(baseMap, actorId)
      : {
          reactions: {
            ...target.reactions,
            [emoji]: Math.max(0, (target.reactions[emoji] ?? 0) + (already ? -1 : 1)),
          },
          myReacts: nextMine,
        };

    photoRepository.updateReactions(
      photoId,
      aggregated.reactions,
      aggregated.myReacts,
      baseMap
    );
    set((state) => ({
      photosBySpace: {
        ...state.photosBySpace,
        [targetSpaceId]: (state.photosBySpace[targetSpaceId] ?? []).map((p) =>
          p.id === photoId
            ? {
                ...p,
                reactions: aggregated.reactions,
                myReacts: aggregated.myReacts,
                reactionsByUser: baseMap,
              }
            : p
        ),
      },
    }));

    const space = spaces.find((s) => s.id === targetSpaceId);
    if (space && shouldSyncSpaceToCloud(space) && authUser) {
      syncQueueRepository.enqueue({
        entityType: 'photo',
        entityId: photoId,
        spaceId: targetSpaceId,
        operation: 'upsert',
      });
      set({ pendingSyncCount: syncQueueRepository.getPendingCount() });
      void get().triggerCloudSync();
      if (!already && target.senderId !== authUser.uid) {
        const actorName = authUser.displayName || get().localUserName || 'Pasanganmu';
        void getCurrentFirebaseIdToken().then((idToken) =>
          sendSpacePushNotification({
            spaceId: targetSpaceId,
            title: `${actorName} bereaksi ${emoji} di ${space.name}`,
            body: target.caption || 'Ketuk untuk melihat momen ini',
            data: {
              action: 'open-photo',
              spaceId: targetSpaceId,
              dateKey: target.dateKey,
            },
            idToken,
          })
        );
      }
    }
  },

  addComment: (photoId, text) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const { activeSpaceId, photosBySpace, spaces, authUser, localUserName } = get();
    const targetSpaceId = findPhotoSpaceId(photosBySpace, activeSpaceId, photoId);
    const comment = photoRepository.addComment({
      photoId,
      authorId: authUser?.uid ?? 'local-user',
      authorName:
        localUserName && localUserName !== 'Kamu'
          ? localUserName
          : authUser?.displayName || localUserName || 'Kamu',
      text: trimmed,
    });
    set((state) => ({
      photosBySpace: {
        ...state.photosBySpace,
        [targetSpaceId]: (state.photosBySpace[targetSpaceId] ?? []).map((p) =>
          p.id === photoId ? { ...p, comments: [...p.comments, comment] } : p
        ),
      },
    }));

    const space = spaces.find((s) => s.id === targetSpaceId);
    if (space && shouldSyncSpaceToCloud(space) && authUser) {
      syncQueueRepository.enqueue({
        entityType: 'comment',
        entityId: comment.id,
        spaceId: targetSpaceId,
        operation: 'upsert',
        payload: comment,
      });
      set({ pendingSyncCount: syncQueueRepository.getPendingCount() });
      void get().triggerCloudSync();
      const targetPhoto = (photosBySpace[targetSpaceId] ?? []).find((p) => p.id === photoId);
      if (targetPhoto) {
        void getCurrentFirebaseIdToken().then((idToken) =>
          sendSpacePushNotification({
            spaceId: targetSpaceId,
            title: `${comment.authorName} berkomentar di ${space.name}`,
            body: `“${comment.text}”`,
            data: {
              action: 'open-photo',
              spaceId: targetSpaceId,
              dateKey: targetPhoto.dateKey,
            },
            idToken,
          })
        );
      }
    }
  },

  deleteComment: (photoId, commentId) => {
    const { activeSpaceId, photosBySpace, spaces, authUser } = get();
    const targetSpaceId = findPhotoSpaceId(photosBySpace, activeSpaceId, photoId);
    photoRepository.deleteComment(commentId);
    set((state) => ({
      photosBySpace: {
        ...state.photosBySpace,
        [targetSpaceId]: (state.photosBySpace[targetSpaceId] ?? []).map((p) =>
          p.id === photoId
            ? { ...p, comments: p.comments.filter((c) => c.id !== commentId) }
            : p
        ),
      },
    }));
    const space = spaces.find((s) => s.id === targetSpaceId);
    if (space && shouldSyncSpaceToCloud(space) && authUser) {
      syncQueueRepository.enqueue({
        entityType: 'comment',
        entityId: commentId,
        spaceId: targetSpaceId,
        operation: 'delete',
      });
      set({ pendingSyncCount: syncQueueRepository.getPendingCount() });
      void get().triggerCloudSync();
    }
    get().showToast('Komentar dihapus');
  },

  addImportantDate: async ({ title, dateIso, category }) => {
    const { activeSpaceId, spaces, authUser } = get();
    const space = spaces.find((s) => s.id === activeSpaceId);
    if (!space) return;

    const tempId = generateUuid();
    const notificationId = await scheduleDateReminderH1({
      dateId: tempId,
      title: title.trim(),
      dateIso,
      spaceName: space.name,
      recurring: isAnnualRecurringCategory(category),
    });

    const created = dateRepository.createDate({
      spaceId: activeSpaceId,
      title,
      dateIso,
      category,
      reminderEnabled: true,
      notificationId,
      autoBirthday: false,
    });

    set((state) => {
      const nextDates = [created, ...(state.datesBySpace[activeSpaceId] ?? [])];
      const datesBySpace = { ...state.datesBySpace, [activeSpaceId]: nextDates };
      syncWidgetForSpace({ ...state, datesBySpace });
      return {
        datesBySpace,
        addDateOpen: false,
      };
    });
    if (shouldSyncSpaceToCloud(space) && authUser) {
      syncQueueRepository.enqueue({
        entityType: 'date',
        entityId: created.id,
        spaceId: activeSpaceId,
        operation: 'upsert',
      });
      set({ pendingSyncCount: syncQueueRepository.getPendingCount() });
      void get().triggerCloudSync();
      const actorName = authUser.displayName || get().localUserName || 'Anggota ruang';
      void getCurrentFirebaseIdToken().then((idToken) =>
        sendSpacePushNotification({
          spaceId: activeSpaceId,
          title: `${actorName} menambah tanggal penting di ${space.name}`,
          body: `${title.trim()} (${dateIso})`,
          data: {
            action: 'open-dates',
            spaceId: activeSpaceId,
          },
          idToken,
        })
      );
    }
    get().showToast(
      notificationId
        ? 'Tanggal penting & pengingat H-1 ditambahkan'
        : 'Tanggal penting ditambahkan'
    );
  },

  toggleDateReminder: async (dateId) => {
    const { activeSpaceId, datesBySpace, spaces } = get();
    const targetSpaceId = findDateSpaceId(datesBySpace, activeSpaceId, dateId);
    const space = spaces.find((s) => s.id === targetSpaceId);
    const list = datesBySpace[targetSpaceId] ?? [];
    const target = list.find((d) => d.id === dateId);
    if (!space || !target) return;

    const nextEnabled = !target.reminderEnabled;
    let nextNotificationId: string | null = null;

    if (nextEnabled) {
      nextNotificationId = await scheduleDateReminderH1({
        dateId: target.id,
        title: target.title,
        dateIso: target.dateIso,
        spaceName: space.name,
        recurring: target.autoBirthday || isAnnualRecurringCategory(target.category),
      });
    } else {
      await cancelScheduledReminder(target.notificationId);
    }

    dateRepository.updateReminder(dateId, nextEnabled, nextNotificationId);
    set((state) => ({
      datesBySpace: {
        ...state.datesBySpace,
        [targetSpaceId]: (state.datesBySpace[targetSpaceId] ?? []).map((d) =>
          d.id === dateId
            ? { ...d, reminderEnabled: nextEnabled, notificationId: nextNotificationId }
            : d
        ),
      },
    }));
    get().showToast(nextEnabled ? `Pengingat ${target.title} aktif` : 'Pengingat dimatikan');
  },

  deleteImportantDate: async (dateId) => {
    const { activeSpaceId, datesBySpace, spaces, authUser } = get();
    const targetSpaceId = findDateSpaceId(datesBySpace, activeSpaceId, dateId);
    const target = (datesBySpace[targetSpaceId] ?? []).find((d) => d.id === dateId);
    if (target?.notificationId) {
      await cancelScheduledReminder(target.notificationId);
    }
    dateRepository.deleteDate(dateId);
    set((state) => ({
      datesBySpace: {
        ...state.datesBySpace,
        [targetSpaceId]: (state.datesBySpace[targetSpaceId] ?? []).filter(
          (d) => d.id !== dateId
        ),
      },
    }));
    const space = spaces.find((s) => s.id === targetSpaceId);
    if (space && shouldSyncSpaceToCloud(space) && authUser) {
      syncQueueRepository.enqueue({
        entityType: 'date',
        entityId: dateId,
        spaceId: targetSpaceId,
        operation: 'delete',
      });
      set({ pendingSyncCount: syncQueueRepository.getPendingCount() });
      void get().triggerCloudSync();
    }
    get().showToast('Tanggal penting dihapus');
  },

  updateImportantDate: async ({ dateId, title, dateIso, category }) => {
    const { activeSpaceId, datesBySpace, spaces, authUser } = get();
    const targetSpaceId = findDateSpaceId(datesBySpace, activeSpaceId, dateId);
    const space = spaces.find((s) => s.id === targetSpaceId);
    const target = (datesBySpace[targetSpaceId] ?? []).find((d) => d.id === dateId);
    if (!space || !target) return;

    await cancelScheduledReminder(target.notificationId);
    let nextNotificationId: string | null = null;
    if (target.reminderEnabled) {
      nextNotificationId = await scheduleDateReminderH1({
        dateId: target.id,
        title: title.trim(),
        dateIso,
        spaceName: space.name,
        recurring: target.autoBirthday || isAnnualRecurringCategory(category),
      });
    }

    dateRepository.updateDate(dateId, {
      title,
      dateIso,
      category,
      notificationId: nextNotificationId,
    });

    set((state) => {
      const nextDates = (state.datesBySpace[targetSpaceId] ?? []).map((d) =>
        d.id === dateId
          ? {
              ...d,
              title: title.trim(),
              dateIso,
              category,
              notificationId: nextNotificationId,
            }
          : d
      );
      const datesBySpaceNext = { ...state.datesBySpace, [targetSpaceId]: nextDates };
      syncWidgetForSpace({ ...state, datesBySpace: datesBySpaceNext });
      return {
        datesBySpace: datesBySpaceNext,
        addDateOpen: false,
        editingDate: null,
      };
    });
    if (shouldSyncSpaceToCloud(space) && authUser) {
      syncQueueRepository.enqueue({
        entityType: 'date',
        entityId: dateId,
        spaceId: targetSpaceId,
        operation: 'upsert',
      });
      set({ pendingSyncCount: syncQueueRepository.getPendingCount() });
      void get().triggerCloudSync();
    }
    get().showToast('Tanggal penting diperbarui');
  },

  toggleStreakReminder: async () => {
    const current = get().streakReminderEnabled;
    const savedNotifId = spaceRepository.getPreference('streakReminderNotificationId');

    if (current) {
      await cancelScheduledReminder(savedNotifId);
      spaceRepository.setPreference('streakReminderEnabled', 'false');
      spaceRepository.setPreference('streakReminderNotificationId', '');
      set({ streakReminderEnabled: false });
      get().showToast('Pengingat streak harian dimatikan');
    } else {
      const notifId = await scheduleDailyStreakReminder(20, 0);
      if (!notifId) {
        get().showToast('Izin notifikasi diperlukan untuk pengingat harian');
        return;
      }
      spaceRepository.setPreference('streakReminderEnabled', 'true');
      spaceRepository.setPreference('streakReminderNotificationId', notifId);
      set({ streakReminderEnabled: true });
      get().showToast('Pengingat streak harian aktif setiap pukul 20:00');
    }
  },

  testPushNotification: async () => {
    const reg = await registerExpoPushTokenDetailed();
    if (!reg.token) {
      const localRes = await sendImmediateLocalTestNotification();
      return {
        ok: false,
        title: 'Token Push Belum Tersedia',
        message: [
          `Detail: ${reg.error ?? 'Gagal memperoleh Expo Push Token dari perangkat.'}`,
          localRes.ok
            ? 'Tes notifikasi LOKAL tetap berhasil dikirim. Untuk push jarak jauh, pastikan HP online dengan Google Play Services aktif.'
            : `Tes notifikasi lokal gagal: ${localRes.error ?? 'Izin ditolak.'}`,
        ].join('\n\n'),
      };
    }

    cachedSessionPushToken = reg.token;
    const { authUser, spaces, activeSpaceId } = get();
    const sharedSpaces = spaces.filter((sp) => shouldSyncSpaceToCloud(sp));
    const targetShared =
      sharedSpaces.find((sp) => sp.id === activeSpaceId) ?? sharedSpaces[0] ?? null;

    if (!authUser || !targetShared) {
      const localRes = await sendImmediateLocalTestNotification();
      return {
        ok: localRes.ok,
        title: localRes.ok ? 'Tes Notifikasi Lokal Berhasil' : 'Gagal Mengirim Notifikasi',
        message: [
          `Token perangkat aktif: ${reg.token.slice(0, 28)}...`,
          !authUser
            ? 'Kamu belum login Google di tab Ruang — login terlebih dahulu untuk mengetes Push Cloud.'
            : 'Belum ada Ruang Bersama Cloud — aktifkan sinkronisasi di Ruang Couple/Circle untuk tes Push Cloud.',
        ].join('\n\n'),
      };
    }

    try {
      await saveMemberPushTokenToCloud(
        authUser.uid,
        sharedSpaces.map((sp) => sp.id),
        reg.token
      );
    } catch (err) {
      return {
        ok: false,
        title: 'Gagal Menyimpan Token ke Firestore',
        message: err instanceof Error ? err.message : String(err),
      };
    }

    const idToken = await getCurrentFirebaseIdToken();
    const dispatch = await sendSpacePushNotification({
      spaceId: targetShared.id,
      title: 'Tes Push Kala Berhasil ✨',
      body: `Koneksi Worker → Expo → FCM V1 aktif di "${targetShared.name}"!`,
      data: { action: 'test', spaceId: targetShared.id },
      idToken,
      testSelf: true,
    });

    if (!dispatch.ok) {
      return {
        ok: false,
        title: 'Push Cloud Gagal Terkirim',
        message: [
          `Token: ${reg.token.slice(0, 28)}...`,
          `Error: ${dispatch.error ?? 'Tidak diketahui'}`,
          'Pastikan kala-r2-worker terbaru sudah di-deploy ke Cloudflare dan kunci FCM V1 sudah terpasang di Expo EAS.',
        ].join('\n\n'),
      };
    }

    return {
      ok: true,
      title: 'Tes Push Cloud Terkirim!',
      message: [
        `Notifikasi push telah dikirim ke perangkat ini melalui Ruang "${targetShared.name}".`,
        `Token: ${reg.token.slice(0, 28)}...`,
      ].join('\n\n'),
    };
  },

  exportBackup: async () => {
    try {
      const res = await exportLocalBackupFile();
      if (!res.ok) {
        get().showToast(res.reason ?? 'Gagal mengekspor cadangan lokal');
      } else {
        get().showToast('Cadangan lokal siap disimpan');
      }
    } catch {
      get().showToast('Gagal membuat file cadangan lokal');
    }
  },

  importBackup: async () => {
    try {
      const res = await importLocalBackupFile();
      if (!res.ok) {
        if (res.reason !== 'canceled') {
          get().showToast(res.reason ?? 'Gagal memulihkan cadangan');
        }
        return;
      }
      await get().bootstrap();
      get().showToast(
        `Berhasil pulihkan ${res.restoredSpaces ?? 0} Space & ${res.restoredPhotos ?? 0} foto`
      );
    } catch {
      get().showToast('Gagal membaca file cadangan lokal');
    }
  },

  jumpToMapPhoto: (photoId) =>
    set({
      photoStackTarget: null,
      activeTab: 'archive',
      archiveView: 'map',
      archiveMonthFilter: 'all',
      archiveSpecialOnly: false,
      archiveSenderFilter: 'all',
      archiveSearchQuery: '',
      archiveFaceFilter: 'all',
      archiveMoodFilter: 'all',
      selectedMapPhotoId: photoId,
    }),

  refreshWidgetSnapshot: () => syncWidgetForSpace(get()),

  showToast: (message) =>
    set((state) => ({
      toastMessage: message,
      toastNonce: state.toastNonce + 1,
    })),

  signInWithGoogle: async () => {
    set({ authLoading: true });
    try {
      const profile = await signInWithGoogleAccount();
      if (!profile) {
        return false;
      }
      set({ authUser: profile });
      if (get().localUserName === 'Kamu' && profile.displayName) {
        spaceRepository.setLocalUserName(profile.displayName);
        set({ localUserName: profile.displayName });
      }
      const unshared = get().spaces.filter(
        (s) => s.type !== 'personal' && !s.isShared
      );
      if (unshared.length > 0) {
        set({ cloudMigrationModalOpen: true });
      }
      get().showToast(`Masuk sebagai ${profile.displayName}`);
      return true;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal masuk dengan Google';
      get().showToast(msg);
      return false;
    } finally {
      set({ authLoading: false });
    }
  },

  signOutGoogle: async () => {
    set({ authLoading: true });
    try {
      teardownCloudListeners(false);
      cachedSessionPushToken = null;
      spaceRepository.deletePreference('lastPushRegistrationSig');
      await signOutGoogleAccount();
      set({ authUser: null, syncState: 'idle', syncMessage: null });
      get().showToast('Keluar dari akun Google. Data lokal tetap aman');
    } catch {
      get().showToast('Gagal keluar dari akun Google');
    } finally {
      set({ authLoading: false });
    }
  },

  triggerCloudSync: async () => {
    const { authUser } = get();
    if (!authUser) return;
    if (!cachedSessionPushToken && Object.keys(latestCloudTokenBySpace).length > 0) {
      void syncPushTokensForUid(authUser.uid, latestCloudTokenBySpace);
    }
    set({ syncState: 'syncing', syncMessage: 'Menyinkronkan...' });
    try {
      const res = await processSyncQueue(authUser);
      const latestSpaces = spaceRepository.getAllSpaces();
      const refreshedPhotosMap: Record<string, PapPhoto[]> = { ...get().photosBySpace };
      for (const sp of latestSpaces) {
        if (!shouldSyncSpaceToCloud(sp)) continue;
        const freshList = photoRepository.getPhotosBySpace(sp.id);
        refreshedPhotosMap[sp.id] = freshList;
        await syncMissingOrUpdatedMediaForSpace(sp, freshList, () => {
          const updated = photoRepository.getPhotosBySpace(sp.id);
          refreshedPhotosMap[sp.id] = updated;
          set((prev) => {
            const nextPhotosBySpace = { ...prev.photosBySpace, [sp.id]: updated };
            syncWidgetForSpace({
              spaces: prev.spaces,
              activeSpaceId: prev.activeSpaceId,
              photosBySpace: nextPhotosBySpace,
              datesBySpace: prev.datesBySpace,
            });
            return { photosBySpace: nextPhotosBySpace };
          });
        });
      }
      const storageBytes = await calculateLocalPhotosStorageBytes();
      set((prev) => {
        syncWidgetForSpace({
          spaces: latestSpaces,
          activeSpaceId: prev.activeSpaceId,
          photosBySpace: refreshedPhotosMap,
          datesBySpace: prev.datesBySpace,
        });
        return {
          syncState: res.failed > 0 ? 'error' : 'idle',
          syncMessage:
            res.failed > 0
              ? res.lastError
                ? `${res.failed} gagal disinkronkan · ${res.lastError}`
                : `${res.failed} gagal disinkronkan`
              : null,
          pendingSyncCount: res.remaining,
          storageBytes,
          spaces: latestSpaces,
          photosBySpace: refreshedPhotosMap,
        };
      });
    } catch (err) {
      set({
        syncState: 'error',
        syncMessage: err instanceof Error ? err.message : 'Gagal sinkronisasi',
        pendingSyncCount: syncQueueRepository.getPendingCount(),
      });
    }
  },

  enableCloudSyncForSpace: async (spaceId) => {
    const { authUser, spaces } = get();
    if (!authUser) {
      get().showToast('Masuk dengan Google terlebih dahulu');
      return null;
    }
    const target = spaces.find((s) => s.id === spaceId);
    if (!target || target.type === 'personal') {
      get().showToast('Album Pribadi tetap 100% lokal');
      return null;
    }

    set({ syncState: 'syncing', syncMessage: 'Mengaktifkan Cloud...' });
    try {
      if (!target.isShared) {
        await promoteSpacesToCloud([target.id], authUser);
      }
      const latest = spaceRepository.getAllSpaces().find((s) => s.id === target.id) ?? target;
      const code = await ensureSpaceInviteCode(latest, authUser.uid);
      spaceRepository.updateCloudMeta(target.id, {
        isShared: true,
        inviteCode: code,
        syncStatus: 'synced',
      });
      const updatedSpaces = spaceRepository.getAllSpaces();
      set((prev) => ({
        spaces: updatedSpaces,
        photosBySpace: {
          ...prev.photosBySpace,
          [target.id]: photoRepository.getPhotosBySpace(target.id),
        },
        syncState: 'idle',
        syncMessage: null,
        pendingSyncCount: syncQueueRepository.getPendingCount(),
      }));
      get().showToast(`Ruang siap dibagikan · Kode ${code}`);
      return code;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal mengaktifkan Cloud';
      set({ syncState: 'error', syncMessage: msg });
      get().showToast(msg);
      return null;
    }
  },

  migrateLocalSpacesToCloud: async (spaceIds) => {
    const { authUser } = get();
    if (!authUser || spaceIds.length === 0) {
      set({ cloudMigrationModalOpen: false });
      return;
    }
    set({ syncState: 'syncing', syncMessage: 'Mengunggah ruang lokal...' });
    try {
      const count = await promoteSpacesToCloud(spaceIds, authUser);
      const updatedSpaces = spaceRepository.getAllSpaces();
      const photosBySpace: Record<string, PapPhoto[]> = { ...get().photosBySpace };
      for (const sid of spaceIds) {
        photosBySpace[sid] = photoRepository.getPhotosBySpace(sid);
      }
      set({
        spaces: updatedSpaces,
        photosBySpace,
        cloudMigrationModalOpen: false,
        syncState: 'idle',
        syncMessage: null,
        pendingSyncCount: syncQueueRepository.getPendingCount(),
      });
      get().showToast(`${count} Ruang Bersama berhasil dihubungkan ke Cloud`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal migrasi ke Cloud';
      set({ syncState: 'error', syncMessage: msg });
      get().showToast(msg);
    }
  },

  joinSpaceByCode: async (rawCode) => {
    const { authUser, localUserName } = get();
    if (!authUser) {
      get().showToast('Masuk dengan Google terlebih dahulu');
      return false;
    }
    const effectiveProfile =
      localUserName && localUserName !== 'Kamu'
        ? { ...authUser, displayName: localUserName }
        : authUser;
    set({ syncState: 'syncing', syncMessage: 'Bergabung ke ruang...' });
    try {
      const joined = await joinSpaceByInviteCode(rawCode, effectiveProfile);
      spaceRepository.upsertCloudSpace(joined);
      spaceRepository.setPreference('activeSpaceId', joined.id);
      spaceRepository.setPreference('viewAllSpaces', 'false');

      const spaces = spaceRepository.getAllSpaces();
      set((prev) => ({
        spaces,
        activeSpaceId: joined.id,
        viewAllSpaces: false,
        photosBySpace: {
          ...prev.photosBySpace,
          [joined.id]: prev.photosBySpace[joined.id] ?? [],
        },
        trashedBySpace: {
          ...prev.trashedBySpace,
          [joined.id]: prev.trashedBySpace[joined.id] ?? [],
        },
        datesBySpace: {
          ...prev.datesBySpace,
          [joined.id]: prev.datesBySpace[joined.id] ?? [],
        },
        onThisDayBySpace: {
          ...prev.onThisDayBySpace,
          [joined.id]: prev.onThisDayBySpace[joined.id] ?? null,
        },
        joinSpaceModalOpen: false,
        pendingInviteCode: '',
        syncState: 'idle',
        syncMessage: null,
      }));
      get().showToast(`Berhasil bergabung ke "${joined.name}"`);
      return true;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal bergabung ke ruang';
      set({ syncState: 'error', syncMessage: msg });
      get().showToast(msg);
      return false;
    }
  },

  leaveSharedSpace: async (spaceId) => {
    const { authUser, spaces } = get();
    const target = spaces.find((s) => s.id === spaceId);
    if (!target) return;
    if (spaces.length <= 1) {
      get().showToast('Minimal harus tersisa 1 Space aktif');
      return;
    }
    try {
      if (authUser && target.isShared) {
        await leaveCloudSpace(spaceId, authUser.uid);
      }
      await get().deleteSpace(spaceId);
      set({ shareSpaceModalOpen: false });
    } catch (err) {
      get().showToast(err instanceof Error ? err.message : 'Gagal keluar dari ruang');
    }
  },

  triggerConfetti: () =>
    set((state) => ({
      confettiNonce: state.confettiNonce + 1,
    })),
}));
