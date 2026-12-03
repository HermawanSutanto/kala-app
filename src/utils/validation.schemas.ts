import { z } from 'zod';

import {
  MAX_CAPTION_LENGTH,
  MAX_COMMENT_LENGTH,
  MAX_DATE_TITLE_LENGTH,
  MAX_SPACE_NAME_LENGTH,
} from '@/utils/constants';
import { parseIsoDate } from '@/utils/date.utils';

export const createSpaceSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Nama Space wajib diisi')
    .max(MAX_SPACE_NAME_LENGTH, `Nama Space maksimal ${MAX_SPACE_NAME_LENGTH} karakter`),
  type: z.enum(['personal', 'couple', 'circle']),
  themeId: z.enum(['terracotta', 'pine', 'cobalt', 'ochre']),
});

export const createPapSchema = z.object({
  spaceId: z.string().min(1),
  caption: z
    .string()
    .trim()
    .max(MAX_CAPTION_LENGTH, `Catatan maksimal ${MAX_CAPTION_LENGTH} karakter`),
  special: z.boolean(),
});

export const createDateSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Judul tanggal penting wajib diisi')
    .max(MAX_DATE_TITLE_LENGTH, `Judul maksimal ${MAX_DATE_TITLE_LENGTH} karakter`),
  dateIso: z
    .string()
    .refine((val) => parseIsoDate(val) !== null, 'Format tanggal harus valid (YYYY-MM-DD)'),
  category: z.enum(['Trip', 'Anniversary', 'Ulang Tahun', 'Inside Joke', 'Keluarga']),
});

export const createCommentSchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, 'Komentar tidak boleh kosong')
    .max(MAX_COMMENT_LENGTH, `Komentar maksimal ${MAX_COMMENT_LENGTH} karakter`),
});
