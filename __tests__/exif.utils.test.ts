import { extractExifCoordinates, extractExifDateKey } from '@/utils/exif.utils';

describe('exif.utils', () => {
  test('extracts ISO date key from EXIF DateTimeOriginal', () => {
    expect(extractExifDateKey({ DateTimeOriginal: '2025:08:17 14:32:10' })).toBe('2025-08-17');
    expect(extractExifDateKey({ DateTime: '2026-01-05T09:00:00' })).toBe('2026-01-05');
    expect(extractExifDateKey({ DateTimeOriginal: 'invalid' })).toBeNull();
    expect(extractExifDateKey(null)).toBeNull();
  });

  test('extracts coordinates and applies South/West hemisphere sign inversion', () => {
    expect(
      extractExifCoordinates({
        GPSLatitude: 6.2088,
        GPSLatitudeRef: 'S',
        GPSLongitude: 106.8456,
        GPSLongitudeRef: 'E',
      })
    ).toEqual({ latitude: -6.2088, longitude: 106.8456 });

    const dms = extractExifCoordinates({
      GPSLatitude: [37, 46, 29.76],
      GPSLatitudeRef: 'N',
      GPSLongitude: [122, 25, 9.84],
      GPSLongitudeRef: 'W',
    });
    expect(dms?.latitude).toBeCloseTo(37.7749, 3);
    expect(dms?.longitude).toBeCloseTo(-122.4194, 3);

    expect(extractExifCoordinates({ GPSLatitude: 0, GPSLongitude: 0 })).toBeNull();
  });
});
