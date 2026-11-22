import { normalizeSearchText } from '@/utils/normalizeSearchText';

export type EventTypeOption = {
  id: string;
  label: string;
};

export const builtInEventTypes: EventTypeOption[] = [
  { id: 'BIRTHDAY', label: 'Sinh nhật' },
  { id: 'ANNIVERSARY', label: 'Kỷ niệm' },
  { id: 'WORK_ANNIVERSARY', label: 'Kỷ niệm năm làm việc' },
  { id: 'HOLIDAY', label: 'Ngày lễ' },
];

export const findMatchingEventType = (value: string, options: EventTypeOption[]) => {
  const normalizedValue = normalizeSearchText(value);
  if (!normalizedValue) {
    return null;
  }

  return (
    options.find(
      (option) =>
        normalizeSearchText(option.id) === normalizedValue ||
        normalizeSearchText(option.label) === normalizedValue,
    ) ?? null
  );
};

export const getEventTypeOptions = (savedValues: string[]): EventTypeOption[] => {
  const savedOptions = [
    ...new Map(
      savedValues
        .map((value) => value.trim())
        .filter((value) => value && normalizeSearchText(value) !== 'other')
        .map((value) => [normalizeSearchText(value), { id: value, label: value }]),
    ).values(),
  ];
  const savedAliases = savedOptions.filter((option) => {
    const builtIn = findMatchingEventType(option.id, builtInEventTypes);
    return !builtIn || normalizeSearchText(option.id) !== normalizeSearchText(builtIn.id);
  });
  const savedAliasLabels = new Set(savedAliases.map((option) => normalizeSearchText(option.label)));
  const defaults = builtInEventTypes.filter(
    (option) => !savedAliasLabels.has(normalizeSearchText(option.label)),
  );

  return [...defaults, ...savedAliases];
};
