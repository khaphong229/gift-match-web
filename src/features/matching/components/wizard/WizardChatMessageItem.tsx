'use client';

import {
  ArrowRightIcon,
  FilterIcon,
  PlusIcon,
  RefreshIcon,
  SparkleIcon,
  UsersIcon,
} from '@/components/icons';
import { Button, ProductCard } from '@/components/ui';
import type { Recipient } from '@/features/recipient/types';
import { budgetPresets, filterPillClass, relationshipOptions } from '../../constants/wizardOptions';
import type {
  WizardMeaningOption,
  WizardOccasionOption,
} from '../../hooks/useMatchingWizardOptions';
import type { GiftProduct, MatchingCriteria, WizardChatMessage, WizardStep } from '../../types';

type WizardChatMessageItemProps = {
  msg: WizardChatMessage;
  currentStep: WizardStep;
  lastGigiMsgId?: string;
  criteria: MatchingCriteria;
  savedRecipients: Recipient[];
  occasionOptions: WizardOccasionOption[];
  interestOptions: string[];
  meaningOptions: WizardMeaningOption[];
  totalProductsCount: number;
  onSelectProduct: (product: GiftProduct) => void;
  onToggleWishlist: (productId: string, isWishlisted?: boolean) => void;
  onShowAllResults: () => void;
  onResetChat: () => void;
  onSelectSavedRecipient: (recipient: Recipient) => void;
  onOpenCreateRecipient: () => void;
  onSelectRecipient: (opt: (typeof relationshipOptions)[number]) => void;
  onSelectOccasion: (occ: WizardOccasionOption) => void;
  onSelectBudget: (preset: (typeof budgetPresets)[number]) => void;
  onToggleInterest: (interest: string) => void;
  onToggleMeaning: (meaning: string) => void;
  onTriggerRecommendations: () => void;
};

export const WizardChatMessageItem = ({
  msg,
  currentStep,
  lastGigiMsgId,
  criteria,
  savedRecipients,
  occasionOptions,
  interestOptions,
  meaningOptions,
  totalProductsCount,
  onSelectProduct,
  onToggleWishlist,
  onShowAllResults,
  onResetChat,
  onSelectSavedRecipient,
  onOpenCreateRecipient,
  onSelectRecipient,
  onSelectOccasion,
  onSelectBudget,
  onToggleInterest,
  onToggleMeaning,
  onTriggerRecommendations,
}: WizardChatMessageItemProps) => {
  if (msg.sender === 'user') {
    return (
      <div className="flex justify-end">
        <div className="max-w-[82%] rounded-[16px] border border-gm-primary bg-gm-primary-soft px-[18px] py-3 text-[14px] leading-[21px] font-medium text-gm-ink">
          {msg.text}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="max-w-[88%] rounded-[16px] border border-gm-outline bg-gm-surface px-[18px] py-[14px] text-[14px] leading-[21px] text-gm-ink">
        <div className="whitespace-pre-line">{msg.text}</div>
        {msg.advice && (
          <div className="mt-2.5 rounded-[12px] bg-gm-canvas px-3 py-2.5 text-xs leading-[18px] font-semibold text-gm-ink-secondary">
            💡 Góc nhìn GiGi: {msg.advice}
          </div>
        )}
      </div>

      {msg.products && msg.products.length > 0 && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {msg.products.map((prod) => (
              <ProductCard
                key={prod.id}
                id={prod.id}
                title={prod.title}
                price={prod.price}
                originalPrice={prod.originalPrice}
                discountPercent={prod.discountPercent}
                matchScore={prod.matchScore}
                meaningQuote={prod.meaningQuote}
                merchantName={prod.merchantName}
                deliveryBadge={prod.deliveryBadge}
                badgeLabel={prod.badgeLabel}
                bgIndex={prod.bgIndex}
                imageUrl={prod.imageUrl}
                isWishlisted={prod.isWishlisted}
                onSelect={() => {
                  onSelectProduct(prod);
                }}
                onToggleWishlist={() => {
                  onToggleWishlist(prod.id, prod.isWishlisted);
                }}
              />
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Button
              variant="primary"
              size="sm"
              leftIcon={<FilterIcon size={14} />}
              onClick={onShowAllResults}
            >
              Xem tất cả {totalProductsCount} món quà trên trang kết quả
            </Button>
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<RefreshIcon size={14} />}
              onClick={onResetChat}
            >
              Tìm cho người khác
            </Button>
          </div>
        </div>
      )}

      {msg.step === 'recipient' && currentStep === 'recipient' && (
        <div className="space-y-3 pt-1">
          {savedRecipients.length > 0 && (
            <div className="space-y-2">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-gm-ink-muted">
                <UsersIcon size={13} className="text-gm-primary" />
                <span>Hồ sơ người nhận đã lưu:</span>
              </span>
              <div className="flex flex-wrap gap-2">
                {savedRecipients.slice(0, 6).map((recipient) => (
                  <button
                    key={recipient.id}
                    type="button"
                    onClick={() => {
                      onSelectSavedRecipient(recipient);
                    }}
                    className={filterPillClass(false)}
                  >
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-gm-primary-soft text-[10px] font-bold text-gm-primary-ink">
                      {recipient.name.slice(0, 1).toUpperCase()}
                    </span>
                    <span>{recipient.name}</span>
                  </button>
                ))}
                <button
                  type="button"
                  onClick={onOpenCreateRecipient}
                  className={filterPillClass(true)}
                >
                  <PlusIcon size={13} />
                  <span>Tạo hồ sơ mới</span>
                </button>
              </div>
            </div>
          )}

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-gm-ink-muted">
                {savedRecipients.length > 0
                  ? 'Hoặc chọn nhanh mối quan hệ:'
                  : 'Chọn người nhận hoặc tạo hồ sơ mới:'}
              </span>
              {savedRecipients.length === 0 && (
                <button
                  type="button"
                  onClick={onOpenCreateRecipient}
                  className="inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-bold text-gm-primary-ink transition-colors hover:bg-gm-primary-soft"
                >
                  <PlusIcon size={13} />
                  <span>Tạo hồ sơ người nhận</span>
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {relationshipOptions.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    onSelectRecipient(opt);
                  }}
                  className={filterPillClass(criteria.relationship === opt.value)}
                >
                  <span>
                    {opt.icon} {opt.label}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {msg.step === 'occasion' && currentStep === 'occasion' && (
        <div className="space-y-2 pt-1">
          <div className="flex flex-wrap gap-2">
            {criteria.occasion &&
              !occasionOptions.some((occ) => occ.label === criteria.occasion) && (
                <span className={filterPillClass(true)}>✨ {criteria.occasion}</span>
              )}
            {occasionOptions.map((occ) => (
              <button
                key={occ.slug}
                type="button"
                onClick={() => {
                  onSelectOccasion(occ);
                }}
                className={filterPillClass(criteria.occasion === occ.label)}
              >
                <span>
                  {occ.icon} {occ.label}
                </span>
              </button>
            ))}
          </div>
          <p className="text-xs text-gm-ink-muted">
            💡 Chưa thấy dịp phù hợp? Cứ gõ tự nhiên vào khung chat bên dưới (vd: &ldquo;kỷ niệm
            ngày 2 đứa quen nhau&rdquo;, &ldquo;mừng tốt nghiệp&rdquo;, &ldquo;xin lỗi người
            yêu&rdquo;...).
          </p>
        </div>
      )}

      {msg.step === 'budget' && currentStep === 'budget' && (
        <div className="flex flex-wrap items-center gap-2 pt-1">
          {budgetPresets.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => {
                onSelectBudget(preset);
              }}
              className={filterPillClass(
                criteria.budgetMin === preset.min && criteria.budgetMax === preset.max,
              )}
            >
              {preset.label}
            </button>
          ))}
          <Button
            variant="accent"
            size="sm"
            leftIcon={<SparkleIcon size={14} />}
            onClick={onTriggerRecommendations}
          >
            Xem gợi ý ngay
          </Button>
        </div>
      )}

      {currentStep === 'interests' &&
        msg.id === lastGigiMsgId &&
        (msg.step === 'interests' || msg.step === 'results') && (
          <div className="space-y-2.5 pt-1">
            <div className="space-y-2">
              <span className="text-xs font-semibold text-gm-ink-muted">
                Gợi ý sở thích phổ biến:
              </span>
              <div className="flex flex-wrap gap-2">
                {interestOptions.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => {
                      onToggleInterest(item);
                    }}
                    className={filterPillClass(criteria.interests.includes(item))}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-semibold text-gm-ink-muted">Thông điệp muốn gửi:</span>
              <div className="flex flex-wrap gap-2">
                {meaningOptions.map((m) => (
                  <button
                    key={m.slug}
                    type="button"
                    onClick={() => {
                      onToggleMeaning(m.label);
                    }}
                    className={filterPillClass(criteria.meanings.includes(m.label))}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-1">
              <Button
                variant="primary"
                size="md"
                rightIcon={<ArrowRightIcon size={15} strokeWidth={2.4} />}
                onClick={onTriggerRecommendations}
              >
                Gợi ý quà ngay
              </Button>
            </div>
          </div>
        )}
    </div>
  );
};
