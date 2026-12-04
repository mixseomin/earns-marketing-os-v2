// Sản phẩm đọc thẳng TRANG CÔNG KHAI của store (anh 04/12/2026: "Trong Store phải có sản phẩm").
// Vì sao không chỉ dựa sổ bán (docTaiSanBan): sổ đó cần token API Gumroad trong vault; store con mới lập
// (jalistudio) chưa có token nên món đang bán không bao giờ hiện. Trang store Gumroad là công khai:
// liệt kê /l/<slug>, mỗi trang sản phẩm có khối ld+json Product (tên, mô tả, giá, ảnh) → đọc được
// không cần đăng nhập. Sổ bán vẫn thắng khi có (có số đơn), trang công khai lấp chỗ thiếu.
import { cache } from 'react';
import type { SpTrang, Store } from './so-store';

export type SpCongKhai = SpTrang;

const TAI_LAI = 900;   // giây — trang Gumroad đổi ít, đọc lại mỗi 15 phút

async function docTrang(url: string): Promise<string | null> {
  try {
    const r = await fetch(url, { next: { revalidate: TAI_LAI }, headers: { 'user-agent': 'Mozilla/5.0 (mos2 store reader)' } });
    return r.ok ? await r.text() : null;
  } catch { return null; }
}

/** Link sản phẩm trên trang store Gumroad: <url store>/l/<slug>. */
export function linkSanPham(html: string, urlStore: string): string[] {
  const goc = urlStore.replace(/\/+$/, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return [...new Set([...html.matchAll(new RegExp(`${goc}/l/[A-Za-z0-9_-]+`, 'g'))].map((m) => m[0]))];
}

/** Khối ld+json Product của trang sản phẩm → SpCongKhai. */
export function docSanPham(html: string, url: string): SpCongKhai | null {
  for (const m of html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/g)) {
    try {
      const j = JSON.parse(m[1]!);
      if (j?.['@type'] !== 'Product' || !j.name) continue;
      const o = Array.isArray(j.offers) ? j.offers[0] : j.offers;
      const anh = Array.isArray(j.image) ? j.image[0] : j.image;
      const og = html.match(/og:image" content="([^"]+)"/)?.[1];
      return { url, ten: j.name, mo_ta: j.description || undefined, gia: o?.price != null ? Number(o.price) : undefined,
        tien: o?.priceCurrency || undefined, anh: (typeof anh === 'string' ? anh : anh?.url) || og || undefined };
    } catch { /* khối khác, bỏ */ }
  }
  return null;
}

/** Mọi sản phẩm đang hiện trên trang công khai của các store Gumroad trong sổ. Lỗi mạng → [] (sổ bán vẫn vẽ). */
export const spCongKhai = cache(async (stores: Store[]): Promise<Record<string, SpCongKhai[]>> => {
  const ra: Record<string, SpCongKhai[]> = {};
  await Promise.all(stores.filter((s) => s.nen === 'gumroad').map(async (s) => {
    const html = await docTrang(s.url);
    const links = html ? linkSanPham(html, s.url) : [];
    const ds = await Promise.all(links.map(async (u) => { const h = await docTrang(u); return h ? docSanPham(h, u) : null; }));
    ra[s.ma] = ds.filter((x): x is SpCongKhai => !!x);
  }));
  return ra;
});
