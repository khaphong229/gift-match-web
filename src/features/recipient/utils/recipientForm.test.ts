import { describe, expect, it } from 'vitest';
import type { RecipientFormValues } from '@/validations/RecipientValidation';
import { buildBirthdayEventPayload, buildCreateRecipientPayload } from './recipientForm';

const values: RecipientFormValues = {
  name: 'Chị Lan',
  birthday: '1990-12-07',
  calendarType: 'SOLAR',
  relationship: 'boss',
  gender: 'female',
  ageGroup: '26_40',
  interestSlugs: ['tra'],
  avoidSlugs: ['ruou'],
  notes: '',
};

describe(buildCreateRecipientPayload, () => {
  it('maps a preset relationship to its category and keeps the solar birthday', () => {
    expect(buildCreateRecipientPayload(values)).toStrictEqual({
      name: 'Chị Lan',
      relationship: 'colleague',
      relationshipCode: 'boss',
      gender: 'female',
      ageGroup: '26_40',
      interestSlugs: ['tra'],
      avoidSlugs: ['ruou'],
      birthday: '1990-12-07',
    });
  });

  it('sends a custom relationship and leaves out a lunar birthday', () => {
    expect(
      buildCreateRecipientPayload({ ...values, relationship: 'Hàng xóm', calendarType: 'LUNAR' }),
    ).toMatchObject({ relationship: 'other', customRelationship: 'Hàng xóm' });
    expect(buildCreateRecipientPayload({ ...values, calendarType: 'LUNAR' })).not.toHaveProperty(
      'birthday',
    );
  });
});

describe(buildBirthdayEventPayload, () => {
  it('creates a yearly birthday event reminding 7, 3 and 1 days before', () => {
    expect(
      buildBirthdayEventPayload({
        values: { ...values, calendarType: 'LUNAR' },
        userId: 5,
        recipientId: 9,
      }),
    ).toMatchObject({
      userId: 5,
      recipientId: 9,
      recipientRelationship: 'Sếp',
      title: 'Sinh nhật Chị Lan',
      eventType: 'BIRTHDAY',
      calendarType: 'LUNAR',
      eventDay: 7,
      eventMonth: 12,
      eventYear: 1990,
      repeatYearly: true,
      remindDaysBefore: [7, 3, 1],
    });
  });

  it('returns null without a birthday', () => {
    expect(
      buildBirthdayEventPayload({ values: { ...values, birthday: '' }, userId: 5, recipientId: 9 }),
    ).toBeNull();
  });
});
