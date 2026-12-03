import { generateUuid } from '@/utils/id.utils';

describe('id.utils', () => {
  test('generateUuid produces valid RFC 4122 v4 UUIDs without collisions', () => {
    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    const seen = new Set<string>();
    for (let i = 0; i < 100; i += 1) {
      const id = generateUuid();
      expect(id).toMatch(uuidRegex);
      expect(seen.has(id)).toBe(false);
      seen.add(id);
    }
  });
});

