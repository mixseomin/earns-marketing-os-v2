// Dựng logo chữ (dấu J ổ sao + chữ "Jali Studio") và bộ icon cho Jali Studio — góp ý #2087.
// Chạy: node apps/web/public/store/jali-studio/logo/dung-logo.mjs
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const D = dirname(fileURLToPath(import.meta.url));
const J = 'M160.00 32 H192.00 V152 A64.0 64.0 0 0 1 64.00 152 H96.00 A32.0 32.0 0 0 0 160.00 152 Z';
const SAO = 'M128.00 128.67 L134.83 135.50 L144.50 135.50 L144.50 145.17 L151.33 152.00 L144.50 158.83 L144.50 168.50 L134.83 168.50 L128.00 175.33 L121.17 168.50 L111.50 168.50 L111.50 158.83 L104.67 152.00 L111.50 145.17 L111.50 135.50 L121.17 135.50 Z';
const FONT = "font-family=\"'Cormorant Garamond','Playfair Display',Georgia,'Times New Roman',serif\"";
const dau = (j, s, t = '') => `<g${t ? ` transform="${t}"` : ''}><path fill="${j}" d="${J}"/><path fill="${s}" d="${SAO}"/></g>`;
const svg = (w, h, ten, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-labelledby="t"><title id="t">Jali Studio ${ten}</title>${body}</svg>\n`;
const ngang = (nen, j, s, chu, phu) => svg(820, 256, 'logo ngang',
  (nen ? `<rect width="820" height="256" fill="${nen}"/>` : '') + dau(j, s, 'translate(8 0)') +
  `<text x="276" y="150" ${FONT} font-size="112" font-weight="600" fill="${chu}">Jali</text>` +
  `<text x="280" y="204" ${FONT} font-size="40" letter-spacing="14" fill="${phu}">STUDIO</text>`);
const tep = {
  'logo-ngang-sang.svg': ngang('#F4EFE6', '#1E1A2E', '#B08A34', '#1E1A2E', '#B08A34'),
  'logo-ngang-toi.svg': ngang('#1E1A2E', '#F4EFE6', '#E3C272', '#F4EFE6', '#E3C272'),
  'logo-ngang-trong.svg': ngang(null, '#1E1A2E', '#B08A34', '#1E1A2E', '#B08A34'),
  'logo-doc.svg': svg(400, 440, 'logo dọc', `<rect width="400" height="440" fill="#F4EFE6"/>` + dau('#1E1A2E', '#B08A34', 'translate(72 -8)') +
    `<text x="200" y="330" text-anchor="middle" ${FONT} font-size="80" font-weight="600" fill="#1E1A2E">Jali</text>` +
    `<text x="207" y="382" text-anchor="middle" ${FONT} font-size="30" letter-spacing="12" fill="#B08A34">STUDIO</text>`),
  'icon-app.svg': svg(1024, 1024, 'icon app', `<rect width="1024" height="1024" rx="228" fill="#1E1A2E"/>` + dau('#F4EFE6', '#E3C272', 'translate(128 140) scale(3)')),
  'icon-tron.svg': svg(512, 512, 'avatar tròn', `<circle cx="256" cy="256" r="256" fill="#1E1A2E"/>` + dau('#F4EFE6', '#E3C272', 'translate(64 70) scale(1.5)')),
};
for (const [ten, noi] of Object.entries(tep)) writeFileSync(join(D, ten), noi);
console.log(Object.keys(tep).join(' '));
