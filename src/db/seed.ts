import { dateRepository } from '@/repositories/date.repository';
import { photoRepository } from '@/repositories/photo.repository';
import { spaceRepository } from '@/repositories/space.repository';
import { copyBundledSampleToLocal } from '@/services/fileStorage.service';
import { JAKARTA_PLACES, SAMPLE_PHOTO_ASSETS } from '@/utils/constants';
import { addDaysToIso, getMonthPrefix, pad2, shiftMonth } from '@/utils/date.utils';
import { generateUuid } from '@/utils/id.utils';
import type {
  DateCategory,
  ImportantDate,
  PapPhoto,
  ReactionEmoji,
  Space,
} from '@/types/domain.types';

function findSampleAsset(key: 'coffee' | 'sunset' | 'dinner' | 'lunch' | 'campus' | 'concert'): number {
  const found = SAMPLE_PHOTO_ASSETS.find((item) => item.key === key);
  return found ? found.asset : SAMPLE_PHOTO_ASSETS[0]!.asset;
}

function findPlace(id: string) {
  return JAKARTA_PLACES.find((p) => p.id === id) ?? null;
}

function makeDateInMonth(year: number, month: number, day: number): string {
  const maxDay = new Date(year, month, 0).getDate();
  const safeDay = Math.min(Math.max(1, day), maxDay);
  return `${getMonthPrefix(year, month)}-${pad2(safeDay)}`;
}

export async function seedInitialDataIfEmpty(): Promise<void> {
  const existing = spaceRepository.getAllSpaces();
  if (existing.length > 0) return;

  const now = new Date();
  const nowIso = now.toISOString();
  const curYear = now.getFullYear();
  const curMonth = now.getMonth() + 1;
  const curDay = now.getDate();
  const prevMonth = shiftMonth(curYear, curMonth, -1);

  const todayKey = makeDateInMonth(curYear, curMonth, curDay);
  const lastYearSameDayKey = `${curYear - 1}-${pad2(curMonth)}-${pad2(Math.min(curDay, 28))}`;

  const coupleSpaceId = generateUuid();
  const circleSpaceId = generateUuid();
  const familySpaceId = generateUuid();

  const starterSpaces: Space[] = [
    {
      id: coupleSpaceId,
      name: 'Kita Berdua',
      type: 'couple',
      memberCap: 2,
      isShared: false,
      members: [
        { id: generateUuid(), name: 'Kamu', role: 'Pemilik', birthdayLabel: '14 Apr' },
        { id: generateUuid(), name: 'Dina', role: 'Pasangan', birthdayLabel: '12 Des' },
      ],
      themeId: 'terracotta',
      frameStyle: 'minimal',
      hdQuality: false,
      streakDays: 42,
      dailyPrompt: null,
      syncStatus: 'local_only',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: circleSpaceId,
      name: "Geng Kuliah '22",
      type: 'circle',
      memberCap: 10,
      isShared: false,
      members: [
        { id: generateUuid(), name: 'Kamu', role: 'Admin', birthdayLabel: '14 Apr' },
        { id: generateUuid(), name: 'Nadia', role: 'Anggota', birthdayLabel: '5 Des' },
        { id: generateUuid(), name: 'Bima', role: 'Anggota', birthdayLabel: '19 Jan' },
        { id: generateUuid(), name: 'Sari', role: 'Anggota', birthdayLabel: '28 Feb' },
        { id: generateUuid(), name: 'Raka', role: 'Anggota', birthdayLabel: '11 Mei' },
        { id: generateUuid(), name: 'Toby', role: 'Anggota', birthdayLabel: '3 Agu' },
        { id: generateUuid(), name: 'Laras', role: 'Anggota', birthdayLabel: '22 Okt' },
      ],
      themeId: 'pine',
      frameStyle: 'minimal',
      hdQuality: false,
      streakDays: 14,
      dailyPrompt: 'PAP makan siangmu hari ini',
      syncStatus: 'local_only',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: familySpaceId,
      name: 'Rumah & Keluarga',
      type: 'circle',
      memberCap: 10,
      isShared: false,
      members: [
        { id: generateUuid(), name: 'Kamu', role: 'Admin', birthdayLabel: '14 Apr' },
        { id: generateUuid(), name: 'Ibu', role: 'Anggota', birthdayLabel: '8 Des' },
        { id: generateUuid(), name: 'Ayah', role: 'Anggota', birthdayLabel: '22 Mar' },
        { id: generateUuid(), name: 'Adik', role: 'Anggota', birthdayLabel: '17 Jul' },
        { id: generateUuid(), name: 'Kakak', role: 'Anggota', birthdayLabel: '30 Sep' },
      ],
      themeId: 'cobalt',
      frameStyle: 'minimal',
      hdQuality: true,
      streakDays: 9,
      dailyPrompt: 'PAP masakan rumah atau suasana sore ini',
      syncStatus: 'local_only',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  for (const sp of starterSpaces) {
    spaceRepository.insertRawSpace(sp);
  }

  interface SeedPhotoSpec {
    spaceId: string;
    hdQuality: boolean;
    dateKey: string;
    sampleKey: 'coffee' | 'sunset' | 'dinner' | 'lunch' | 'campus' | 'concert';
    senderName: string;
    timeLabel: string;
    caption: string;
    locId: string | null;
    special: boolean;
    sticker?: string | null;
    reactions: Record<ReactionEmoji, number>;
    myReacts: ReactionEmoji[];
    comments: { authorName: string; text: string }[];
  }

  const pickRecentDay = (preferred: number) => {
    const candidate = curDay === preferred ? Math.max(1, preferred - 1) : preferred;
    return makeDateInMonth(curYear, curMonth, candidate);
  };

  const photoSpecs: SeedPhotoSpec[] = [
    // Couple space
    {
      spaceId: coupleSpaceId,
      hdQuality: false,
      dateKey: pickRecentDay(2),
      sampleKey: 'coffee',
      senderName: 'Dina',
      timeLabel: '16:40',
      caption: 'Kopi sore sebelum pulang kantor',
      locId: 'blokm',
      special: false,
      reactions: { '❤️': 2, '😂': 0, '🔥': 1, '🥹': 1 },
      myReacts: ['❤️'],
      comments: [{ authorName: 'Kamu', text: 'Croissant-nya kelihatan enak banget' }],
    },
    {
      spaceId: coupleSpaceId,
      hdQuality: false,
      dateKey: pickRecentDay(5),
      sampleKey: 'dinner',
      senderName: 'Kamu',
      timeLabel: '19:52',
      caption: 'Ramen hangat habis kehujanan',
      locId: 'melawai',
      special: true,
      sticker: '🍜',
      reactions: { '❤️': 2, '😂': 0, '🔥': 2, '🥹': 0 },
      myReacts: ['🔥'],
      comments: [{ authorName: 'Dina', text: 'Minggu depan balik ke sini lagi ya' }],
    },
    {
      spaceId: coupleSpaceId,
      hdQuality: false,
      dateKey: pickRecentDay(9),
      sampleKey: 'sunset',
      senderName: 'Dina',
      timeLabel: '17:48',
      caption: 'Langit balkon sore ini warnanya bagus banget',
      locId: 'cp',
      special: false,
      reactions: { '❤️': 2, '😂': 0, '🔥': 0, '🥹': 2 },
      myReacts: ['🥹'],
      comments: [],
    },
    {
      spaceId: coupleSpaceId,
      hdQuality: false,
      dateKey: pickRecentDay(14),
      sampleKey: 'dinner',
      senderName: 'Dina',
      timeLabel: '20:10',
      caption: 'Makan malam ulang bulan ke-18',
      locId: 'menteng',
      special: true,
      sticker: '💛',
      reactions: { '❤️': 2, '😂': 0, '🔥': 1, '🥹': 2 },
      myReacts: ['❤️', '🥹'],
      comments: [{ authorName: 'Kamu', text: 'Selamat bulan ke-18!' }],
    },
    {
      spaceId: coupleSpaceId,
      hdQuality: false,
      dateKey: makeDateInMonth(prevMonth.year, prevMonth.month, 27),
      sampleKey: 'sunset',
      senderName: 'Kamu',
      timeLabel: '18:05',
      caption: 'Senja akhir bulan lalu',
      locId: 'pik',
      special: true,
      sticker: '✨',
      reactions: { '❤️': 2, '😂': 0, '🔥': 0, '🥹': 1 },
      myReacts: [],
      comments: [],
    },
    {
      spaceId: coupleSpaceId,
      hdQuality: false,
      dateKey: lastYearSameDayKey,
      sampleKey: 'coffee',
      senderName: 'Kamu',
      timeLabel: '16:15',
      caption: 'Kopi sore pertama setelah hujan reda',
      locId: 'blokm',
      special: true,
      sticker: '☕️',
      reactions: { '❤️': 2, '😂': 0, '🔥': 1, '🥹': 2 },
      myReacts: ['❤️'],
      comments: [],
    },

    // Circle space (includes multi-photo stack!)
    {
      spaceId: circleSpaceId,
      hdQuality: false,
      dateKey: pickRecentDay(4),
      sampleKey: 'lunch',
      senderName: 'Nadia',
      timeLabel: '12:24',
      caption: 'Ayam kremes langganan kantin belakang',
      locId: 'cp',
      special: false,
      reactions: { '❤️': 4, '😂': 2, '🔥': 3, '🥹': 0 },
      myReacts: ['🔥'],
      comments: [{ authorName: 'Bima', text: 'Sambalnya nambah berapa sendok?' }],
    },
    {
      spaceId: circleSpaceId,
      hdQuality: false,
      dateKey: pickRecentDay(4),
      sampleKey: 'coffee',
      senderName: 'Bima',
      timeLabel: '12:41',
      caption: 'Tim kopi dulu sebelum kelas siang',
      locId: 'senayan',
      special: false,
      reactions: { '❤️': 3, '😂': 1, '🔥': 1, '🥹': 0 },
      myReacts: [],
      comments: [],
    },
    {
      spaceId: circleSpaceId,
      hdQuality: false,
      dateKey: pickRecentDay(11),
      sampleKey: 'campus',
      senderName: 'Sari',
      timeLabel: '16:15',
      caption: 'Akhirnya ketemu lengkap berempat',
      locId: 'menteng',
      special: true,
      sticker: '👟',
      reactions: { '❤️': 6, '😂': 1, '🔥': 2, '🥹': 3 },
      myReacts: ['❤️'],
      comments: [{ authorName: 'Nadia', text: 'Sepatu Bima paling bersih sendiri' }],
    },
    {
      spaceId: circleSpaceId,
      hdQuality: false,
      dateKey: pickRecentDay(11),
      sampleKey: 'dinner',
      senderName: 'Raka',
      timeLabel: '19:30',
      caption: 'Lanjut makan ramen bareng',
      locId: 'blokm',
      special: false,
      reactions: { '❤️': 5, '😂': 0, '🔥': 2, '🥹': 0 },
      myReacts: [],
      comments: [],
    },
    {
      spaceId: circleSpaceId,
      hdQuality: false,
      dateKey: pickRecentDay(11),
      sampleKey: 'concert',
      senderName: 'Kamu',
      timeLabel: '21:05',
      caption: 'Penutup malam dengerin akustik',
      locId: 'senayan',
      special: true,
      sticker: '🎸',
      reactions: { '❤️': 6, '😂': 0, '🔥': 4, '🥹': 1 },
      myReacts: ['🔥'],
      comments: [],
    },
    {
      spaceId: circleSpaceId,
      hdQuality: false,
      dateKey: lastYearSameDayKey,
      sampleKey: 'campus',
      senderName: 'Kamu',
      timeLabel: '15:30',
      caption: 'Nongkrong habis UAS di pelataran kampus',
      locId: 'cp',
      special: false,
      reactions: { '❤️': 5, '😂': 1, '🔥': 2, '🥹': 2 },
      myReacts: [],
      comments: [],
    },

    // Family space
    {
      spaceId: familySpaceId,
      hdQuality: true,
      dateKey: pickRecentDay(10),
      sampleKey: 'lunch',
      senderName: 'Ibu',
      timeLabel: '12:10',
      caption: 'Ayam goreng kremes buat makan siang',
      locId: 'cp',
      special: false,
      reactions: { '❤️': 4, '😂': 0, '🔥': 2, '🥹': 1 },
      myReacts: ['❤️'],
      comments: [{ authorName: 'Kamu', text: 'Sisain buat malam ya Bu' }],
    },
    {
      spaceId: familySpaceId,
      hdQuality: true,
      dateKey: pickRecentDay(18),
      sampleKey: 'sunset',
      senderName: 'Adik',
      timeLabel: '17:40',
      caption: 'Senja dari teras depan rumah',
      locId: 'pik',
      special: true,
      sticker: '🏡',
      reactions: { '❤️': 5, '😂': 0, '🔥': 0, '🥹': 2 },
      myReacts: [],
      comments: [],
    },
  ];

  for (const spec of photoSpecs) {
    const photoId = generateUuid();
    const saved = await copyBundledSampleToLocal(
      findSampleAsset(spec.sampleKey),
      spec.spaceId,
      photoId,
      spec.hdQuality
    );

    const photo: PapPhoto = {
      id: photoId,
      spaceId: spec.spaceId,
      dateKey: spec.dateKey,
      senderId: generateUuid(),
      senderName: spec.senderName,
      capturedAt: `${spec.dateKey}T${spec.timeLabel}:00.000Z`,
      timeLabel: spec.timeLabel,
      localPath: saved.relativePath,
      remoteUrl: null,
      caption: spec.caption,
      location: spec.locId ? findPlace(spec.locId) : null,
      special: spec.special,
      sticker: spec.sticker ?? null,
      qualityMode: saved.qualityMode,
      sizeBytes: saved.sizeBytes,
      sizeLabel: saved.sizeLabel,
      reactions: spec.reactions,
      myReacts: spec.myReacts,
      comments: spec.comments.map((c) => ({
        id: generateUuid(),
        photoId,
        authorId: generateUuid(),
        authorName: c.authorName,
        text: c.text,
        syncStatus: 'local_only',
        createdAt: nowIso,
      })),
      focalX: 0.5,
      focalY: 0.5,
      faceCount: 0,
      smileScore: 0,
      syncStatus: 'local_only',
      createdAt: nowIso,
      updatedAt: nowIso,
      deletedAt: null,
    };
    photoRepository.insertPhoto(photo);
  }

  const seedDates: {
    spaceId: string;
    title: string;
    dateIso: string;
    category: DateCategory;
    reminderEnabled: boolean;
    autoBirthday: boolean;
  }[] = [
    {
      spaceId: coupleSpaceId,
      title: 'Anniversary ke-2',
      dateIso: addDaysToIso(todayKey, 21),
      category: 'Anniversary',
      reminderEnabled: true,
      autoBirthday: false,
    },
    {
      spaceId: coupleSpaceId,
      title: 'Trip Akhir Tahun ke Bandung',
      dateIso: addDaysToIso(todayKey, 33),
      category: 'Trip',
      reminderEnabled: true,
      autoBirthday: false,
    },
    {
      spaceId: coupleSpaceId,
      title: 'Hari Ramen Hujan Pertama',
      dateIso: pickRecentDay(5),
      category: 'Inside Joke',
      reminderEnabled: false,
      autoBirthday: false,
    },
    {
      spaceId: circleSpaceId,
      title: 'Ulang tahun Nadia',
      dateIso: addDaysToIso(todayKey, 12),
      category: 'Ulang Tahun',
      reminderEnabled: true,
      autoBirthday: true,
    },
    {
      spaceId: circleSpaceId,
      title: 'Reuni Villa Puncak',
      dateIso: addDaysToIso(todayKey, 26),
      category: 'Trip',
      reminderEnabled: true,
      autoBirthday: false,
    },
    {
      spaceId: circleSpaceId,
      title: 'Ulang tahun Bima',
      dateIso: addDaysToIso(todayKey, 57),
      category: 'Ulang Tahun',
      reminderEnabled: true,
      autoBirthday: true,
    },
    {
      spaceId: familySpaceId,
      title: 'Ulang tahun Ibu',
      dateIso: addDaysToIso(todayKey, 15),
      category: 'Ulang Tahun',
      reminderEnabled: true,
      autoBirthday: true,
    },
    {
      spaceId: familySpaceId,
      title: 'Makan Malam Tahun Baru',
      dateIso: addDaysToIso(todayKey, 38),
      category: 'Keluarga',
      reminderEnabled: true,
      autoBirthday: false,
    },
  ];

  for (const d of seedDates) {
    const item: ImportantDate = {
      id: generateUuid(),
      spaceId: d.spaceId,
      title: d.title,
      dateIso: d.dateIso,
      category: d.category,
      reminderEnabled: d.reminderEnabled,
      notificationId: null,
      autoBirthday: d.autoBirthday,
      syncStatus: 'local_only',
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    dateRepository.insertRawDate(item);
  }

  spaceRepository.setPreference('activeSpaceId', coupleSpaceId);
  spaceRepository.setPreference('darkMode', 'false');
}
