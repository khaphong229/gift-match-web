const counterStore = new Map<number, number>();

/**
 * Gets the current count for an ID from in-memory mock store.
 *
 * @param id - Counter ID key.
 * @returns Current count value.
 */
export const getCounterMemory = (id: number): number => counterStore.get(id) ?? 0;

/**
 * Increments the counter in in-memory mock store.
 *
 * @param id - Counter ID key.
 * @param amount - Increment delta.
 * @returns Updated count value.
 */
export const incrementCounterMemory = (id: number, amount: number): number => {
  const next = getCounterMemory(id) + amount;
  counterStore.set(id, next);
  return next;
};
