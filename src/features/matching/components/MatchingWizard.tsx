/**
 * Component MatchingWizard: Luồng Trợ Lý AI GiGi Tìm Quà Tương Tác Thật Sự.
 *
 * Điều phối hội thoại đa bước (Ai -> Dịp -> Ngân sách -> Sở thích/Ý nghĩa),
 * tích hợp parser LLM-First và đồng bộ thời gian thực với Sidebar hồ sơ.
 */

'use client';

import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRightIcon, RefreshIcon } from '@/components/icons';
import { Button, toast } from '@/components/ui';
import { recipientApi } from '@/features/recipient/services/recipientApi';
import { fetchRecipients } from '@/features/recipient/slices/recipientSlice';
import type { Recipient } from '@/features/recipient/types';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import {
  buildRecipientWizardGreeting,
  filterPillClass,
  getAdviceForRelationship,
  getChatInputPlaceholder,
  QUICK_PROMPTS,
} from '../constants/wizardOptions';
import type { budgetPresets, relationshipOptions } from '../constants/wizardOptions';
import { useMatchingWizardOptions } from '../hooks/useMatchingWizardOptions';
import type { WizardOccasionOption } from '../hooks/useMatchingWizardOptions';
import { matchingApi } from '../services/matchingApi';
import {
  fetchRecommendations,
  resetChatSession,
  setActiveStep,
  setBudgetRange,
  setChatMessages,
  setCriteria,
  setSelectedProduct,
  setWizardStep,
  toggleInterest,
  toggleMeaning,
  toggleWishlistProduct,
} from '../slices/matchingSlice';
import type { GigiAiIntentResult, MatchingCriteria, WizardChatMessage, WizardStep } from '../types';
import { buildCriteriaFromRecipient } from '../utils/recipientCriteria';
import {
  buildFallbackChatResponse,
  buildMergedCriteriaFromIntent,
  checkIsDirectRecipientNameInput,
  checkIsFinishingInterestsStep,
  isLlmIntentSource,
} from '../utils/wizardIntentMerger';
import {
  EMPTY_PARSED_QUERY,
  parseGiftQuery,
  resolveFreeTextBudget,
} from '../utils/wizardOfflineParser';
import { MatchingProductDetailModal } from './MatchingProductDetailModal';
import { QuickCreateRecipientModal } from './wizard/QuickCreateRecipientModal';
import { WizardChatMessageItem } from './wizard/WizardChatMessageItem';
import { WizardSummarySidebar } from './wizard/WizardSummarySidebar';

let messageSequence = 0;
const nextMessageId = (prefix: string): string => {
  messageSequence += 1;
  return `${prefix}-${messageSequence}`;
};

const ignorePromise = (_promise: Promise<unknown>): void => {
  // Fire-and-forget wrapper for already try/catch-guarded async thunks
};

export const MatchingWizard = () => {
  const dispatch = useAppDispatch();
  const criteria = useAppSelector((state) => state.matching.criteria);
  const messages = useAppSelector((state) => state.matching.chatMessages);
  const currentStep = useAppSelector((state) => state.matching.wizardStep);
  const understandingPercent = useAppSelector((state) => state.matching.understandingPercent);
  const products = useAppSelector((state) => state.matching.products);
  const sessionId = useAppSelector((state) => state.matching.sessionId);
  const selectedProduct = useAppSelector((state) => state.matching.selectedProduct);
  const savedRecipients = useAppSelector((state) => state.recipient.items);
  const wizardOptions = useMatchingWizardOptions();

  const [inputAnswer, setInputAnswer] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isCreateRecipientOpen, setIsCreateRecipientOpen] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  const router = useRouter();
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get('q');
  const initialRecipientId = searchParams.get('recipientId');
  const hasTriggeredQueryRef = useRef(false);
  const savedRecipientsRef = useRef(savedRecipients);
  const criteriaRef = useRef(criteria);
  const messagesRef = useRef(messages);
  const lastLoadedRecipientIdRef = useRef<string | null>(null);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  const setMessages = useCallback(
    (updater: WizardChatMessage[] | ((prev: WizardChatMessage[]) => WizardChatMessage[])) => {
      const next = typeof updater === 'function' ? updater(messagesRef.current) : updater;
      messagesRef.current = next;
      dispatch(setChatMessages(next));
    },
    [dispatch],
  );

  const setCurrentStep = useCallback(
    (step: WizardStep) => {
      dispatch(setWizardStep(step));
    },
    [dispatch],
  );

  useEffect(() => {
    savedRecipientsRef.current = savedRecipients;
    criteriaRef.current = criteria;
  }, [savedRecipients, criteria]);

  useEffect(() => {
    ignorePromise(dispatch(fetchRecipients()));
  }, [dispatch]);

  useEffect(() => {
    let isCancelled = false;

    if (!initialRecipientId) {
      lastLoadedRecipientIdRef.current = null;
    } else if (lastLoadedRecipientIdRef.current !== initialRecipientId) {
      lastLoadedRecipientIdRef.current = initialRecipientId;

      const existing = criteriaRef.current;
      if (
        existing.recipientId === Number(initialRecipientId) &&
        (Boolean(existing.occasion) || existing.budgetMax > 0)
      ) {
        const resumeStep = existing.occasion ? 'budget' : 'occasion';
        setMessages([
          {
            id: nextMessageId('bot'),
            sender: 'gigi',
            text: `GiGi đang giữ thông tin của ${existing.recipientName || 'người nhận'}. Bạn muốn điều chỉnh lại dịp tặng hay khoảng ngân sách nào?`,
            step: resumeStep,
          },
        ]);
        setCurrentStep(resumeStep);
      } else {
        const loadRecipientProfile = async () => {
          try {
            const cached = savedRecipientsRef.current.find(
              (item) => item.id === initialRecipientId,
            );
            const recipient = cached ?? (await recipientApi.getById(initialRecipientId));
            if (isCancelled) {
              return;
            }
            const nextCriteria = buildCriteriaFromRecipient(recipient);
            dispatch(setCriteria(nextCriteria));
            setMessages([
              {
                id: nextMessageId('bot'),
                sender: 'gigi',
                text: buildRecipientWizardGreeting(recipient.name, nextCriteria.interests.length),
                step: 'occasion',
              },
            ]);
            setCurrentStep('occasion');
          } catch {
            if (!isCancelled) {
              toast.error('Không tìm thấy hồ sơ người nhận');
              setCurrentStep('recipient');
            }
          }
        };

        void loadRecipientProfile();
      }
    }

    return () => {
      isCancelled = true;
    };
  }, [dispatch, initialRecipientId, setCurrentStep, setMessages]);

  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTo({
        top: chatContainerRef.current.scrollHeight,
        behavior: 'smooth',
      });
    }
  }, [messages]);

  const triggerMatchingRecommendations = async (
    criteriaToUse: MatchingCriteria,
    customAdvice?: string,
  ) => {
    const userChatSummary = messages
      .filter((m) => m.sender === 'user' && m.text.trim().length > 0)
      .slice(-4)
      .map((m) => m.text.trim())
      .join(' | ');
    const enrichedCriteria: MatchingCriteria =
      userChatSummary && !criteriaToUse.conversationSummary
        ? { ...criteriaToUse, conversationSummary: userChatSummary }
        : criteriaToUse;

    setIsTyping(true);
    try {
      const resultAction = await dispatch(fetchRecommendations(enrichedCriteria));
      setIsTyping(false);

      if (resultAction.type === fetchRecommendations.fulfilled.type) {
        const advice =
          customAdvice ??
          getAdviceForRelationship(criteriaToUse.relationship, criteriaToUse.recipientName);
        const recipientLabel = criteriaToUse.recipientName || 'người nhận';

        const botMsg: WizardChatMessage = {
          id: nextMessageId('msg'),
          sender: 'gigi',
          text: `Tuyệt vời! Dựa trên tiêu chí cho ${recipientLabel} vào dịp ${criteriaToUse.occasion || 'tặng quà'} (ngân sách ${criteriaToUse.budgetMin.toLocaleString('vi-VN')}đ – ${criteriaToUse.budgetMax.toLocaleString('vi-VN')}đ), GiGi đã chọn lọc được 3 phương án quà tặng tối ưu theo tâm lý học. Đang mở bảng kết quả chi tiết cho bạn... 🎁✨`,
          step: 'results',
          advice,
        };

        setMessages((prev) => [...prev, botMsg]);
        setCurrentStep('results');

        setTimeout(() => {
          dispatch(setActiveStep('results'));
        }, 750);
      } else {
        const errorDetail =
          typeof resultAction.payload === 'string' && resultAction.payload.trim().length > 0
            ? ` (${resultAction.payload.trim()})`
            : '';
        setMessages((prev) => [
          ...prev,
          {
            id: nextMessageId('msg'),
            sender: 'gigi',
            text: `Rất tiếc, đã có lỗi khi tìm quà${errorDetail}. Bạn vui lòng thử lại nhé!`,
            step: 'results',
          },
        ]);
      }
    } catch {
      setIsTyping(false);
    }
  };

  const handleSelectRecipient = (opt: (typeof relationshipOptions)[number]) => {
    const defaultMeaningsForRel: Record<string, string[]> = {
      lover: ['Yêu thương & Gắn kết'],
      mother: ['Sức khỏe & Dồi dào', 'Biết ơn & Trân quý'],
      father: ['Sức khỏe & Dồi dào', 'Biết ơn & Trân quý'],
      parent: ['Sức khỏe & Dồi dào', 'Biết ơn & Trân quý'],
      friend: ['Chúc mừng & Khởi sắc'],
      colleague: ['Chúc mừng & Khởi sắc', 'Thăng tiến & Thành công'],
      boss: ['Thăng tiến & Thành công', 'Biết ơn & Trân quý'],
      partner: ['Thăng tiến & Thành công', 'Biết ơn & Trân quý'],
      child: ['Yêu thương & Gắn kết'],
      teacher: ['Biết ơn & Trân quý'],
      other: [],
    };

    const newCriteria: MatchingCriteria = {
      ...criteria,
      recipientId: undefined,
      relationship: opt.value,
      recipientName: opt.label,
      interests: [],
      meanings: defaultMeaningsForRel[opt.value] ?? [],
    };
    dispatch(setCriteria(newCriteria));

    setMessages((prev) => [
      ...prev,
      { id: nextMessageId('usr'), sender: 'user', text: `Tôi muốn tìm quà cho ${opt.label}` },
    ]);
    setIsTyping(true);

    setTimeout(() => {
      setIsTyping(false);
      setMessages((prev) => [
        ...prev,
        {
          id: nextMessageId('bot'),
          sender: 'gigi',
          text: `Tuyệt vời! Bạn muốn tặng ${opt.label} vào dịp đặc biệt nào?`,
          step: 'occasion',
        },
      ]);
      setCurrentStep('occasion');
    }, 350);
  };

  const handleSelectSavedRecipient = (recipient: Recipient) => {
    const newCriteria = buildCriteriaFromRecipient(recipient, criteria);
    dispatch(setCriteria(newCriteria));

    setMessages((prev) => [
      ...prev,
      { id: nextMessageId('usr'), sender: 'user', text: `Chọn hồ sơ ${recipient.name}` },
    ]);
    setIsTyping(true);

    setTimeout(() => {
      setIsTyping(false);
      const interestNote =
        recipient.interestSlugs && recipient.interestSlugs.length > 0
          ? ` GiGi đã đồng bộ ${recipient.interestSlugs.length} sở thích từ hồ sơ này.`
          : '';
      setMessages((prev) => [
        ...prev,
        {
          id: nextMessageId('bot'),
          sender: 'gigi',
          text: `Tuyệt vời!${interestNote} Bạn muốn tặng quà cho ${recipient.name} vào dịp nào?`,
          step: 'occasion',
        },
      ]);
      setCurrentStep('occasion');
    }, 350);
  };

  const handleSelectOccasion = (occ: WizardOccasionOption) => {
    dispatch(setCriteria({ ...criteria, occasion: occ.label, occasionSlug: occ.slug }));
    setMessages((prev) => [
      ...prev,
      { id: nextMessageId('usr'), sender: 'user', text: `Dịp ${occ.label}` },
    ]);
    setIsTyping(true);

    setTimeout(() => {
      setIsTyping(false);
      setMessages((prev) => [
        ...prev,
        {
          id: nextMessageId('bot'),
          sender: 'gigi',
          text: 'Khoảng ngân sách dự kiến của bạn là bao nhiêu cho món quà này?',
          step: 'budget',
        },
      ]);
      setCurrentStep('budget');
    }, 350);
  };

  const handleSelectBudget = (preset: (typeof budgetPresets)[number]) => {
    const newCriteria: MatchingCriteria = {
      ...criteria,
      budgetMin: preset.min,
      budgetMax: preset.max,
    };
    dispatch(setCriteria(newCriteria));
    dispatch(setBudgetRange({ min: preset.min, max: preset.max }));

    setMessages((prev) => [
      ...prev,
      { id: nextMessageId('usr'), sender: 'user', text: `Tầm giá: ${preset.label}` },
    ]);

    if (newCriteria.interests && newCriteria.interests.length > 0) {
      ignorePromise(triggerMatchingRecommendations(newCriteria));
      return;
    }

    setIsTyping(true);
    setTimeout(() => {
      setIsTyping(false);
      setMessages((prev) => [
        ...prev,
        {
          id: nextMessageId('bot'),
          sender: 'gigi',
          text: `${newCriteria.recipientName || 'Người nhận'} có sở thích gì đặc biệt hoặc bạn muốn gửi gắm thông điệp nào không? (Chọn bên dưới hoặc bấm Xem gợi ý ngay)`,
          step: 'interests',
        },
      ]);
      setCurrentStep('interests');
    }, 350);
  };

  const tryHandleBudgetStepFreeText = (
    text: string,
    merged: MatchingCriteria,
    wantsInstantResults: boolean,
    customAdvice?: string,
  ): boolean => {
    if (currentStep !== 'budget' || merged.budgetMax >= 50_000) {
      return false;
    }
    const parsedBudget = resolveFreeTextBudget(text);
    if (!parsedBudget) {
      return false;
    }
    const updatedCriteria: MatchingCriteria = {
      ...merged,
      budgetMin: parsedBudget.min,
      budgetMax: parsedBudget.max,
    };
    dispatch(setCriteria(updatedCriteria));
    dispatch(setBudgetRange({ min: parsedBudget.min, max: parsedBudget.max }));
    if (updatedCriteria.interests.length > 0 || wantsInstantResults) {
      ignorePromise(triggerMatchingRecommendations(updatedCriteria, customAdvice));
      return true;
    }
    const recipientLabel = updatedCriteria.recipientName || 'Người nhận';
    setMessages((prev) => [
      ...prev,
      {
        id: nextMessageId('bot'),
        sender: 'gigi',
        text: `${recipientLabel} có sở thích gì đặc biệt (hoặc món gì cần tránh) không? Bạn có thể chọn nhanh bên dưới, nhắn tự nhiên hoặc bấm "Gợi ý quà ngay" nhé!`,
        step: 'interests',
      },
    ]);
    setCurrentStep('interests');
    return true;
  };

  const handleSendMessage = async (e?: React.SyntheticEvent, manualText?: string) => {
    if (e) {
      e.preventDefault();
    }
    const text = (manualText ?? inputAnswer).trim();
    if (!text) {
      return;
    }

    if (!manualText) {
      setInputAnswer('');
    }

    const history = messages.slice(-8).map((m) => ({ sender: m.sender, text: m.text }));
    setMessages((prev) => [...prev, { id: nextMessageId('usr'), sender: 'user', text }]);
    setIsTyping(true);

    let aiResult: GigiAiIntentResult;
    try {
      aiResult = await matchingApi.parseAiIntent(text, {
        history,
        currentCriteria: criteria,
        currentStep,
      });
    } catch {
      aiResult = {
        isGiftRelated: true,
        extractedCriteria: {},
        source: 'rule_based_fallback',
      };
    }
    setIsTyping(false);

    if (!aiResult.isGiftRelated) {
      setMessages((prev) => [
        ...prev,
        {
          id: nextMessageId('bot-refusal'),
          sender: 'gigi',
          text:
            aiResult.refusalMessage ??
            'Dạ em là GiGi - chuyên gia tư vấn quà tặng của GiftMatch thôi nè! 🌸 Em chỉ có thể hỗ trợ các thông tin tìm và chọn quà tặng thôi ạ. Bạn đang cần tìm quà cho ai hay dịp nào thế ạ? 🎁',
        },
      ]);
      return;
    }

    const localParsed = isLlmIntentSource(aiResult.source)
      ? EMPTY_PARSED_QUERY
      : parseGiftQuery(text);
    const extracted = aiResult.extractedCriteria;
    const { mergedCriteria, wantsInstantResults } = buildMergedCriteriaFromIntent(
      text,
      criteria,
      extracted,
      localParsed,
    );

    if (
      tryHandleBudgetStepFreeText(
        text,
        mergedCriteria,
        wantsInstantResults,
        aiResult.replyMessage ?? extracted.greetingAdvice,
      )
    ) {
      return;
    }

    const isFinishingInterestsStep =
      !isLlmIntentSource(aiResult.source) &&
      checkIsFinishingInterestsStep(currentStep, mergedCriteria, text);

    const shouldRecommendNow =
      Boolean(mergedCriteria.relationship && mergedCriteria.budgetMax >= 50_000) &&
      (aiResult.readyToRecommend === true || wantsInstantResults || isFinishingInterestsStep);

    if (shouldRecommendNow) {
      dispatch(setCriteria(mergedCriteria));
      ignorePromise(
        triggerMatchingRecommendations(
          mergedCriteria,
          aiResult.replyMessage ?? extracted.greetingAdvice,
        ),
      );
      return;
    }

    if (checkIsDirectRecipientNameInput(currentStep, mergedCriteria, text)) {
      dispatch(setCriteria({ ...mergedCriteria, recipientName: text }));
      setMessages((prev) => [
        ...prev,
        {
          id: nextMessageId('bot'),
          sender: 'gigi',
          text: `Bạn muốn tặng ${text} vào dịp đặc biệt nào?`,
          step: 'occasion',
        },
      ]);
      setCurrentStep('occasion');
      return;
    }

    const { criteriaToSave, replyText, nextStep } = buildFallbackChatResponse({
      text,
      currentStep,
      mergedCriteria,
      aiResult,
    });
    dispatch(setCriteria(criteriaToSave));
    setMessages((prev) => [
      ...prev,
      {
        id: nextMessageId('bot'),
        sender: 'gigi',
        text: replyText,
        step: nextStep,
      },
    ]);
    setCurrentStep(nextStep);
  };

  useEffect(() => {
    if (initialQuery && !hasTriggeredQueryRef.current && messages.length <= 1) {
      hasTriggeredQueryRef.current = true;
      ignorePromise(handleSendMessage(undefined, initialQuery));
    }
  });

  const handleToggleWishlist = (productId: string, currentWishlisted?: boolean) => {
    dispatch(toggleWishlistProduct(productId));
    const target = products.find((p) => p.id === productId);
    ignorePromise(
      matchingApi.toggleWishlist(productId, !currentWishlisted, {
        productName: target?.title,
        price: target?.price,
        sessionId: sessionId ?? undefined,
        recipientId: criteria.recipientId ?? 1,
        matchScore: target?.matchScore,
      }),
    );
  };

  const handleResetChat = () => {
    lastLoadedRecipientIdRef.current = null;
    if (initialRecipientId || initialQuery) {
      router.replace('/goi-y-qua');
    }
    dispatch(resetChatSession());
  };

  const canShowResults = Boolean(criteria.relationship && criteria.budgetMax > 0);
  const lastGigiMsgId = messages.toReversed().find((m) => m.sender === 'gigi')?.id;

  return (
    <div className="flex w-full flex-col gap-6 lg:flex-row lg:items-start lg:gap-7">
      <section
        aria-label="Trò chuyện tương tác với GiGi"
        className="flex h-[calc(100dvh-132px)] max-h-[820px] min-h-[580px] min-w-0 flex-1 flex-col overflow-hidden rounded-gm-card-lg border border-gm-outline bg-gm-surface shadow-gm-card-sm"
      >
        <div className="flex items-center justify-between gap-3 border-b border-gm-outline bg-gm-surface px-5 py-3">
          <div className="flex items-center gap-3">
            <Image
              src="/assets/gigi-happy.svg"
              alt="Linh vật GiGi"
              width={36}
              height={36}
              className="h-9 w-9 shrink-0"
            />
            <h1 className="text-base leading-6 font-bold text-gm-ink">Trợ lý AI GiGi</h1>
          </div>

          <Button
            variant="ghost"
            size="sm"
            leftIcon={<RefreshIcon size={14} />}
            onClick={handleResetChat}
          >
            Tìm mới
          </Button>
        </div>

        {/* Dải tiến độ Độ thấu hiểu gọn trên mobile (sidebar nằm dưới khung chat) */}
        <div className="flex items-center justify-between gap-3 border-b border-gm-outline bg-gm-canvas/70 px-5 py-2 lg:hidden">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <span className="shrink-0 text-xs font-semibold text-gm-ink-muted">Độ thấu hiểu</span>
            <div className="h-2 min-w-16 flex-1 overflow-hidden rounded-full bg-gm-surface-muted">
              <div
                className="h-full rounded-full bg-gm-primary transition-all duration-500 ease-out"
                style={{ width: `${understandingPercent}%` }}
              />
            </div>
            <span className="shrink-0 text-xs font-bold text-gm-primary-ink tabular-nums">
              {understandingPercent}%
            </span>
          </div>
          {canShowResults && (
            <button
              type="button"
              onClick={() => {
                ignorePromise(triggerMatchingRecommendations(criteria));
              }}
              className="inline-flex h-8 shrink-0 cursor-pointer items-center rounded-full bg-gm-primary px-3 text-xs font-bold text-white transition-colors hover:bg-gm-primary-hover"
            >
              Xem gợi ý
            </button>
          )}
        </div>

        <div
          ref={chatContainerRef}
          className="flex-1 space-y-4 overflow-y-auto bg-gm-canvas px-6 py-5"
        >
          {messages.map((msg) => (
            <WizardChatMessageItem
              key={msg.id}
              msg={msg}
              currentStep={currentStep}
              lastGigiMsgId={lastGigiMsgId}
              criteria={criteria}
              savedRecipients={savedRecipients}
              occasionOptions={wizardOptions.occasions}
              interestOptions={wizardOptions.interests}
              meaningOptions={wizardOptions.meanings}
              totalProductsCount={products.length}
              onSelectProduct={(prod) => dispatch(setSelectedProduct(prod))}
              onToggleWishlist={handleToggleWishlist}
              onShowAllResults={() => dispatch(setActiveStep('results'))}
              onResetChat={handleResetChat}
              onSelectSavedRecipient={handleSelectSavedRecipient}
              onOpenCreateRecipient={() => {
                setIsCreateRecipientOpen(true);
              }}
              onSelectRecipient={handleSelectRecipient}
              onSelectOccasion={handleSelectOccasion}
              onSelectBudget={handleSelectBudget}
              onToggleInterest={(item) => dispatch(toggleInterest(item))}
              onToggleMeaning={(label) => dispatch(toggleMeaning(label))}
              onTriggerRecommendations={() => {
                ignorePromise(triggerMatchingRecommendations(criteria));
              }}
            />
          ))}

          {isTyping && (
            <div className="inline-flex items-center gap-2 rounded-[16px] border border-gm-outline bg-gm-surface px-4 py-3">
              <span className="h-2 w-2 animate-bounce rounded-full bg-gm-primary" />
              <span className="h-2 w-2 animate-bounce rounded-full bg-gm-primary [animation-delay:0.2s]" />
              <span className="h-2 w-2 animate-bounce rounded-full bg-gm-primary [animation-delay:0.4s]" />
              <span className="ml-1 text-xs font-medium text-gm-ink-muted">GiGi đang xử lý...</span>
            </div>
          )}

          <div ref={chatEndRef} />
        </div>

        <div className="flex flex-col gap-2.5 border-t border-gm-outline bg-gm-surface px-5 pt-3.5 pb-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-gm-ink-muted">Gợi ý mẫu:</span>
            {QUICK_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={async () => {
                  await handleSendMessage(undefined, prompt);
                }}
                className={filterPillClass(false)}
              >
                <span>{prompt}</span>
              </button>
            ))}
          </div>

          <form
            onSubmit={handleSendMessage}
            className="flex items-center gap-2 rounded-full border border-gm-outline bg-gm-surface py-[6px] pr-[6px] pl-[18px] transition-all focus-within:border-gm-primary focus-within:ring-2 focus-within:ring-gm-primary/15"
          >
            <input
              type="text"
              value={inputAnswer}
              onChange={(e) => {
                setInputAnswer(e.target.value);
              }}
              placeholder={getChatInputPlaceholder(currentStep)}
              className="min-h-10 min-w-0 flex-1 bg-transparent text-base text-gm-ink placeholder:text-gm-ink-muted focus:outline-hidden sm:min-h-0 sm:text-sm"
            />
            <Button
              type="submit"
              variant="primary"
              size="md"
              rightIcon={<ArrowRightIcon size={14} strokeWidth={2.5} />}
            >
              Gửi
            </Button>
          </form>
        </div>
      </section>

      <WizardSummarySidebar
        criteria={criteria}
        understandingPercent={understandingPercent}
        canShowResults={canShowResults}
        onToggleCoinBoost={() => {
          dispatch(setCriteria({ useCoinBoost: !criteria.useCoinBoost }));
        }}
        onTriggerRecommendations={() => {
          ignorePromise(triggerMatchingRecommendations(criteria));
        }}
      />

      <QuickCreateRecipientModal
        isOpen={isCreateRecipientOpen}
        onClose={() => {
          setIsCreateRecipientOpen(false);
        }}
        onCreatedSaved={handleSelectSavedRecipient}
        onCreatedFallback={(fallback) => {
          dispatch(setCriteria({ ...criteria, ...fallback }));
          setMessages((prev) => [
            ...prev,
            {
              id: nextMessageId('usr'),
              sender: 'user',
              text: `Tìm quà cho ${fallback.recipientName}`,
            },
            {
              id: nextMessageId('bot'),
              sender: 'gigi',
              text: `GiGi đã ghi nhận ${fallback.recipientName}. Bạn muốn tặng quà vào dịp đặc biệt nào?`,
              step: 'occasion',
            },
          ]);
          setCurrentStep('occasion');
        }}
      />

      <MatchingProductDetailModal
        product={selectedProduct}
        onClose={() => dispatch(setSelectedProduct(null))}
        onToggleWishlist={handleToggleWishlist}
      />
    </div>
  );
};
