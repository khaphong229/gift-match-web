import { describe, expect, it } from 'vitest';
import { CATALOG_TEXT } from './catalogText';

describe('CATALOG_TEXT metadata titles', () => {
  it('omits brand suffix so RootLayout template appends GiftMatch once', () => {
    expect(CATALOG_TEXT.CatalogPage.meta_title).not.toContain('GiftMatch');
    expect(CATALOG_TEXT.ProductDetailPage.meta_title).not.toContain('GiftMatch');
  });
});
