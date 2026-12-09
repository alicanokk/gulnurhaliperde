// Ortak halı kataloğu: 4 site de bunu okur (katalog/halilar.json + görseller + 3D modeller).
// Sitenin kendi uygulama.js'i: katalogEkle(VERI) ile listeye ekler, katalogSuz ile süzer.
// Süzgeç değerleri: "k:m:<marka>" (marka), "k:k:<koleksiyon>" (koleksiyon), "vizon" (eski düğme = Vizon markası).

let KAT = null;
const $ = (s, k = document) => k.querySelector(s);
const yay = (ad, detail) => dispatchEvent(new CustomEvent(ad, { detail }));

export async function katalogEkle(VERI) {
  try {
    KAT = await fetch("katalog/halilar.json").then((r) => r.json());
  } catch { return; }
  const kok = (p) => (p ? `katalog/${p}` : p);
  const yeni = KAT.halilar.map((h) => ({
    ...h, katalog: true, gorsel: kok(h.gorsel),
    olculer: h.olculer.map((o) => ({ ...o, glb: kok(o.glb), usdz: kok(o.usdz) })),
  }));
  // Görseli ve 3D'si olmayan eski Vizon yer tutucuları, gerçek Vizon ürünleri gelince gizlenir.
  if (yeni.some((h) => h.marka_id === "vizon")) VERI.halilar = VERI.halilar.filter((h) => h.koleksiyon !== "vizon");
  VERI.halilar.push(...yeni);
  cipler(VERI);
}

function cipler(VERI) {
  const kutu = $("#cipler");
  if (!kutu) return;
  const eski = kutu.querySelector('[data-suz="vizon"]');
  if (eski) eski.remove();
  for (const m of KAT.markalar) {
    const b = document.createElement("button");
    b.type = "button"; b.className = "cip"; b.dataset.suz = `k:m:${m.id}`;
    b.setAttribute("aria-pressed", "false");
    b.textContent = `${m.ad} (${m.sayi})`;
    b.onclick = () => yay("katalog-suz", b.dataset.suz);
    kutu.append(b);
  }
  const sec = document.createElement("select");
  sec.className = "kat-sec"; sec.id = "kat-sec"; sec.setAttribute("aria-label", "Koleksiyon seç");
  sec.hidden = true;
  sec.onchange = () => yay("katalog-suz", sec.value);
  kutu.after(sec);
  const st = document.createElement("style");
  st.textContent = `.kat-sec[hidden]{display:none}
#mv[hidden]{display:none!important}
#d-yer-tutucu{overflow:hidden}
#d-yer-tutucu .kat-yt-img{position:absolute;inset:16px;width:calc(100% - 32px);height:calc(100% - 32px);object-fit:contain;display:block}
.kat-sec{display:block;margin:.8rem 0 0;font:inherit;font-size:.95rem;padding:.55rem .9rem;border:1px solid currentColor;border-radius:999px;background:transparent;color:inherit;max-width:100%}
.kat-daha{display:block;margin:2rem auto 0;font:inherit;padding:.8rem 1.6rem;border:1px solid currentColor;border-radius:999px;background:transparent;color:inherit;cursor:pointer}
.kart .foto img[src*="katalog/img/"]{object-fit:contain}`;
  document.head.append(st);
  // Eski "Global Halı / vizon" bağlantıları (menü, alt bilgi) Vizon markasına gider.
  document.querySelectorAll('[data-suz="vizon"] sup').forEach((s) => { const m = KAT.markalar.find((x) => x.id === "vizon"); if (m) s.textContent = m.sayi; });
}

export function katalogSuz(VERI, suzgec) {
  if (!KAT) return suzgec === "vizon" ? VERI.halilar.filter((h) => h.koleksiyon === "vizon") : [];
  const sec = $("#kat-sec");
  let marka = null, kol = null;
  if (suzgec === "vizon") marka = "vizon";
  else if (suzgec.startsWith("k:m:")) marka = suzgec.slice(4);
  else if (suzgec.startsWith("k:k:")) { kol = suzgec.slice(4); marka = KAT?.koleksiyonlar.find((k) => k.id === kol)?.marka_id; }
  if (sec && KAT) {
    const kollar = KAT.koleksiyonlar.filter((k) => k.marka_id === marka);
    sec.hidden = !kollar.length;
    sec.innerHTML = `<option value="k:m:${marka}">Tüm koleksiyonlar</option>` +
      kollar.map((k) => `<option value="k:k:${k.id}">${k.ad} (${k.sayi})</option>`).join("");
    sec.value = kol ? `k:k:${kol}` : `k:m:${marka}`;
    document.querySelectorAll("#cipler .cip").forEach((c) => c.setAttribute("aria-pressed", String(c.dataset.suz === `k:m:${marka}` || (marka === "vizon" && c.dataset.suz === "vizon"))));
  }
  return VERI.halilar.filter((h) => h.katalog && (kol ? h.koleksiyon === kol : h.marka_id === marka));
}

export function katalogSecGizle() { const s = $("#kat-sec"); if (s) s.hidden = true; }

export function katalogNot(suzgec) {
  if (!KAT || !(suzgec === "vizon" || suzgec.startsWith("k:"))) return "";
  return "Görseller ve ölçüler üretici kataloğundan ve sitesinden alındı. 3D modeller katalog görseliyle, seçtiğiniz ölçüde gerçek boyutta hazırlandı. Stok, ebat ve fiyat için mağazaya sorun.";
}

export function dahaFazla(kutu, gosterilen, toplam) {
  document.querySelectorAll(".kat-daha").forEach((x) => x.remove());
  if (toplam <= gosterilen) return;
  const b = document.createElement("button");
  b.type = "button"; b.className = "kat-daha";
  b.textContent = `Daha fazla göster (${toplam - gosterilen})`;
  b.onclick = () => yay("katalog-daha");
  kutu.after(b);
}
