import { describe, expect, it } from 'vitest';
import {
  defaultCriteria,
  defaultFilter,
  matchingReducer,
  resetFilter,
  setActiveStep,
  setCriteria,
  setFilter,
  toggleInterest,
  toggleMeaning,
  toggleWishlistProduct,
} from './matchingSlice';

describe('matching slice state', () => {
  const initialState = matchingReducer(undefined, { type: '@@INIT' });

  it('initializes with default wizard step and criteria', () => {
    expect(initialState.activeStep).toBe('wizard');
    expect(initialState.criteria.recipientName).toBe(defaultCriteria.recipientName);
    expect(initialState.understandingScore).toBe(0);
    expect(initialState.products.length).toBeGreaterThan(0);
  });

  it('updates active step correctly', () => {
    const nextState = matchingReducer(initialState, setActiveStep('waiting'));
    expect(nextState.activeStep).toBe('waiting');
  });

  it('updates criteria and recalculates understanding score', () => {
    const state = matchingReducer(
      initialState,
      setCriteria({ relationship: 'friend', recipientName: 'Minh', jobTitle: 'Kỹ sư phần mềm' }),
    );
    expect(state.criteria.recipientName).toBe('Minh');
    expect(state.understandingScore).toBeGreaterThanOrEqual(3);
  });

  it('toggles interests in criteria', () => {
    const stateWithInterest = matchingReducer(initialState, toggleInterest('Thích golf'));
    expect(stateWithInterest.criteria.interests).toContain('Thích golf');

    const stateWithoutInterest = matchingReducer(stateWithInterest, toggleInterest('Thích golf'));
    expect(stateWithoutInterest.criteria.interests).not.toContain('Thích golf');
  });

  it('toggles meanings in criteria', () => {
    const stateWithMeaning = matchingReducer(initialState, toggleMeaning('Bình an'));
    expect(stateWithMeaning.criteria.meanings).toContain('Bình an');

    const stateWithoutMeaning = matchingReducer(stateWithMeaning, toggleMeaning('Bình an'));
    expect(stateWithoutMeaning.criteria.meanings).not.toContain('Bình an');
  });

  it('toggles product wishlist state', () => {
    const [firstProduct] = initialState.products;
    const productId = firstProduct?.id ?? '';
    const isInitiallyWishlisted = firstProduct?.isWishlisted ?? false;

    const updatedState = matchingReducer(initialState, toggleWishlistProduct(productId));
    const targetProduct = updatedState.products.find((p) => p.id === productId);
    expect(targetProduct?.isWishlisted).toBe(!isInitiallyWishlisted);
  });

  it('filters products and resets filter properly', () => {
    // Filter with very high min score
    const filteredState = matchingReducer(initialState, setFilter({ minScore: 9.3 }));
    expect(filteredState.filteredProducts.every((p) => p.matchScore >= 9.3)).toBeTruthy();

    // Filter with tier
    const tierState = matchingReducer(initialState, setFilter({ tier: 1 }));
    expect(tierState.filteredProducts.every((p) => p.tier === 1)).toBeTruthy();

    // Reset filter
    const resetState = matchingReducer(filteredState, resetFilter());
    expect(resetState.filter).toStrictEqual(defaultFilter);
    expect(resetState.filteredProducts).toHaveLength(initialState.products.length);
  });
});
