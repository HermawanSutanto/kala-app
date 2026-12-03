import type { DateCategory, PapMoodTag, PhotoLocation, ReactionEmoji } from '@/types/domain.types';

export const MAX_SPACE_NAME_LENGTH = 32;
export const MAX_DATE_TITLE_LENGTH = 45;
export const MAX_CAPTION_LENGTH = 80;
export const MAX_COMMENT_LENGTH = 90;

export const REACTION_EMOJIS: ReactionEmoji[] = ['❤️', '😂', '🔥', '🥹'];

export const SPECIAL_STICKERS = ['✨', '💛', '🍜', '☕️', '🎸', '🏡', '👟', '🌅'] as const;

export const MOOD_TAGS: { id: PapMoodTag; label: string; emoji: string }[] = [
  { id: 'bahagia', label: 'Bahagia', emoji: '😊' },
  { id: 'tenang', label: 'Tenang', emoji: '🌿' },
  { id: 'seru', label: 'Seru', emoji: '🎉' },
  { id: 'kangen', label: 'Kangen', emoji: '🤍' },
  { id: 'lelah', label: 'Lelah', emoji: '☕️' },
];

export const DATE_CATEGORIES: DateCategory[] = [
  'Trip',
  'Anniversary',
  'Ulang Tahun',
  'Inside Joke',
  'Keluarga',
];

export const CIRCLE_DAILY_PROMPTS = [
  'PAP makan siangmu hari ini',
  'PAP suasana sore dari tempatmu sekarang',
  'PAP benda yang paling sering kamu pakai minggu ini',
  'PAP kopi, teh, atau minuman favorit hari ini',
  'PAP momen kecil yang bikin senyum hari ini',
] as const;

export const JAKARTA_PLACES: PhotoLocation[] = [
  { id: 'cp', name: 'Central Park · Jakarta Barat', shortName: 'Central Park', latitude: -6.177745, longitude: 106.791015 },
  { id: 'blokm', name: 'Blok M · Melawai', shortName: 'Blok M', latitude: -6.2445265, longitude: 106.7982103 },
  { id: 'senayan', name: 'Senayan · Jakarta Selatan', shortName: 'Senayan', latitude: -6.226683, longitude: 106.802456 },
  { id: 'menteng', name: 'Bundaran HI · Menteng', shortName: 'Menteng', latitude: -6.1934095, longitude: 106.8228579 },
  { id: 'melawai', name: 'Taman Melawai · Kebayoran', shortName: 'Melawai', latitude: -6.2434937, longitude: 106.8017898 },
  { id: 'pik', name: 'PIK 2 · Pantai Indah Kapuk', shortName: 'PIK 2', latitude: -6.0549994, longitude: 106.6909488 },
];

export interface SamplePhotoAsset {
  key: 'coffee' | 'sunset' | 'dinner' | 'lunch' | 'campus' | 'concert';
  label: string;
  asset: number;
}

export const SAMPLE_PHOTO_ASSETS: SamplePhotoAsset[] = [
  { key: 'coffee', label: 'Kopi', asset: require('../../assets/samples/coffee.webp') as number },
  { key: 'sunset', label: 'Senja', asset: require('../../assets/samples/sunset.webp') as number },
  { key: 'dinner', label: 'Ramen', asset: require('../../assets/samples/dinner.webp') as number },
  { key: 'lunch', label: 'Makan', asset: require('../../assets/samples/lunch.webp') as number },
  { key: 'campus', label: 'Kampus', asset: require('../../assets/samples/campus.webp') as number },
  { key: 'concert', label: 'Akustik', asset: require('../../assets/samples/concert.webp') as number },
];
