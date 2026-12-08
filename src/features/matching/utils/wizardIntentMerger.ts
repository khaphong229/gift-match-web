import type { GigiAiIntentResult, MatchingCriteria, WizardStep } from '../types';
import { extractCleanOccasionInput, inferLocalOccasionSlug } from './wizardOfflineParser';
import type { parseGiftQuery } from './wizardOfflineParser';

const PLACEHOLDER_CRITERIA_TEXTS = new Set([
  'chưa xác định',
  'chưa rõ',
  'chưa chọn',
  'không rõ',
  'không xác định',
  'unknown',
  'null',
  'none',
  'n/a',
  'người nhận',
]);

const isPlaceholderCriteriaText = (value?: string): boolean => {
  if (!value) {
    return false;
  }
  return PLACEHOLDER_CRITERIA_TEXTS.has(value.trim().toLowerCase());
};

const pickNonEmptyText = <T extends string | undefined>(
  primary: string | undefined,
  fallback: T,
): string | T => (primary && primary.length > 0 ? primary : fallback);

const resolveGenderFromText = (
  text: string,
  extractedGender: MatchingCriteria['gender'],
  fallbackGender: MatchingCriteria['gender'],
): MatchingCriteria['gender'] => {
  if (extractedGender) {
    return extractedGender;
  }
  if (/\b(nữ|bạn gái|cô|chị|mẹ|vợ|bà xã)\b/iu.test(text)) {
    return 'female';
  }
  if (/\b(nam|bạn trai|anh|bố|ba|chồng|ông xã)\b/iu.test(text)) {
    return 'male';
  }
  return fallbackGender;
};

const resolveMergedInterests = (
  relChanged: boolean,
  baseInterests: string[],
  combinedInterests: string[],
  removeInterests?: string[],
): string[] => {
  let merged = relChanged ? [] : baseInterests;
  if (combinedInterests.length > 0) {
    merged = [...new Set([...baseInterests, ...combinedInterests])];
  }
  if (!removeInterests || removeInterests.length === 0) {
    return merged;
  }
  const removedSet = new Set(removeInterests.map((item) => item.trim().toLowerCase()));
  return merged.filter((item) => !removedSet.has(item.trim().toLowerCase()));
};

const resolveMergedNotes = (
  relChanged: boolean,
  existingNotes?: string,
  contextSummary?: string,
): string | undefined => {
  const base = relChanged ? undefined : existingNotes;
  const cleanSummary =
    contextSummary && !isPlaceholderCriteriaText(contextSummary)
      ? contextSummary.trim()
      : undefined;
  if (!cleanSummary) {
    return base;
  }
  if (!base) {
    return cleanSummary;
  }
  return base.toLowerCase().includes(cleanSummary.toLowerCase())
    ? base
    : `${base}. ${cleanSummary}`;
};

const resolveMergedRecipientName = (
  targetRecipientName: string | undefined,
  relChanged: boolean,
  currentName: string,
): string => {
  if (targetRecipientName) {
    return targetRecipientName;
  }
  return relChanged ? 'Người nhận' : currentName || 'Người nhận';
};

const checkWantsInstantResults = (text: string): boolean =>
  /\b(gợi ý luôn|chọn luôn|xem luôn|xem ngay|kết quả|tìm luôn|gợi ý ngay)\b/iu.test(text);

const resolveMergedMeanings = (
  baseMeanings: string[],
  extractedMeanings: string[] | undefined,
  localMeanings: string[],
): string[] => {
  const combined = [...new Set([...(extractedMeanings ?? []), ...localMeanings])];
  return combined.length > 0 ? [...new Set([...baseMeanings, ...combined])] : baseMeanings;
};

const resolveTargetStage = (
  text: string,
  extractedStage: MatchingCriteria['relationshipStage'],
  fallbackStage: MatchingCriteria['relationshipStage'],
): MatchingCriteria['relationshipStage'] => {
  if (extractedStage) {
    return extractedStage;
  }
  return /mới quen|mới yêu|mới hẹn hò|mới tìm hiểu|vừa quen/iu.test(text)
    ? 'new_dating'
    : fallbackStage;
};

const resolveMergedAvoidNotes = (
  relChanged: boolean,
  existingNotes?: string,
  extractedNotes?: string,
): string | undefined => {
  const base = relChanged ? undefined : existingNotes;
  if (!extractedNotes) {
    return base;
  }
  if (!base) {
    return extractedNotes;
  }
  return base.toLowerCase().includes(extractedNotes.toLowerCase())
    ? base
    : `${base}, ${extractedNotes}`;
};

const isClosenessValue = (v?: string): v is NonNullable<MatchingCriteria['closeness']> =>
  v === 'formal' || v === 'casual' || v === 'close';

const isGiftStyleValue = (v?: string): v is NonNullable<MatchingCriteria['giftStyle']> =>
  v === 'practical' || v === 'sentimental' || v === 'self_care' || v === 'luxury';

const resolveExtractedMergeInputs = (
  criteria: MatchingCriteria,
  extracted: GigiAiIntentResult['extractedCriteria'],
  localParsed: ReturnType<typeof parseGiftQuery>,
) => {
  const rawTargetRel = extracted.relationship ?? localParsed.relationship;
  const targetRel =
    criteria.relationship && criteria.relationship !== 'other' && rawTargetRel === 'other'
      ? undefined
      : rawTargetRel;
  const cleanExtractedName =
    criteria.recipientName && isPlaceholderCriteriaText(extracted.recipientName)
      ? undefined
      : extracted.recipientName;
  const cleanExtractedOccasion = isPlaceholderCriteriaText(extracted.occasion)
    ? undefined
    : extracted.occasion;

  return {
    targetRel,
    targetRecipientName: cleanExtractedName ?? localParsed.recipientName,
    targetOccasion: pickNonEmptyText(cleanExtractedOccasion, localParsed.occasion),
    targetOccasionSlug: pickNonEmptyText(extracted.occasionSlug, localParsed.occasionSlug),
    targetBudgetMin: extracted.budgetMin ?? localParsed.budgetMin,
    targetBudgetMax: extracted.budgetMax ?? localParsed.budgetMax,
  };
};

const resolveNextWizardStep = (
  merged: MatchingCriteria,
  aiNextStep?: WizardStep,
): Exclude<WizardStep, 'results'> => {
  if (!merged.relationship) {
    return 'recipient';
  }
  if (aiNextStep === 'occasion' || aiNextStep === 'budget' || aiNextStep === 'interests') {
    return aiNextStep;
  }
  if (!merged.occasion) {
    return 'occasion';
  }
  if (merged.budgetMax < 50_000) {
    return 'budget';
  }
  return 'interests';
};

export const isLlmIntentSource = (source: GigiAiIntentResult['source']): boolean =>
  source === 'gemini' || source === 'groq' || source === 'cache';

export const buildMergedCriteriaFromIntent = (
  text: string,
  criteria: MatchingCriteria,
  extracted: GigiAiIntentResult['extractedCriteria'],
  localParsed: ReturnType<typeof parseGiftQuery>,
): {
  mergedCriteria: MatchingCriteria;
  wantsInstantResults: boolean;
} => {
  const {
    targetRel,
    targetRecipientName,
    targetOccasion,
    targetOccasionSlug,
    targetBudgetMin,
    targetBudgetMax,
  } = resolveExtractedMergeInputs(criteria, extracted, localParsed);
  const targetStage = resolveTargetStage(
    text,
    extracted.relationshipStage,
    criteria.relationshipStage,
  );
  const combinedInterests = [
    ...new Set([...(extracted.interests ?? []), ...localParsed.interests]),
  ];

  const relChanged = Boolean(targetRel && targetRel !== criteria.relationship);
  const finalRel = targetRel ?? criteria.relationship;
  const finalOccasion = pickNonEmptyText(targetOccasion, criteria.occasion);
  const occasionChanged = Boolean(targetOccasion && targetOccasion !== criteria.occasion);
  const finalOccasionSlug =
    targetOccasionSlug ?? (occasionChanged ? undefined : criteria.occasionSlug);

  const mergedCriteria: MatchingCriteria = {
    ...criteria,
    recipientId: relChanged ? undefined : (extracted.recipientId ?? criteria.recipientId),
    relationship: finalRel,
    recipientName: resolveMergedRecipientName(
      targetRecipientName,
      relChanged,
      criteria.recipientName,
    ),
    occasion: finalOccasion,
    ...(finalOccasionSlug ? { occasionSlug: finalOccasionSlug } : {}),
    budgetMin: targetBudgetMin ?? criteria.budgetMin,
    budgetMax: targetBudgetMax ?? criteria.budgetMax,
    interests: resolveMergedInterests(
      relChanged,
      relChanged ? [] : criteria.interests,
      combinedInterests,
      extracted.removeInterests,
    ),
    meanings: resolveMergedMeanings(
      relChanged ? [] : criteria.meanings,
      extracted.meanings,
      localParsed.meanings,
    ),
    gender: resolveGenderFromText(text, extracted.gender, criteria.gender),
    relationshipStage: targetStage,
    understandingLevel: targetStage === 'new_dating' ? 'new' : criteria.understandingLevel,
    avoidNotes: resolveMergedAvoidNotes(relChanged, criteria.avoidNotes, extracted.avoidNotes),
    notes: resolveMergedNotes(relChanged, criteria.notes, extracted.contextSummary),
    ...(isClosenessValue(extracted.closeness) ? { closeness: extracted.closeness } : {}),
    ...(isGiftStyleValue(extracted.giftStyle) ? { giftStyle: extracted.giftStyle } : {}),
    ...(localParsed.tone ? { tone: localParsed.tone } : {}),
  };

  return {
    mergedCriteria,
    wantsInstantResults: checkWantsInstantResults(text),
  };
};

export const buildFallbackChatResponse = (params: {
  text: string;
  currentStep: WizardStep;
  mergedCriteria: MatchingCriteria;
  aiResult: GigiAiIntentResult;
}): {
  criteriaToSave: MatchingCriteria;
  replyText: string;
  nextStep: Exclude<WizardStep, 'results'>;
} => {
  const { text, currentStep, mergedCriteria, aiResult } = params;
  const extracted = aiResult.extractedCriteria;
  const recipientLabel = mergedCriteria.recipientName || 'người nhận';

  if (
    !isLlmIntentSource(aiResult.source) &&
    currentStep === 'occasion' &&
    !mergedCriteria.occasion
  ) {
    const cleanOcc = extractCleanOccasionInput(text);
    if (cleanOcc) {
      const updated: MatchingCriteria = {
        ...mergedCriteria,
        occasion: cleanOcc,
        occasionSlug: inferLocalOccasionSlug(cleanOcc),
      };
      return {
        criteriaToSave: updated,
        replyText:
          aiResult.replyMessage ??
          `GiGi hiểu rồi! Chọn quà cho ${recipientLabel} dịp "${cleanOcc}" thì mình ưu tiên món tinh tế và hợp gu của người nhận. Bạn dự định ngân sách khoảng bao nhiêu nhé?`,
        nextStep: 'budget',
      };
    }
  }

  const nextStep = resolveNextWizardStep(mergedCriteria, aiResult.nextStep);
  if (aiResult.replyMessage) {
    return { criteriaToSave: mergedCriteria, replyText: aiResult.replyMessage, nextStep };
  }

  if (nextStep === 'budget') {
    const occText = mergedCriteria.occasion ? ` cho dịp ${mergedCriteria.occasion}` : '';
    const advicePrefix = extracted.greetingAdvice ? `${extracted.greetingAdvice}\n\n` : '';
    return {
      criteriaToSave: mergedCriteria,
      replyText: `${advicePrefix}Bạn dự định chi khoảng ngân sách bao nhiêu cho món quà tặng ${recipientLabel}${occText} nhé?`,
      nextStep,
    };
  }

  if (nextStep === 'occasion') {
    return {
      criteriaToSave: mergedCriteria,
      replyText: `GiGi đang giữ hồ sơ ${recipientLabel}. Bạn muốn tặng quà vào dịp nào hay hoàn cảnh gì (hoặc chọn "Tặng bất ngờ" nếu chưa tới dịp lễ) để GiGi tư vấn chuẩn hơn nhé?`,
      nextStep,
    };
  }

  if (nextStep === 'recipient') {
    return {
      criteriaToSave: mergedCriteria,
      replyText:
        'Dạ GiGi đã lắng nghe! Bạn đang muốn tìm quà cho ai thế ạ? (Chọn người nhận bên dưới hoặc gõ tự nhiên như "tặng bạn gái", "quà cho mẹ"...) 🎁',
      nextStep,
    };
  }

  return {
    criteriaToSave: mergedCriteria,
    replyText: `${recipientLabel} có sở thích gì đặc biệt (hoặc món gì cần tránh) không? Bạn có thể chọn nhanh bên dưới, nhắn tự nhiên hoặc bấm "Gợi ý quà ngay" nhé!`,
    nextStep,
  };
};

export const checkIsFinishingInterestsStep = (
  step: WizardStep,
  merged: MatchingCriteria,
  text: string,
): boolean =>
  step === 'interests' &&
  Boolean(merged.relationship && merged.budgetMax >= 50_000) &&
  (merged.interests.length > 0 ||
    Boolean(merged.avoidNotes) ||
    /không có|không rõ|bỏ qua|tùy|sao cũng được|gì cũng được|xong|ok/iu.test(text));

export const checkIsDirectRecipientNameInput = (
  step: WizardStep,
  merged: MatchingCriteria,
  text: string,
): boolean =>
  step === 'recipient' &&
  !merged.relationship &&
  text.trim().split(/\s+/u).length <= 2 &&
  !/\b(tôi|mình|muốn|tìm|quà|cho|tặng|đang|nhờ|cần)\b/iu.test(text);
