import { describe, expect, it } from 'vitest';
import { builtInEventTypes, findMatchingEventType, getEventTypeOptions } from './eventTypes';

describe('event type lookup', () => {
  it('resolves an unaccented custom query to the existing built-in type', () => {
    expect(findMatchingEventType('sinh nhat', builtInEventTypes)).toStrictEqual({
      id: 'BIRTHDAY',
      label: 'Sinh nhật',
    });
  });

  it('matches names without case or accent differences', () => {
    expect(findMatchingEventType('KY NIEM', builtInEventTypes)?.id).toBe('ANNIVERSARY');
  });

  it('prefers the exact existing database value when it uses a built-in label', () => {
    const options = getEventTypeOptions(['BIRTHDAY', 'Sinh nhật']);

    expect(findMatchingEventType('sinh nhat', options)?.id).toBe('Sinh nhật');
  });

  it('does not match partial or empty input as an existing type', () => {
    expect(findMatchingEventType('sinh', builtInEventTypes)).toBeNull();
    expect(findMatchingEventType('  ', builtInEventTypes)).toBeNull();
  });
});
