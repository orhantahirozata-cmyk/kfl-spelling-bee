/* İki pencerenin ortak çizimleri */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ARI = `<svg class="ari" viewBox="0 0 120 120" aria-hidden="true"><path d="M60 4 108.5 32v56L60 116 11.5 88V32Z" fill="#FFC21A" stroke="#1C160C" stroke-width="5" stroke-linejoin="round"/><g stroke="#1C160C" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M53 33c-2-8-7-11-12-11M67 33c2-8 7-11 12-11" fill="none"/><path d="M47 56C30 40 17 48 21 60c3 10 17 12 27 6ZM73 56c17-16 30-8 26 4-3 10-17 12-27 6Z" fill="#fff"/><path d="M60 100c-11-6-17-18-17-29 0-10 7-17 17-17s17 7 17 17c0 11-6 23-17 29Z" fill="#FFE08A"/><circle cx="60" cy="43" r="12" fill="#1C160C"/></g><path d="M44 66h32l1 8H43ZM46 82h28l-5 9H51Z" fill="#1C160C"/><circle cx="55.500" cy="42" r="2.600" fill="#fff"/><circle cx="64.500" cy="42" r="2.600" fill="#fff"/></svg>`;
const petek = s => `<span class="petek${s.length > 9 ? ' uzun' : ''}" aria-label="${esc(s)}">${[...s].map((h, i) => `<i style="--i:${i}">${esc(h.toLocaleUpperCase('en'))}</i>`).join('')}</span>`;
const kisi = (T, id) => T.isimler[id] || { ad: 'Silinmiş', sinif: '' };

function tabloHTML(T, tikla) {
  const taraf = (m, y) => {
    const id = m[y]; if (id === null) return `<div class="tk bos">${m.bay ? 'Rakipsiz geçti' : 'Belli değil'}</div>`;
    const k = kisi(T, id);
    return `<div class="tk${m.kazanan === y ? ' galip' : m.kazanan ? ' yenik' : ''}"><span>${esc(k.ad)}</span><small>${esc(k.sinif)}</small><b>${m.skor ? m.skor[y === 'a' ? 0 : 1] : ''}</b></div>`;
  };
  const kutu = (m, yol) => {
    const hazir = m.a !== null && m.b !== null, ac = tikla && hazir;
    return `<${ac ? 'button' : 'div'} class="mk${hazir && !m.kazanan ? ' hazir' : ''}${m.bay ? ' bay' : ''}" ${ac ? `data-is="macAc" data-v="${yol}"` : ''}>${taraf(m, 'a')}${taraf(m, 'b')}</${ac ? 'button' : 'div'}>`;
  };
  return `<div class="tablo">${T.turlar.map((t, i) => `<section class="tur"><h3>${Core.turAdi(T, i)}</h3><div class="slotlar">${t.map((m, j) => `<div class="slot">${kutu(m, i + '-' + j)}</div>`).join('')}</div></section>`).join('')}
  ${T.ucuncu ? `<section class="tur ayri"><h3>Üçüncülük maçı</h3><div class="slotlar"><div class="slot">${kutu(T.ucuncu, 'u')}</div></div></section>` : ''}</div>`;
}
function kursuHTML(T) {
  const s = Core.siralama(T); if (!s) return '';
  const k = kisi(T, s.bir), i = kisi(T, s.iki);
  return `<div class="kursu"><div class="sampiyon">${ARI}<div><small>Şampiyon</small><strong>${esc(k.ad)}</strong><span>${esc(k.sinif)}</span></div></div>
  <div class="derece"><small>İkinci</small><strong>${esc(i.ad)}</strong><span>${esc(i.sinif)}</span></div>
  ${s.uc.map(x => `<div class="derece"><small>Üçüncü</small><strong>${esc(kisi(T, x).ad)}</strong><span>${esc(kisi(T, x).sinif)}</span></div>`).join('')}</div>`;
}
/* Puan petekleri: hedefe kadar dolan hücreler ya da kalan can */
function gostergeHTML(d, k) {
  if (k.kazanma === 'can') { const n = Math.max(0, k.can - d.yanlis); return k.can > 12 ? `<p class="kalan">${n} hak kaldı</p>` : `<div class="hucreler" title="${n} hak kaldı">${Array.from({ length: k.can }, (_, i) => `<i class="${i < n ? 'dolu' : ''}"></i>`).join('')}</div>`; }
  if (k.kazanma === 'puan' && k.hedef <= 12) return `<div class="hucreler">${Array.from({ length: k.hedef }, (_, i) => `<i class="${i < d.puan ? 'dolu' : ''}"></i>`).join('')}</div>`;
  return '';
}
function kuralOzet(k) {
  const f = k.fark > 1 && k.kazanma === 'puan' ? `, en az ${k.fark} farkla` : '';
  const a = k.kazanma === 'puan' ? `${k.hedef} puana ilk ulaşan kazanır${f}` : k.kazanma === 'tur' ? `${k.turSayisi} tur sonunda önde olan kazanır` : `${k.can} yanlış yapan elenir`;
  return `${a} · ${k.oynanis === 'ortak' ? 'Aynı kelime' : 'Sırayla'}${k.sure ? ` · ${k.sure} sn` : ''}${k.ceza ? ` · Yanlış −${k.ceza}` : ''}`;
}
