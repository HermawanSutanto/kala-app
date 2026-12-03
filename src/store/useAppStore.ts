import { create } from 'zustand';

import { getDatabase } from '@/db/database';
import { seedInitialDataIfEmpty } from '@/db/seed';
import { dateRepository } from '@/repositories/date.repository';
import { photoRepository } from '@/repositories/photo.repository';
import { spaceRepository } from '@/repositories/space.repository';
import {
  calculateLocalPhotosStorageBytes,
  copyBundledSampleToLocal,
  deleteAllLocalPhotos,
  deleteSpacePhotoDir,
  saveProcessedPhoto,
} from '@/services/fileStorage.service';
import {
  cancelScheduledReminder,
  scheduleDailyStreakReminder,
  scheduleDateReminderH1,
} from '@/services/localNotification.service';
import {
  exportLocalBackupFile,
  importLocalBackupFile,
} from '@/services/localBackup.service';
import { syncLocalWidgetSnapshot } from '@/services/widgetBridge.service';
import { SAMPLE_PHOTO_ASSETS } from '@/utils/constants';
import {
  formatDayMonthShort,
  formatTimeHHMM,
  getTodayDateKey,
  parseIsoDate,
  shiftMonth,
} from '@/utils/date.utils';
import { setHapticsEnabled, triggerHaptic } from '@/utils/haptics.utils';
import { generateUuid } from '@/utils/id.utils';
import {
  computeNextStreakAfterAdd,
  computeNextStreakAfterDelete,
} from '@/utils/streak.utils';
import type {
  AppTabKey,
  ArchiveFaceFilter,
  ArchiveViewMode,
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
  activeTab: AppTabKey;
  tabMinimized: boolean;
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
  streakReminderEnabled: boolean;
  hapticsEnabled: boolean;
  onboardingCompleted: boolean;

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
  dismissOnThisDay: () => void;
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
  exportBackup: () => Promise<void>;
  importBackup: () => Promise<void>;

  jumpToMapPhoto: (photoId: string) => void;
  showToast: (message: string) => void;
  triggerConfetti: () => void;
}

const nowDate = new Date();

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
  tabMinimized: false,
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
  streakReminderEnabled: false,
  hapticsEnabled: true,
  onboardingCompleted: true,

  bootstrap: async () => {
    getDatabase();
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
    const savedDark = spaceRepository.getPreference('darkMode') === 'true';
    const streakReminderEnabled =
      spaceRepository.getPreference('streakReminderEnabled') === 'true';
    const hapticsPref = spaceRepository.getPreference('hapticsEnabled') !== 'false';
    setHapticsEnabled(hapticsPref);
    const localUserName = spaceRepository.getLocalUserName();
    const activeSpaceId =
      spaces.find((s) => s.id === savedActiveId)?.id ?? spaces[0]?.id ?? '';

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
      streakReminderEnabled,
      hapticsEnabled: hapticsPref,
      localUserName,
      spaces,
      activeSpaceId,
      photosBySpace,
      trashedBySpace,
      datesBySpace,
      onThisDayBySpace,
      storageBytes,
    });

    syncWidgetForSpace({ spaces, activeSpaceId, photosBySpace, datesBySpace });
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
    set({
      activeSpaceId: spaceId,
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

  createSpace: ({ name, type, themeId }) => {
    const created = spaceRepository.createSpace({ name, type, themeId });
    spaceRepository.setPreference('activeSpaceId', created.id);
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
    const { activeSpaceId } = get();
    spaceRepository.renameSpace(activeSpaceId, trimmed);
    set((state) => {
      const spaces = state.spaces.map((s) =>
        s.id === activeSpaceId ? { ...s, name: trimmed } : s
      );
      syncWidgetForSpace({ ...state, spaces });
      return { spaces };
    });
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

    spaceRepository.deleteSpace(spaceId);
    await deleteSpacePhotoDir(spaceId);
    const storageBytes = await calculateLocalPhotosStorageBytes();

    set((prev) => {
      const spaces = prev.spaces.filter((s) => s.id !== spaceId);
      const nextActiveId =
        prev.activeSpaceId === spaceId ? (spaces[0]?.id ?? '') : prev.activeSpaceId;
      spaceRepository.setPreference('activeSpaceId', nextActiveId);

      const photosBySpace = { ...prev.photosBySpace };
      delete photosBySpace[spaceId];
      const datesBySpace = { ...prev.datesBySpace };
      delete datesBySpace[spaceId];
      const onThisDayBySpace = { ...prev.onThisDayBySpace };
      delete onThisDayBySpace[spaceId];

      syncWidgetForSpace({ spaces, activeSpaceId: nextActiveId, photosBySpace, datesBySpace });
      return {
        spaces,
        activeSpaceId: nextActiveId,
        photosBySpace,
        datesBySpace,
        onThisDayBySpace,
        storageBytes,
        selectedMapPhotoId: null,
        spaceSwitcherOpen: false,
      };
    });
    get().showToast(`Space "${target.name}" dihapus`);
  },

  setLocalUserName: (name) => {
    const trimmed = name.trim() || 'Kamu';
    spaceRepository.setLocalUserName(trimmed);
    set({ localUserName: trimmed });
    get().showToast(`Nama profil diubah menjadi "${trimmed}"`);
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
    for (const d of existingDates) {
      if (d.autoBirthday && d.notificationId) {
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
    get().showToast('Daftar anggota & ulang tahun otomatis diperbarui');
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
    const storageBytes = await calculateLocalPhotosStorageBytes();

    const photosBySpace: Record<string, PapPhoto[]> = { [freshSpace.id]: [] };
    const datesBySpace: Record<string, ImportantDate[]> = { [freshSpace.id]: [] };
    const onThisDayBySpace: Record<string, OnThisDayMemory | null> = { [freshSpace.id]: null };

    set({
      spaces: [freshSpace],
      activeSpaceId: freshSpace.id,
      photosBySpace,
      datesBySpace,
      onThisDayBySpace,
      storageBytes,
      activeTab: 'calendar',
      archiveMonthFilter: 'all',
      archiveSenderFilter: 'all',
      archiveSpecialOnly: false,
      selectedMapPhotoId: null,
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
    const { activeSpaceId } = get();
    spaceRepository.updateTheme(activeSpaceId, themeId);
    set((state) => {
      const spaces = state.spaces.map((s) =>
        s.id === activeSpaceId ? { ...s, themeId } : s
      );
      syncWidgetForSpace({ ...state, spaces });
      return { spaces };
    });
    get().showToast('Warna tema Space diperbarui');
  },

  setSpaceFrame: (frameStyle) => {
    const { activeSpaceId } = get();
    spaceRepository.updateFrameStyle(activeSpaceId, frameStyle);
    set((state) => ({
      spaces: state.spaces.map((s) =>
        s.id === activeSpaceId ? { ...s, frameStyle } : s
      ),
    }));
    const label = frameStyle.charAt(0).toUpperCase() + frameStyle.slice(1);
    get().showToast(`Frame kalender: ${label}`);
  },

  toggleSpaceHd: () => {
    const { activeSpaceId, spaces } = get();
    const cur = spaces.find((s) => s.id === activeSpaceId);
    if (!cur) return;
    const nextHd = !cur.hdQuality;
    spaceRepository.updateHdQuality(activeSpaceId, nextHd);
    set((state) => ({
      spaces: state.spaces.map((s) =>
        s.id === activeSpaceId ? { ...s, hdQuality: nextHd } : s
      ),
    }));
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

    const newPhoto: PapPhoto = {
      id: photoId,
      spaceId: targetSpace.id,
      dateKey: effectiveDateKey,
      senderId: targetSpace.members[0]?.id ?? 'local-user',
      senderName: state.localUserName || 'Kamu',
      capturedAt: nowIso,
      timeLabel: formatTimeHHMM(now),
      localPath: savedFile.relativePath,
      remoteUrl: null,
      caption: caption.trim() || 'PAP harian',
      location,
      special,
      sticker: special ? sticker : null,
      qualityMode: savedFile.qualityMode,
      sizeBytes: savedFile.sizeBytes,
      sizeLabel: savedFile.sizeLabel,
      reactions: { '❤️': 1, '😂': 0, '🔥': 0, '🥹': 0 },
      myReacts: ['❤️'],
      comments: [],
      focalX,
      focalY,
      faceCount,
      smileScore,
      moodTag,
      syncStatus: 'local_only',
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

      const effectiveDate = /^\d{4}-\d{2}-\d{2}$/.test(item.dateKey) ? item.dateKey : todayKey;
      const newPhoto: PapPhoto = {
        id: photoId,
        spaceId: targetSpace.id,
        dateKey: effectiveDate,
        senderId: targetSpace.members[0]?.id ?? 'local-user',
        senderName: state.localUserName || 'Kamu',
        capturedAt: nowIso,
        timeLabel: formatTimeHHMM(now),
        localPath: savedFile.relativePath,
        remoteUrl: null,
        caption: item.caption?.trim() || 'Impor kenangan',
        location: item.location,
        special: false,
        sticker: null,
        qualityMode: savedFile.qualityMode,
        sizeBytes: savedFile.sizeBytes,
        sizeLabel: savedFile.sizeLabel,
        reactions: { '❤️': 0, '😂': 0, '🔥': 0, '🥹': 0 },
        myReacts: [],
        comments: [],
        focalX: item.focalX,
        focalY: item.focalY,
        faceCount: item.faceCount,
        smileScore: item.smileScore,
        moodTag: null,
        syncStatus: 'local_only',
        createdAt: nowIso,
        updatedAt: nowIso,
        deletedAt: null,
      };

      photoRepository.insertPhoto(newPhoto);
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
    return createdPhotos.length;
  },

  updatePapDetails: ({ photoId, caption, location, sticker, focalX, focalY, moodTag }) => {
    const { activeSpaceId } = get();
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
      const photosBySpace = {
        ...state.photosBySpace,
        [activeSpaceId]: (state.photosBySpace[activeSpaceId] ?? []).map((p) =>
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
      syncWidgetForSpace({ ...state, photosBySpace });
      return { photosBySpace };
    });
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
    get().showToast('PAP dipindahkan ke Baru Dihapus (30 hari)');
  },

  restoreTrashedPap: async (photoId) => {
    const { activeSpaceId, trashedBySpace } = get();
    const target = (trashedBySpace[activeSpaceId] ?? []).find((p) => p.id === photoId);
    if (!target) return;

    photoRepository.restorePhoto(photoId);
    const todayKey = getTodayDateKey();

    set((state) => {
      const nextTrashed = (state.trashedBySpace[activeSpaceId] ?? []).filter((p) => p.id !== photoId);
      const restored: PapPhoto = { ...target, deletedAt: null };
      const nextPhotos = [restored, ...(state.photosBySpace[activeSpaceId] ?? [])];
      const space = state.spaces.find((s) => s.id === activeSpaceId);
      let spaces = state.spaces;
      if (space) {
        const nextStreak = computeNextStreakAfterAdd(
          space.streakDays,
          (state.photosBySpace[activeSpaceId] ?? []).map((p) => p.dateKey),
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
      const photosBySpace = { ...state.photosBySpace, [activeSpaceId]: nextPhotos };
      const trashedBySpaceNext = { ...state.trashedBySpace, [activeSpaceId]: nextTrashed };
      syncWidgetForSpace({ ...state, spaces, photosBySpace });
      return {
        spaces,
        photosBySpace,
        trashedBySpace: trashedBySpaceNext,
      };
    });
    get().showToast('PAP berhasil dipulihkan ke kalender');
  },

  permanentlyDeleteTrashedPap: async (photo) => {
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
    get().showToast('Foto dihapus permanen dari perangkat');
  },

  emptyTrashForActiveSpace: async () => {
    const { activeSpaceId, trashedBySpace } = get();
    const items = trashedBySpace[activeSpaceId] ?? [];
    for (const p of items) {
      await photoRepository.permanentlyDeletePhoto(p);
    }
    const storageBytes = await calculateLocalPhotosStorageBytes();
    set((state) => ({
      storageBytes,
      trashedBySpace: {
        ...state.trashedBySpace,
        [activeSpaceId]: [],
      },
    }));
    get().showToast('Folder Baru Dihapus dikosongkan');
  },

  toggleSpecial: (photoId) => {
    const { activeSpaceId, photosBySpace } = get();
    const list = photosBySpace[activeSpaceId] ?? [];
    const target = list.find((p) => p.id === photoId);
    if (!target) return;

    const nextSpecial = !target.special;
    const nextSticker = nextSpecial ? target.sticker || '✨' : null;
    photoRepository.updateSpecial(photoId, nextSpecial, nextSticker);

    set((state) => ({
      photosBySpace: {
        ...state.photosBySpace,
        [activeSpaceId]: (state.photosBySpace[activeSpaceId] ?? []).map((p) =>
          p.id === photoId ? { ...p, special: nextSpecial, sticker: nextSticker } : p
        ),
      },
    }));

    if (nextSpecial) {
      get().triggerConfetti();
      get().showToast('Ditandai sebagai Tanggal Memorable');
    } else {
      get().showToast('Penanda spesial dilepas');
    }
  },

  toggleReaction: (photoId, emoji) => {
    const { activeSpaceId, photosBySpace } = get();
    const list = photosBySpace[activeSpaceId] ?? [];
    const target = list.find((p) => p.id === photoId);
    if (!target) return;

    const already = target.myReacts.includes(emoji);
    const nextMyReacts = already
      ? target.myReacts.filter((r) => r !== emoji)
      : [...target.myReacts, emoji];
    const nextReactions = {
      ...target.reactions,
      [emoji]: Math.max(0, (target.reactions[emoji] ?? 0) + (already ? -1 : 1)),
    };

    photoRepository.updateReactions(photoId, nextReactions, nextMyReacts);
    set((state) => ({
      photosBySpace: {
        ...state.photosBySpace,
        [activeSpaceId]: (state.photosBySpace[activeSpaceId] ?? []).map((p) =>
          p.id === photoId
            ? { ...p, reactions: nextReactions, myReacts: nextMyReacts }
            : p
        ),
      },
    }));
  },

  addComment: (photoId, text) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const { activeSpaceId, localUserName } = get();
    const comment = photoRepository.addComment({
      photoId,
      authorId: 'local-user',
      authorName: localUserName || 'Kamu',
      text: trimmed,
    });
    set((state) => ({
      photosBySpace: {
        ...state.photosBySpace,
        [activeSpaceId]: (state.photosBySpace[activeSpaceId] ?? []).map((p) =>
          p.id === photoId ? { ...p, comments: [...p.comments, comment] } : p
        ),
      },
    }));
  },

  deleteComment: (photoId, commentId) => {
    const { activeSpaceId } = get();
    photoRepository.deleteComment(commentId);
    set((state) => ({
      photosBySpace: {
        ...state.photosBySpace,
        [activeSpaceId]: (state.photosBySpace[activeSpaceId] ?? []).map((p) =>
          p.id === photoId
            ? { ...p, comments: p.comments.filter((c) => c.id !== commentId) }
            : p
        ),
      },
    }));
    get().showToast('Komentar dihapus');
  },

  addImportantDate: async ({ title, dateIso, category }) => {
    const { activeSpaceId, spaces } = get();
    const space = spaces.find((s) => s.id === activeSpaceId);
    if (!space) return;

    const tempId = generateUuid();
    const notificationId = await scheduleDateReminderH1({
      dateId: tempId,
      title: title.trim(),
      dateIso,
      spaceName: space.name,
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
    get().showToast(
      notificationId
        ? 'Tanggal penting & pengingat H-1 ditambahkan'
        : 'Tanggal penting ditambahkan'
    );
  },

  toggleDateReminder: async (dateId) => {
    const { activeSpaceId, datesBySpace, spaces } = get();
    const space = spaces.find((s) => s.id === activeSpaceId);
    const list = datesBySpace[activeSpaceId] ?? [];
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
      });
    } else {
      await cancelScheduledReminder(target.notificationId);
    }

    dateRepository.updateReminder(dateId, nextEnabled, nextNotificationId);
    set((state) => ({
      datesBySpace: {
        ...state.datesBySpace,
        [activeSpaceId]: (state.datesBySpace[activeSpaceId] ?? []).map((d) =>
          d.id === dateId
            ? { ...d, reminderEnabled: nextEnabled, notificationId: nextNotificationId }
            : d
        ),
      },
    }));
    get().showToast(nextEnabled ? `Pengingat ${target.title} aktif` : 'Pengingat dimatikan');
  },

  deleteImportantDate: async (dateId) => {
    const { activeSpaceId, datesBySpace } = get();
    const target = (datesBySpace[activeSpaceId] ?? []).find((d) => d.id === dateId);
    if (target?.notificationId) {
      await cancelScheduledReminder(target.notificationId);
    }
    dateRepository.deleteDate(dateId);
    set((state) => ({
      datesBySpace: {
        ...state.datesBySpace,
        [activeSpaceId]: (state.datesBySpace[activeSpaceId] ?? []).filter(
          (d) => d.id !== dateId
        ),
      },
    }));
    get().showToast('Tanggal penting dihapus');
  },

  updateImportantDate: async ({ dateId, title, dateIso, category }) => {
    const { activeSpaceId, datesBySpace, spaces } = get();
    const space = spaces.find((s) => s.id === activeSpaceId);
    const target = (datesBySpace[activeSpaceId] ?? []).find((d) => d.id === dateId);
    if (!space || !target) return;

    await cancelScheduledReminder(target.notificationId);
    let nextNotificationId: string | null = null;
    if (target.reminderEnabled) {
      nextNotificationId = await scheduleDateReminderH1({
        dateId: target.id,
        title: title.trim(),
        dateIso,
        spaceName: space.name,
      });
    }

    dateRepository.updateDate(dateId, {
      title,
      dateIso,
      category,
      notificationId: nextNotificationId,
    });

    set((state) => {
      const nextDates = (state.datesBySpace[activeSpaceId] ?? []).map((d) =>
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
      const datesBySpaceNext = { ...state.datesBySpace, [activeSpaceId]: nextDates };
      syncWidgetForSpace({ ...state, datesBySpace: datesBySpaceNext });
      return {
        datesBySpace: datesBySpaceNext,
        addDateOpen: false,
        editingDate: null,
      };
    });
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

  showToast: (message) =>
    set((state) => ({
      toastMessage: message,
      toastNonce: state.toastNonce + 1,
    })),

  triggerConfetti: () =>
    set((state) => ({
      confettiNonce: state.confettiNonce + 1,
    })),
}));
