function toIsoDateKey(year: number, month: number, day: number): string | null {
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day) ||
    year < 1970 ||
    year > 2100 ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31
  ) {
    return null;
  }
  const mm = String(month).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return `${year}-${mm}-${dd}`;
}

export function extractExifDateKey(exif?: Record<string, unknown> | null): string | null {
  if (!exif) return null;
  const candidates = [exif.DateTimeOriginal, exif.DateTimeDigitized, exif.DateTime];

  for (const raw of candidates) {
    if (typeof raw !== 'string') continue;
    const match = raw.trim().match(/^(\d{4})[:\-](\d{2})[:\-](\d{2})/);
    if (!match) continue;
    const iso = toIsoDateKey(Number(match[1]), Number(match[2]), Number(match[3]));
    if (iso) return iso;
  }
  return null;
}

function parseCoordinateValue(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === 'string') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  if (Array.isArray(value) && value.length >= 3) {
    const deg = Number(value[0]);
    const min = Number(value[1]);
    const sec = Number(value[2]);
    if ([deg, min, sec].every((n) => Number.isFinite(n))) {
      const sign = deg < 0 ? -1 : 1;
      return sign * (Math.abs(deg) + min / 60 + sec / 3600);
    }
  }
  return null;
}

export function extractExifCoordinates(
  exif?: Record<string, unknown> | null
): { latitude: number; longitude: number } | null {
  if (!exif) return null;
  let lat = parseCoordinateValue(exif.GPSLatitude);
  let lng = parseCoordinateValue(exif.GPSLongitude);

  if (lat === null || lng === null) return null;
  if (lat === 0 && lng === 0) return null;

  const latRef = typeof exif.GPSLatitudeRef === 'string' ? exif.GPSLatitudeRef.toUpperCase() : '';
  const lngRef = typeof exif.GPSLongitudeRef === 'string' ? exif.GPSLongitudeRef.toUpperCase() : '';

  if (latRef === 'S' && lat > 0) lat = -lat;
  if (lngRef === 'W' && lng > 0) lng = -lng;

  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  return { latitude: lat, longitude: lng };
}
