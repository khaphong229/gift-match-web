import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { ImageResponse } from 'next/og';
import { DEFAULT_OG_IMAGE, SITE_NAME } from '@/utils/Seo';

export const { alt } = DEFAULT_OG_IMAGE;

export const size = { width: DEFAULT_OG_IMAGE.width, height: DEFAULT_OG_IMAGE.height };

export const contentType = 'image/png';

/**
 * Ảnh xem trước mặc định khi chia sẻ link GiftMatch lên mạng xã hội.
 *
 * @returns Ảnh PNG 1200×630 gồm thương hiệu, thông điệp chính và linh vật GiGi.
 */
export default async function OpenGraphImage() {
  const mascotSvg = await readFile(path.join(process.cwd(), 'public/assets/gigi-happy.svg'));
  const mascotSrc = `data:image/svg+xml;base64,${mascotSvg.toString('base64')}`;

  return new ImageResponse(
    <div
      style={{
        display: 'flex',
        width: '100%',
        height: '100%',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '72px 88px',
        backgroundColor: '#FCF9F2',
        color: '#23272D',
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', maxWidth: 680 }}>
        <div style={{ fontSize: 40, fontWeight: 700, color: '#EF6B5B' }}>{SITE_NAME}</div>
        <div style={{ marginTop: 28, fontSize: 68, fontWeight: 800, lineHeight: 1.12 }}>
          Tặng gì bây giờ? Hỏi GiGi là có
        </div>
        <div style={{ marginTop: 28, fontSize: 30, lineHeight: 1.4, color: '#5B6068' }}>
          Gợi ý quà có ý nghĩa, nhắc lịch Âm/Dương và tích Gift Coin đổi voucher.
        </div>
      </div>
      {/* oxlint-disable-next-line nextjs/no-img-element */}
      <img src={mascotSrc} width={360} height={360} alt="" />
    </div>,
    size,
  );
}
