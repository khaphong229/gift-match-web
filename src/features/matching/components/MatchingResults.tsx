'use client';

import Image from 'next/image';
import { useState } from 'react';
import { ArrowLeftIcon, ArrowRightIcon, SparkleIcon } from '@/components/icons';
import { Button, ProductCard, toast } from '@/components/ui';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { matchingApi } from '../services/matchingApi';
import { humanizeMatchingText } from '../services/matchingPayloadMapper';
import {
  resetFilter,
  setActiveStep,
  setSelectedProduct,
  setWizardStep,
  toggleWishlistProduct,
} from '../slices/matchingSlice';
import type { GiftProduct, MatchingFilter } from '../types';
import { MatchingProductDetailModal } from './MatchingProductDetailModal';
import { MatchingResultsToolbar } from './MatchingResultsToolbar';
import { MatchingSessionHistoryPanel } from './MatchingSessionHistoryPanel';

const RELATIONSHIP_LABEL_MAP: Record<string, string> = {
  mother: 'Mẹ',
  father: 'Bố',
  parent: 'Bố mẹ',
  lover: 'Người yêu',
  friend: 'Bạn bè',
  colleague: 'Đồng nghiệp',
  boss: 'Sếp',
  partner: 'Đối tác',
  child: 'Bé yêu',
  teacher: 'Thầy / Cô giáo',
  relative: 'Người thân',
  other: 'Khác',
};

const resolveStratifiedTrio = (
  firstProduct: GiftProduct,
  orderedProducts: GiftProduct[],
  sortBy: MatchingFilter['sortBy'],
): { left: GiftProduct; center: GiftProduct; right: GiftProduct } => {
  const [, secondProduct, thirdProduct] = orderedProducts;
  if (sortBy === 'match') {
    const taggedUnique = orderedProducts.find((p) => p.psychologicalRole === 'unique');
    const taggedSafe = orderedProducts.find((p) => p.psychologicalRole === 'safe');
    const taggedPremium = orderedProducts.find((p) => p.psychologicalRole === 'premium');
    if (taggedUnique && taggedSafe && taggedPremium) {
      return { left: taggedSafe, center: taggedUnique, right: taggedPremium };
    }
    if (secondProduct && thirdProduct) {
      return secondProduct.price <= thirdProduct.price
        ? { left: secondProduct, center: firstProduct, right: thirdProduct }
        : { left: thirdProduct, center: firstProduct, right: secondProduct };
    }
  }
  return {
    left: firstProduct,
    center: secondProduct ?? firstProduct,
    right: thirdProduct ?? secondProduct ?? firstProduct,
  };
};

const buildPsychologicalChoices = (
  orderedProducts: GiftProduct[],
  sortBy: MatchingFilter['sortBy'],
  recipientDisplay: string,
) => {
  const [firstProduct, secondProduct] = orderedProducts;
  if (!firstProduct) {
    return [];
  }
  const isFormalRecipient = /cô|thầy|giáo viên|sếp|đối tác/iu.test(recipientDisplay);
  const safeFallback = isFormalRecipient
    ? `Thiết kế thanh lịch, dễ sử dụng và giữ sự chỉn chu để ${recipientDisplay} luôn thấy thoải mái khi đón nhận.`
    : `Thiết thực, dễ dùng trong đời sống hằng ngày và vừa vặn ngân sách để ${recipientDisplay} dùng được ngay.`;
  const uniqueFallback = isFormalRecipient
    ? `Món quà mang nét riêng, trang trọng và sâu sắc — đủ tinh tế để lưu lại kỷ niệm đáng nhớ với ${recipientDisplay}.`
    : `Món quà giàu dấu ấn cá nhân và tạo cảm giác bất ngờ nhẹ nhàng để ${recipientDisplay} nhớ mãi khoảnh khắc mở quà.`;

  if (orderedProducts.length === 1) {
    return [
      {
        role: 'unique' as const,
        psychologyReason: firstProduct.aiReason ?? uniqueFallback,
        product: firstProduct,
        isHero: true,
      },
    ];
  }

  if (orderedProducts.length === 2 && secondProduct) {
    return [
      {
        role: 'unique' as const,
        psychologyReason: firstProduct.aiReason ?? uniqueFallback,
        product: firstProduct,
        isHero: true,
      },
      {
        role: 'safe' as const,
        psychologyReason: secondProduct.aiReason ?? safeFallback,
        product: secondProduct,
        isHero: false,
      },
    ];
  }

  const isDefaultMatchSort = sortBy === 'match';
  const {
    left: leftProduct,
    center: centerProduct,
    right: rightProduct,
  } = resolveStratifiedTrio(firstProduct, orderedProducts, sortBy);

  return [
    {
      role: 'safe' as const,
      psychologyReason: leftProduct.aiReason ?? safeFallback,
      product: leftProduct,
      isHero: !isDefaultMatchSort,
    },
    {
      role: 'unique' as const,
      psychologyReason: centerProduct.aiReason ?? uniqueFallback,
      product: centerProduct,
      isHero: isDefaultMatchSort,
    },
    {
      role: 'premium' as const,
      psychologyReason:
        rightProduct.aiReason ??
        `Hoàn thiện sắc sảo và chỉn chu hơn về hình thức lẫn chất liệu, thể hiện trọn vẹn sự trân trọng dành cho ${recipientDisplay}.`,
      product: rightProduct,
      isHero: false,
    },
  ];
};

const ResultsHeroBanner = ({
  recipientDisplay,
  count,
}: {
  recipientDisplay: string;
  count: number;
}) => (
  <div className="flex flex-col gap-4 rounded-gm-card-lg border border-gm-outline bg-gm-primary-soft px-6 py-5 shadow-gm-card-sm sm:flex-row sm:items-center sm:justify-between">
    <div className="flex items-center gap-4 sm:gap-5">
      <div className="relative h-[72px] w-[72px] shrink-0">
        <Image
          src="/assets/gigi-happy.svg"
          alt="GiGi chúc mừng"
          width={72}
          height={72}
          className="h-full w-full object-contain"
        />
      </div>
      <h1 className="text-2xl font-extrabold tracking-tight text-gm-ink sm:text-[28px] sm:leading-[36px]">
        {count} gợi ý quà dành riêng cho {recipientDisplay}
      </h1>
    </div>
  </div>
);

export const MatchingResults = () => {
  const dispatch = useAppDispatch();
  const criteria = useAppSelector((state) => state.matching.criteria);
  const filteredProducts = useAppSelector((state) => state.matching.filteredProducts);
  const filter = useAppSelector((state) => state.matching.filter);
  const sessionId = useAppSelector((state) => state.matching.sessionId);
  const selectedProduct = useAppSelector((state) => state.matching.selectedProduct);
  const [showHistory, setShowHistory] = useState(false);

  const handleToggleWishlist = (productId: string, currentWishlisted?: boolean) => {
    const target = filteredProducts.find((p) => p.id === productId);
    const nextWishlisted = !currentWishlisted;
    dispatch(toggleWishlistProduct(productId));
    toast.success(nextWishlisted ? 'Đã lưu món quà vào Danh sách ước' : 'Đã bỏ khỏi Danh sách ước');
    void matchingApi.toggleWishlist(productId, nextWishlisted, {
      productName: target?.title,
      price: target?.price,
      sessionId: sessionId ?? undefined,
      recipientId: criteria.recipientId ?? 1,
      matchScore: target?.matchScore,
    });
  };

  const handleSelectProduct = (product: GiftProduct) => {
    dispatch(setSelectedProduct(product));
  };

  const wizardStep = useAppSelector((state) => state.matching.wizardStep);

  const handleEditInfo = () => {
    if (wizardStep === 'results') {
      dispatch(setWizardStep('interests'));
    }
    dispatch(setActiveStep('wizard'));
  };

  const relationshipLabel = RELATIONSHIP_LABEL_MAP[criteria.relationship] ?? 'Người thân';
  const toolbarKey = `${filter.budgetMin}-${filter.budgetMax}-${filter.tier ?? ''}-${filter.sortBy}`;
  const orderedProducts =
    filter.sortBy === 'match'
      ? [...filteredProducts].toSorted((a, b) => b.matchScore - a.matchScore)
      : filteredProducts;

  if (orderedProducts.length === 0) {
    return (
      <div className="flex w-full flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<ArrowLeftIcon size={15} strokeWidth={2.4} />}
            onClick={handleEditInfo}
          >
            Sửa câu trả lời
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setShowHistory((prev) => !prev);
            }}
          >
            Lịch sử phiên
          </Button>
        </div>

        {showHistory && (
          <MatchingSessionHistoryPanel
            onClose={() => {
              setShowHistory(false);
            }}
          />
        )}

        <MatchingResultsToolbar key={toolbarKey} />

        <div className="flex w-full flex-col items-center justify-center gap-4 py-12 text-center">
          <p className="text-base font-bold text-gm-ink">
            Chưa tìm thấy món quà phù hợp với bộ lọc hiện tại.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Button variant="secondary" size="md" onClick={() => dispatch(resetFilter())}>
              Đặt lại bộ lọc
            </Button>
            <Button variant="primary" size="md" onClick={handleEditInfo}>
              Quay lại chỉnh sửa câu trả lời
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const recipientDisplay = criteria.recipientName || relationshipLabel;
  const isSparseFallback =
    criteria.interests.length === 0 || orderedProducts.every((p) => p.tier === 2);
  const psychologicalChoices = buildPsychologicalChoices(
    orderedProducts,
    filter.sortBy,
    recipientDisplay,
  );

  let gridClass = 'grid grid-cols-1 items-stretch gap-6 lg:grid-cols-3';
  if (psychologicalChoices.length === 1) {
    gridClass = 'mx-auto grid w-full max-w-md grid-cols-1 items-stretch gap-6';
  } else if (psychologicalChoices.length === 2) {
    gridClass = 'mx-auto grid w-full max-w-4xl grid-cols-1 items-stretch gap-6 lg:grid-cols-2';
  }

  const activePillClass =
    'inline-flex h-[34px] items-center rounded-full border border-gm-primary bg-gm-primary-soft px-3.5 text-xs font-bold text-gm-primary-ink';

  return (
    <div className="flex w-full flex-col gap-5">
      {/* Top Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button
          variant="secondary"
          size="sm"
          leftIcon={<ArrowLeftIcon size={15} strokeWidth={2.4} />}
          onClick={handleEditInfo}
        >
          Sửa câu trả lời
        </Button>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            setShowHistory((prev) => !prev);
          }}
        >
          Lịch sử phiên
        </Button>
      </div>

      {showHistory && (
        <MatchingSessionHistoryPanel
          onClose={() => {
            setShowHistory(false);
          }}
        />
      )}

      <MatchingResultsToolbar key={toolbarKey} />

      <ResultsHeroBanner recipientDisplay={recipientDisplay} count={psychologicalChoices.length} />

      {isSparseFallback && (
        <div className="flex items-center gap-2 rounded-gm-tile border border-gm-outline bg-gm-surface px-4 py-2.5 text-xs text-gm-ink-secondary">
          <SparkleIcon size={14} className="shrink-0 text-gm-primary" />
          <span>
            Hồ sơ chưa có nhiều dữ liệu sở thích — GiGi ưu tiên gợi ý theo độ phổ biến, dịp tặng{' '}
            <strong className="text-gm-ink">{criteria.occasion || 'phù hợp'}</strong> và thông điệp
            ý nghĩa.
          </span>
        </div>
      )}

      {/* Dải Filter Pills giống Figma 11:2202 */}
      <div className="flex flex-wrap items-center gap-2">
        <span className={activePillClass}>{relationshipLabel}</span>
        {criteria.occasion && <span className={activePillClass}>{criteria.occasion}</span>}
        {criteria.budgetMax > 0 && (
          <span className={`${activePillClass} tabular-nums`}>
            {(criteria.budgetMin / 1000).toFixed(0)}K – {(criteria.budgetMax / 1000).toFixed(0)}K
          </span>
        )}
        {criteria.meanings.map((m) => (
          <span key={m} className={activePillClass}>
            {humanizeMatchingText(m)}
          </span>
        ))}
      </div>

      {/* 3 CARD SẢN PHẨM GỌN ĐẸP VỚI CARD NỔI BẬT Ở GIỮA */}
      <section className="flex flex-col gap-5 pt-3">
        <div className={gridClass}>
          {psychologicalChoices.map((choice) => (
            <div
              key={choice.role}
              className={`relative flex h-full flex-col rounded-gm-card-lg bg-gm-surface p-2 transition-all duration-200 ${
                choice.isHero
                  ? 'border-2 border-gm-primary shadow-gm-card-hover ring-4 ring-gm-primary-soft/70 lg:-translate-y-1.5'
                  : 'border border-gm-outline shadow-gm-card-sm hover:shadow-gm-card-hover'
              }`}
            >
              {choice.isHero && (
                <div className="absolute -top-3.5 left-1/2 z-10 inline-flex -translate-x-1/2 items-center gap-1 rounded-full bg-gm-primary px-3.5 py-1 text-[11px] font-bold whitespace-nowrap text-white shadow-gm-card-sm">
                  <SparkleIcon size={12} />
                  <span>GiGi khuyên chọn</span>
                </div>
              )}

              <div className="flex flex-1 flex-col">
                <ProductCard
                  embedded
                  id={choice.product.id}
                  title={choice.product.title}
                  price={choice.product.price}
                  originalPrice={choice.product.originalPrice}
                  discountPercent={choice.product.discountPercent}
                  matchScore={choice.product.matchScore}
                  meaningQuote={
                    choice.product.meaningQuote === choice.psychologyReason
                      ? undefined
                      : choice.product.meaningQuote
                  }
                  merchantName={choice.product.merchantName}
                  deliveryBadge={choice.product.deliveryBadge}
                  bgIndex={choice.product.bgIndex}
                  imageUrl={choice.product.imageUrl}
                  isWishlisted={choice.product.isWishlisted}
                  onSelect={() => {
                    handleSelectProduct(choice.product);
                  }}
                  onToggleWishlist={() => {
                    handleToggleWishlist(choice.product.id, choice.product.isWishlisted);
                  }}
                />
              </div>

              <div className="mt-auto space-y-3 px-2.5 pt-1 pb-2.5">
                <div
                  className={`rounded-[14px] border p-3 text-xs leading-relaxed text-gm-ink-secondary ${
                    choice.isHero
                      ? 'border-gm-primary/30 bg-gm-primary-soft/55'
                      : 'border-gm-outline bg-gm-canvas'
                  }`}
                >
                  <div className="mb-1 flex items-center gap-1.5 font-bold text-gm-primary-ink">
                    <span>✦ Lý do tâm lý học:</span>
                  </div>
                  <p>{choice.psychologyReason}</p>
                  {choice.product.matchReasons && choice.product.matchReasons.length > 0 && (
                    <ul className="mt-1.5 list-disc space-y-0.5 pl-4 text-gm-ink-muted">
                      {choice.product.matchReasons.slice(0, 2).map((reason) => (
                        <li key={reason}>{humanizeMatchingText(reason)}</li>
                      ))}
                    </ul>
                  )}
                </div>

                <Button
                  variant={choice.isHero ? 'primary' : 'secondary'}
                  size="md"
                  fullWidth
                  rightIcon={<ArrowRightIcon size={14} strokeWidth={2.4} />}
                  onClick={() => {
                    handleSelectProduct(choice.product);
                  }}
                >
                  Xem chi tiết &amp; Mua
                </Button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <MatchingProductDetailModal
        product={selectedProduct}
        onClose={() => dispatch(setSelectedProduct(null))}
        onToggleWishlist={handleToggleWishlist}
      />
    </div>
  );
};
