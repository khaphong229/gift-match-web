'use client';

import { useEffect, useState } from 'react';
import { toast } from '@/components/ui';
import { normalizeApiError } from '@/libs/AxiosClient';
import { wishlistApi } from '../services/wishlistApi';
import type { MyWishlist, WishlistShareStatus } from '../types';
import { enrichWishlistItemsWithCatalog } from '../utils/wishlistEnrich';

const EMPTY_SHARE: WishlistShareStatus = {
  isActive: false,
  shareToken: null,
  shareUrl: null,
  publicTitle: null,
  viewCount: 0,
};

/**
 * State và thao tác cho trang wishlist của người dùng đăng nhập.
 *
 * @returns Dữ liệu wishlist đã làm giàu từ catalog, trạng thái tải và các hàm xóa món / bật / tắt chia sẻ.
 */
export const useMyWishlist = () => {
  const [wishlist, setWishlist] = useState<MyWishlist>({ items: [], share: EMPTY_SHARE });
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [removingProductId, setRemovingProductId] = useState<number | null>(null);
  const [isUpdatingShare, setIsUpdatingShare] = useState(false);

  useEffect(() => {
    let isActive = true;
    const loadInitial = async () => {
      try {
        const data = await wishlistApi.getMine();
        const enrichedItems = await enrichWishlistItemsWithCatalog(data.items);
        if (isActive) {
          setWishlist({ items: enrichedItems, share: data.share });
        }
      } catch (error) {
        if (isActive) {
          setLoadError(normalizeApiError(error).message);
        }
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    };
    void loadInitial();
    return () => {
      isActive = false;
    };
  }, []);

  const reload = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const data = await wishlistApi.getMine();
      const enrichedItems = await enrichWishlistItemsWithCatalog(data.items);
      setWishlist({ items: enrichedItems, share: data.share });
    } catch (error) {
      setLoadError(normalizeApiError(error).message);
    } finally {
      setIsLoading(false);
    }
  };

  const removeItem = async (productId: number) => {
    setRemovingProductId(productId);
    try {
      await wishlistApi.removeItem(productId);
      setWishlist((current) => ({
        ...current,
        items: current.items.filter((item) => item.productId !== productId),
      }));
      toast.success('Đã bỏ khỏi danh sách ước');
    } catch (error) {
      const apiError = normalizeApiError(error);
      if (apiError.code === 'WISHLIST_ITEM_NOT_FOUND') {
        setWishlist((current) => ({
          ...current,
          items: current.items.filter((item) => item.productId !== productId),
        }));
        return;
      }
      toast.error('Không xóa được món quà', { message: apiError.message });
    } finally {
      setRemovingProductId(null);
    }
  };

  const enableShare = async (publicTitle?: string, options?: { rotated?: boolean }) => {
    setIsUpdatingShare(true);
    try {
      const share = await wishlistApi.enableShare(publicTitle);
      setWishlist((current) => ({ ...current, share }));
      toast.success(
        options?.rotated ? 'Đã tạo đường dẫn mới' : 'Đã bật chia sẻ công khai',
        options?.rotated
          ? { message: 'Link cũ đã bị thu hồi và không còn truy cập được.' }
          : { message: 'Bạn có thể sao chép link để gửi cho bạn bè, người thân.' },
      );
    } catch (error) {
      toast.error('Không bật được chia sẻ', { message: normalizeApiError(error).message });
    } finally {
      setIsUpdatingShare(false);
    }
  };

  const disableShare = async () => {
    setIsUpdatingShare(true);
    try {
      const share = await wishlistApi.disableShare();
      setWishlist((current) => ({ ...current, share }));
      toast.success('Đã tắt chia sẻ', { message: 'Người có link sẽ không xem được nữa.' });
    } catch (error) {
      toast.error('Không tắt được chia sẻ', { message: normalizeApiError(error).message });
    } finally {
      setIsUpdatingShare(false);
    }
  };

  return {
    wishlist,
    isLoading,
    loadError,
    removingProductId,
    isUpdatingShare,
    reload,
    removeItem,
    enableShare,
    disableShare,
  };
};
