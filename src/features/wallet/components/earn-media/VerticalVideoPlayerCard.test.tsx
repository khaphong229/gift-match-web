import { NextIntlClientProvider } from 'next-intl';
import { StrictMode, useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page } from 'vitest/browser';
import type { VideoFeedItemDto } from '@/features/wallet/types/earnMedia.types';
import messages from '@/locales/vi.json';
import { VerticalVideoPlayerCard } from './VerticalVideoPlayerCard';

const buildVideoItem = (videoId: string, displayOrder: number): VideoFeedItemDto => ({
  videoId,
  title: `Video ${videoId}`,
  description: null,
  videoUrl: `https://cdn.giftmatch.vn/${videoId}.mp4`,
  thumbnailUrl: null,
  durationSeconds: 20,
  aspectRatio: '9:16',
  displayOrder,
  version: 1,
  coinReward: 15,
  minWatchSeconds: 15,
  publishedAt: null,
});

const sampleVideos = [buildVideoItem('vid-1', 1), buildVideoItem('vid-2', 2)];

const FeedHarness = () => {
  const [activeIndex, setActiveIndex] = useState(0);

  return (
    <StrictMode>
      <NextIntlClientProvider locale="vi" messages={messages}>
        <button
          type="button"
          onClick={() => {
            setActiveIndex(1);
          }}
        >
          Next video
        </button>
        {sampleVideos.map((item, index) => (
          <VerticalVideoPlayerCard
            key={item.videoId}
            video={item}
            isActive={index === activeIndex}
            isPausedByUser={false}
            canEarn
            isRewarded={false}
            onPlayRequested={vi.fn<() => void>()}
            onPlaybackChange={vi.fn<(playing: boolean) => void>()}
            onReachedEnd={vi.fn<() => void>()}
          />
        ))}
      </NextIntlClientProvider>
    </StrictMode>
  );
};

describe(VerticalVideoPlayerCard, () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('automatic playback', () => {
    it('plays the active video automatically on mount under StrictMode', async () => {
      const playedSources: string[] = [];
      vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(
        async function mockPlay(this: HTMLMediaElement) {
          await Promise.resolve();
          playedSources.push(this.getAttribute('src') ?? '');
        },
      );

      const screen = await render(<FeedHarness />);

      await vi.waitFor(() => {
        const videoEl = screen.container.querySelector('video');
        expect(videoEl?.getAttribute('src')).toBe('https://cdn.giftmatch.vn/vid-1.mp4');
        expect(playedSources).toContain('https://cdn.giftmatch.vn/vid-1.mp4');
      });
    });

    it('falls back to muted playback when unmuted autoplay is blocked', async () => {
      const attempts: { muted: boolean; src: string }[] = [];
      vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(
        async function mockPlay(this: HTMLMediaElement) {
          await Promise.resolve();
          const src = this.getAttribute('src') ?? '';
          attempts.push({ muted: this.muted, src });
          if (!this.muted) {
            throw new DOMException('Autoplay blocked', 'NotAllowedError');
          }
        },
      );

      await render(<FeedHarness />);

      await vi.waitFor(() => {
        expect(attempts).toContainEqual({
          muted: true,
          src: 'https://cdn.giftmatch.vn/vid-1.mp4',
        });
      });
    });

    it('plays the next video automatically when switching active slides', async () => {
      const playedSources: string[] = [];
      vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(
        async function mockPlay(this: HTMLMediaElement) {
          await Promise.resolve();
          playedSources.push(this.getAttribute('src') ?? '');
        },
      );

      const screen = await render(<FeedHarness />);

      await vi.waitFor(() => {
        expect(playedSources).toContain('https://cdn.giftmatch.vn/vid-1.mp4');
      });

      await page.getByRole('button', { name: 'Next video' }).click();

      await vi.waitFor(() => {
        const videoEl = screen.container.querySelector('video');
        expect(videoEl?.getAttribute('src')).toBe('https://cdn.giftmatch.vn/vid-2.mp4');
        expect(playedSources).toContain('https://cdn.giftmatch.vn/vid-2.mp4');
      });
    });
  });
});
