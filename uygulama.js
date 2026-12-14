import { Perde } from "./perde.js";

const $ = (s, k = document) => k.querySelector(s);
const $$ = (s, k = document) => [...k.querySelectorAll(s)];
const az = matchMedia("(prefers-reduced-motion: reduce)").matches;
const telefon = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform));
const yumusak = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const sinir = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/* ---------------- 1–2 · Açılış perdesi ---------------- */
const acilis = $("#acilis");
let kadife = null;
try { kadife = new Perde($("#perde-tuval"), { tur: "kadife" }); if (kadife.yok) kadife = null; } catch (e) { console.warn("Perde WebGL açılamadı:", e.message); kadife = null; }
if (/[?&]bekle/.test(location.search)) window.__kadife = kadife;
if (!kadife) {
  acilis.classList.add("kadifesiz");
  acilis.insertAdjacentHTML("afterbegin", '<div class="yedek-panel sol"></div><div class="yedek-panel sag"></div>');
}
addEventListener("pointermove", (e) => {
  if (!kadife || acildi) return;
  kadife.isikKaydir((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * -2 + 1);
}, { passive: true });

let acildi = false;
function perdeyiAc() {
  if (acildi) return; acildi = true;
  acilis.classList.add("aciliyor");
  const sure = az ? 600 : 2900, t0 = performance.now();
  if (kadife) {
    const adim = (t) => {
      const p = sinir((t - t0) / sure);
      kadife.acik = yumusak(p) * 1.0;
      if (p < 1) requestAnimationFrame(adim);
    };
    requestAnimationFrame(adim);
  }
  setTimeout(() => { document.body.classList.remove("kilitli"); document.body.classList.add("girdi"); gozle(); }, sure * 0.62);
  setTimeout(() => { acilis.classList.add("bitti"); }, sure + 300);
  setTimeout(() => { acilis.remove(); }, sure + 1200);
}
$("#acilis-gir").addEventListener("click", perdeyiAc);
addEventListener("wheel", perdeyiAc, { passive: true, once: true });
const tusla = (e) => { if (["Enter", " ", "ArrowDown", "PageDown"].includes(e.key)) { removeEventListener("keydown", tusla); perdeyiAc(); } };
addEventListener("keydown", tusla);
acilis.addEventListener("touchend", perdeyiAc, { passive: true });
acilis.addEventListener("click", (e) => { if (e.target === acilis || e.target.tagName === "CANVAS") perdeyiAc(); });
if (!/[?&]bekle/.test(location.search)) setTimeout(perdeyiAc, /^#(hali|perde)=/.test(location.hash) ? 700 : 4200);

/* ---------------- Üst çubuk + menü ---------------- */
const ust = $("#ust");
addEventListener("scroll", () => ust.classList.toggle("dolu", scrollY > 40), { passive: true });
const menuAc = $("#menu-ac"), menu = $("#menu");
menuAc.addEventListener("click", () => {
  const ac = menuAc.getAttribute("aria-expanded") !== "true";
  menuAc.setAttribute("aria-expanded", ac); menu.classList.toggle("acik", ac);
});
$$("#menu a").forEach((a) => a.addEventListener("click", () => { menuAc.setAttribute("aria-expanded", "false"); menu.classList.remove("acik"); }));

/* ---------------- Görünce belir ---------------- */
const gozcu = new IntersectionObserver((girdiler) => {
  for (const g of girdiler) if (g.isIntersecting) { g.target.classList.add("gorundu"); gozcu.unobserve(g.target); if (g.target.matches(".sayilar")) sayilariSay(g.target); }
}, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
function gozle(kok = document) { $$(".gor:not(.gorundu)", kok).forEach((el) => gozcu.observe(el)); }

function sayilariSay(kutu) {
  $$("b[data-say]", kutu).forEach((b) => {
    const son = +b.dataset.say, t0 = performance.now(), sure = 1600;
    const adim = (t) => { const p = sinir((t - t0) / sure); b.textContent = Math.round(son * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(adim); };
    if (az) b.textContent = son; else requestAnimationFrame(adim);
  });
}

/* ---------------- 4 · Halılar ---------------- */
// «./» ile başlayan yollar bu sitenin kendi dosyaları (mağaza halıları), diğerleri ortak katalog.
const kok = (p) => (p ? (p.startsWith("./") ? p : `katalog/${p}`) : p);
let KAT = null, liste = [], gosterilen = 0;
const durum = { marka: "hepsi", koleksiyon: "hepsi", yalniz3d: false };
const PARTI = 24;
const uc = (h) => h.olculer.some((o) => o.glb);
const olculu = (o) => o && o.en && o.boy;
// Katalogda bazı adlar «Bubble BUBBLE Antrasit» gibi tekrarlı; ekranda tek yazılır (veri değişmez).
const adi = (h) => h.ad.replace(/^(\S+)\s+\1(?=\s|$)/i, "$1");
// Görsel alt metni: marka + ad («Aris Halı Retro 7100 Kiremit»); «halı» sözcüğü yoksa sona eklenir. Mağaza halılarında marka yazılmaz.
const haliAlt = (h) => {
  const t = [h.marka && h.marka !== "Mağazadan" ? h.marka : "", adi(h)].filter(Boolean).join(" ");
  return t.toLocaleLowerCase("tr").includes("halı") ? t : `${t} halı`;
};

async function katalogYukle() {
  try { KAT = await fetch("katalog/halilar.json").then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }); }
  catch { $("#zemin").innerHTML = '<p class="bos">Katalog şu an yüklenemedi. Lütfen sayfayı yenileyin.</p>'; return; }
  // Mağazada çekilen halılar (veri/magaza-halilar.json) katalogun başına eklenir; ortak katalog dosyası değişmez.
  try {
    const M = await jsonAl("veri/magaza-halilar.json");
    KAT.halilar = [...M.halilar, ...KAT.halilar];
    KAT.markalar = [M.marka, ...KAT.markalar];
  } catch { /* mağaza halıları yüklenemezse katalog yine açılır */ }
  const m = $("#markalar");
  const dugme = (id, ad, sayi) => `<button type="button" role="tab" data-marka="${id}" aria-selected="${id === "hepsi"}">${ad}<sup>${sayi}</sup></button>`;
  m.innerHTML = dugme("hepsi", "Tümü", KAT.halilar.length) + KAT.markalar.map((x) => dugme(x.id, x.ad, x.sayi)).join("");
  m.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    durum.marka = b.dataset.marka; durum.koleksiyon = "hepsi";
    $$("button", m).forEach((x) => x.setAttribute("aria-selected", x === b));
    koleksiyonlariKur(); suz();
  });
  $("#koleksiyon").addEventListener("change", (e) => { durum.koleksiyon = e.target.value; suz(); });
  $("#yalniz3d").addEventListener("change", (e) => { durum.yalniz3d = e.target.checked; suz(); });
  $("#daha").addEventListener("click", () => ciz(PARTI));
  koleksiyonlariKur(); suz();
  odamdaKur();
  const hs = location.hash.match(/^#hali=(.+)$/);
  if (hs) { const h = KAT.halilar.find((x) => x.id === decodeURIComponent(hs[1])); if (h) setTimeout(() => detayAc(h), 1400); }
}

function koleksiyonlariKur() {
  const s = $("#koleksiyon");
  const kol = KAT.koleksiyonlar.filter((k) => durum.marka === "hepsi" || k.marka_id === durum.marka);
  const markaAd = Object.fromEntries(KAT.markalar.map((m) => [m.id, m.ad]));
  s.innerHTML = `<option value="hepsi">Tüm koleksiyonlar</option>` +
    kol.map((k) => `<option value="${k.id}">${k.ad}${durum.marka === "hepsi" ? " · " + markaAd[k.marka_id] : ""} (${k.sayi})</option>`).join("");
  s.value = "hepsi";
}

function suz() {
  liste = KAT.halilar.filter((h) =>
    (durum.marka === "hepsi" || h.marka_id === durum.marka) &&
    (durum.koleksiyon === "hepsi" || h.koleksiyon === durum.koleksiyon) &&
    (!durum.yalniz3d || uc(h)));
  $("#zemin").innerHTML = ""; gosterilen = 0;
  if (!liste.length) $("#zemin").innerHTML = '<p class="bos">Bu seçimde halı yok.</p>';
  ciz(PARTI);
}

function ciz(n) {
  const z = $("#zemin");
  const parca = liste.slice(gosterilen, gosterilen + n);
  const frag = document.createDocumentFragment();
  parca.forEach((h, i) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "hali gor"; b.dataset.id = h.id;
    b.style.transitionDelay = `${(i % 4) * 70}ms`;
    const kol = KAT.koleksiyonlar.find((k) => k.id === h.koleksiyon);
    b.innerHTML = `<div class="hali-yer"><div class="hali-govde"><img alt="${haliAlt(h).replace(/"/g, "&quot;")}" loading="lazy" decoding="async" src="${kok(h.gorsel)}"></div></div>
      <div class="hali-bilgi"><span class="hali-ad">${adi(h)}</span>
      <span class="hali-alt"><span>${h.marka}${kol ? " · " + kol.ad : ""}</span>${uc(h) ? '<span class="rozet">3D</span>' : ""}</span></div>`;
    const img = b.querySelector("img");
    const ok = () => img.classList.add("yuklendi");
    img.complete ? ok() : img.addEventListener("load", ok, { once: true });
    let deneme = 0;
    img.addEventListener("error", () => {   // geçici ağ hatasında kart silinmez: iki kez yeniden dener
      if (deneme++ < 2) setTimeout(() => { img.src = kok(h.gorsel) + `?d=${deneme}`; }, 800 * deneme);
      else b.classList.add("gorselsiz");
    });
    b.addEventListener("click", () => detayAc(h));
    frag.append(b);
  });
  z.append(frag);
  gosterilen += parca.length;
  $("#daha").hidden = gosterilen >= liste.length;
  $("#sayac").textContent = liste.length ? `${liste.length} halıdan ${gosterilen} gösteriliyor` : "";
  gozle(z);
}

/* ---------------- Halı penceresi ---------------- */
const detay = $("#detay"), dmv = $("#d-mv");
let secili = null, seciliOlcu = null, gorunum = "gorsel", yerelAdres = null, elleGorsel = false;

function detayAc(h) {
  secili = h;
  const kol = KAT.koleksiyonlar.find((k) => k.id === h.koleksiyon);
  $("#d-marka").textContent = `${h.marka}${kol ? " · " + kol.ad : ""}`;
  $("#d-ad").textContent = adi(h);
  $("#d-aciklama").textContent = h.aciklama || "";
  $("#d-kaynak").textContent = h.kaynak_kisa || "";
  $("#d-img").src = kok(h.gorsel); $("#d-img").alt = haliAlt(h);
  const vars = h.olculer.find((o) => o.en === h.varsayilan_olcu?.[0] && o.boy === h.varsayilan_olcu?.[1] && o.glb) || h.olculer.find((o) => o.glb) || h.olculer[0];
  $("#d-olculer").innerHTML = h.olculer.map((o, i) => olculu(o)
    ? `<button type="button" data-i="${i}">${o.yaklasik ? "~" : ""}${o.en} × ${o.boy}${o.glb ? '<span class="uc">3D</span>' : ""}</button>`
    : `<span class="olcu-sor">${o.etiket || "Ölçü için mağazaya sorun"}</span>`).join("");
  $$("#d-olculer button").forEach((b) => b.addEventListener("click", () => olcuSec(h.olculer[+b.dataset.i])));
  const wa = `Merhaba, sitedeki şu halıyı sormak istiyorum: ${adi(h)} (${h.marka}${h.kod ? ", kod " + h.kod : ""}).`;
  $("#d-wa").href = `https://wa.me/905415702938?text=${encodeURIComponent(wa)}`;
  olcuSec(vars, true);
  detay.hidden = false;
  document.documentElement.style.overflow = "hidden";
  history.replaceState(null, "", `#hali=${encodeURIComponent(h.id)}`);
  $("#d-kapat").focus({ preventScroll: true });
}

function olcuSec(o, ilk = false) {
  seciliOlcu = o;
  $$("#d-olculer button").forEach((b) => b.classList.toggle("secili", secili.olculer[+b.dataset.i] === o));
  const var3d = !!o?.glb;
  $("#d-gecis [data-g='3d']").disabled = !var3d;
  $("#d-ar").disabled = !var3d;
  $("#d-qr").hidden = true;
  if (!olculu(o)) $("#d-durum").textContent = "Bu halının ölçüleri katalogda yazmıyor; ölçü için mağazaya sorun.";
  else if (var3d) $("#d-durum").textContent = `${o.yaklasik ? "Yaklaşık " : ""}${o.en} × ${o.boy} cm · 3D ve «Odamda gör» hazır.`;
  else $("#d-durum").textContent = `${o.en} × ${o.boy} cm için 3D model yok; görsel gösteriliyor.`;
  if (var3d) {
    const yeni = kok(o.glb);
    // aynı model yeniden verilirse «load» gelmez; yükleniyor durumu yalnız kaynak değişince
    // (src özniteliğe yansımaz, getAttribute hep null döner: karşılaştırma özellikle yapılır)
    if (dmv.src !== yeni) { $(".d-sahne").classList.add("yukleniyor"); dmv.src = yeni; }
    dmv.setAttribute("ios-src", kok(o.usdz));
  }
  // halı açılınca 3D modeli varsa doğrudan 3D (telefonda da); ölçü değişince kullanıcının seçimi korunur
  if (ilk) elleGorsel = false;
  gorunumSec(var3d && !elleGorsel ? "3d" : "gorsel");
}

function gorunumSec(g) {
  if (g === "3d" && !seciliOlcu?.glb) g = "gorsel";
  gorunum = g;
  dmv.hidden = g !== "3d"; $("#d-gorsel").hidden = g === "3d";
  $$("#d-gecis button").forEach((b) => b.classList.toggle("secili", b.dataset.g === g));
}
$$("#d-gecis button").forEach((b) => b.addEventListener("click", () => { elleGorsel = b.dataset.g === "gorsel"; gorunumSec(b.dataset.g); }));
dmv.addEventListener("load", () => $(".d-sahne").classList.remove("yukleniyor"));
// model açılamazsa boş kutu kalmasın: fotoğrafa dön
dmv.addEventListener("error", () => { $(".d-sahne").classList.remove("yukleniyor"); gorunumSec("gorsel"); });

function detayKapat() {
  detay.hidden = true; document.documentElement.style.overflow = "";
  // kaynak silinmez: gizli model-viewer'da kaynak değişimi «rAF timed out» uyarısı verir
  history.replaceState(null, "", location.pathname + location.search);
}
$("#d-kapat").addEventListener("click", detayKapat);
$("#d-kapat-arka").addEventListener("click", detayKapat);
addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  if (!$("#isik").hidden) { isikKapat(); return; }
  if (!detay.hidden) detayKapat();
  if (!$("#pdetay").hidden) perdeKapat();
});

async function qrAdres(iz) {
  let taban = location.origin + location.pathname;
  if (/^(localhost|127\.)/.test(location.hostname)) {
    try {
      yerelAdres ??= new URL((await (await fetch("veri/ag.json")).json()).url).hostname;
      taban = `${location.protocol}//${yerelAdres}:${location.port}${location.pathname}`;
    } catch { /* yerel ağ adresi yok */ }
  }
  return `${taban}${typeof iz === "string" ? iz : "#hali=" + encodeURIComponent(iz.id)}`;
}
async function qrCiz(kutu, iz) {
  if (typeof qrcode !== "function") return;
  const q = qrcode(0, "M"); q.addData(await qrAdres(iz)); q.make();
  kutu.innerHTML = q.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
}

$("#d-ar").addEventListener("click", async () => {
  if (!seciliOlcu?.glb) return;
  if (telefon) {
    gorunumSec("3d");
    await dmv.updateComplete;
    if (dmv.canActivateAR) dmv.activateAR();
    else $("#d-durum").textContent = "Bu telefonda «Odamda gör» açılamadı. Android'de Chrome, iPhone'da Safari ile deneyin.";
  } else {
    await qrCiz($("#d-qr-kod"), secili);
    $("#d-qr").hidden = false;
  }
});

/* ---------------- 5 · Odamda gör ---------------- */
function odamdaKur() {
  const mv = $("#odamda-mv");
  const h = KAT.halilar.find((x) => x.id === "aris-7100-kiremit" && uc(x)) || KAT.halilar.find(uc);
  if (!h) return;
  const o = h.olculer.find((x) => x.glb && x.en === h.varsayilan_olcu?.[0] && x.boy === h.varsayilan_olcu?.[1]) || h.olculer.find((x) => x.glb);
  mv.src = kok(o.glb); mv.setAttribute("ios-src", kok(o.usdz));
  $("#odamda-ad").textContent = adi(h);
  $("#odamda-olcu").textContent = `${o.en} × ${o.boy} cm · gerçek ölçü`;
  $("#odamda-ar").addEventListener("click", async () => {
    if (telefon) { await mv.updateComplete; if (mv.canActivateAR) mv.activateAR(); else detayAc(h); }
    else { await qrCiz($("#odamda-qr-kod"), h); $("#odamda-qr").hidden = false; }
  });
}

/* ---------------- 7 · Perde ---------------- */
// Ad ve görsel: Gülnur'un önceki sitesindeki 45 perde kategorisi (site-tam/uygulama.js PERDELER). Ürün, fiyat, renk uydurulmaz.
// Son alan: 3D/AR model türü (veri/perde-modeller.json); yalnız geometrisi bu türe uyanlarda var.
const PERDE_GRUPLAR = [["perde", "Perdeler"], ["motorlu", "Motorlu"], ["fon", "Fon kumaşlar"], ["aksesuar", "Aksesuarlar"]];
const PERDELER = [
  ["perde", "Tül Perdeler", "magaza/perde/tul-02.jpg"],   // mağazada çekilmiş tül (Alican'ın fotoğrafı)
  ["perde", "Zebra Perdeler", "p-1792177673.jpg", "zebra"],
  ["perde", "Stor Perdeler", "p-1792177709.jpg", "stor"],
  ["perde", "Ahşap Jaluzi Perdeler", "p-1792177760.jpg", "ahsap"],
  ["perde", "Plise Perdeler", "p-1792177804.jpg", "plise"],
  ["perde", "Tül Dikey Perdeler", "p-1792177836.jpg"],
  ["perde", "Blackout Perdeler", "p-1792177876.jpg"],
  ["perde", "Sun Screen Perdeler", "p-1792177916.jpg", "stor"],
  ["perde", "Çiftli Tül Stor Perdeler", "p-1792177958.jpg", "zebra"],
  ["perde", "Silüet Perdeler", "p-1792178008.jpg"],
  ["perde", "İp Perdeler", "p-1792178116.jpg"],
  ["motorlu", "Motorlu Tül Fon", "p-1792089078.jpg"],
  ["motorlu", "Motorlu Ahşap Jaluzi", "p-1792178325.jpg", "ahsap"],
  ["motorlu", "Motorlu Plise", "p-1792178404.jpg", "plise"],
  ["motorlu", "Motorlu Zebra", "p-1792178437.jpg", "zebra"],
  ["motorlu", "Motorlu Stor", "p-1792178478.jpg", "stor"],
  ["motorlu", "Motorlu Lazer Kesim", "p-1792178517.jpg"],
  ["motorlu", "Motorlu Metal Jaluzi", "p-1792178580.jpg", "metal"],
  ["motorlu", "Motorlu PVC Dikey", "p-1792178617.jpg"],
  ["motorlu", "Motorlu Screen Stor", "p-1792178664.jpg", "stor"],
  ["motorlu", "Motorlu Tül Dikey", "p-1792178705.jpg"],
  ["motorlu", "Motorlu Blackout Stor", "p-1792178775.jpg", "stor"],
  ["motorlu", "Motorlu Projeksiyon", "p-1792178840.jpg"],
  ["motorlu", "Motorlu Zip", "p-1792178878.jpg"],
  ["motorlu", "Motorlu Sahne Perdeleri", "p-1792178924.jpg"],
  ["motorlu", "Motorlu Baskılı", "p-1792178993.jpg"],
  ["motorlu", "Motorlu Honeycomb", "p-1792179035.jpg"],
  ["fon", "Düz Fon Kumaşlar", "magaza/perde/fon-03.jpg"],   // mağazada çekilmiş düz fon kumaş
  ["fon", "Desenli Fon Kumaşlar", "p-1792173429.jpg"],
  ["fon", "Blackout Karartma", "p-1792173462.jpg"],
  ["fon", "Yeni Fon Perdeler", "p-1792173583.jpg"],
  ["fon", "Çift Renkli Fon Kumaşlar", "p-1792173628.jpg"],
  ["fon", "Şönil Fon Kumaşlar", "p-1792173681.jpg"],
  ["fon", "Desenli Fon Kumaşlar II", "p-1792173720.jpg"],
  ["fon", "Ducuk Fon Perdeler", "p-1792173755.jpg"],
  ["fon", "Baskılı Fon Perdeler", "p-1792173790.jpg"],
  ["aksesuar", "Braçol Perde Bağı", "p-1792089158.jpg"],
  ["aksesuar", "Perde Sarkıt", "p-1792179295.jpg"],
  ["aksesuar", "Renso (Fon Bağlama Demiri)", "p-1792179328.jpg"],
  ["aksesuar", "Kordon Fon Toplama Kordonu", "p-1792179355.jpg"],
  ["aksesuar", "Perde Tokası", "p-1792179388.jpg"],
  ["aksesuar", "Perde Zinciri", "p-1792179416.jpg"],
  ["aksesuar", "Perde Mandalı", "p-1792179445.jpg"],
  ["aksesuar", "Perde Püskülü", "p-1792179472.jpg"],
  ["aksesuar", "Hayalet Kol Bağı", "p-1792179574.jpg"],
].map(([grup, ad, gorsel, tur]) => ({
  grup, ad, tur, magaza: gorsel.startsWith("magaza/"), gorsel: gorsel.startsWith("magaza/") ? `img/${gorsel}` : `img/perde/${gorsel}`,
  id: ad.toLocaleLowerCase("tr").replace(/ç/g, "c").replace(/ğ/g, "g").replace(/ı/g, "i").replace(/ö/g, "o").replace(/ş/g, "s").replace(/ü/g, "u").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
}));
const STORLAR = ["Stor Perdeler", "Motorlu Stor", "Motorlu Screen Stor", "Motorlu Blackout Stor", "Çiftli Tül Stor Perdeler"];
const grupAd = { ...Object.fromEntries(PERDE_GRUPLAR), tul: "Tül kumaşlar" };
let PM = null, perdeGrup = "perde";
// Tül ve fon kumaşları (veri/tul-fon-modeller.json): mağaza fotoğrafından kesilmiş dokuyla pileli perde modeli.
// Her kumaş ayrı «tür» olarak PM.turler'e katılır (kendi en/boy listesiyle); kart ve pencere mevcut perde akışını kullanır.
let TULFON = [];
let tulfonHazir;
const tulfonSoz = new Promise((coz) => { tulfonHazir = coz; });
const ps = { p: null, en: 120, boy: 160, gorunum: "gorsel", renk: 0 };
// Stor/zebra renkleri: Alican'ın mağaza kartelası fotoğraflarından (veri/stor-renkler.json). Kod/ad uydurulmaz.
let RENKLER = [];
const renkli = (p) => (p?.tur === "stor" || p?.tur === "zebra") && RENKLER.length > 0;
const pmv = $("#pd-mv"), pdetay = $("#pdetay");

function perdeKarti(p, sinif = "pkart") {
  const b = document.createElement("button");
  b.type = "button"; b.className = `${sinif} gor`; b.dataset.id = p.id;
  b.innerHTML = `<span class="pkart-gorsel"><img alt="${(p.gorselAlt || p.ad).replace(/"/g, "&quot;")}" loading="lazy" decoding="async" src="${p.gorsel}"></span>
    <span class="pkart-bilgi"><span class="pkart-ad">${p.ad}</span>
    <span class="hali-alt"><span>${grupAd[p.grup]}</span>${p.tur && PM ? '<span class="rozet">Odamda gör</span>' : ""}</span>${sinif.includes("pkart-stor") && renkli(p)
      ? `<span class="pkart-renkler" aria-label="${RENKLER.length} renk">${RENKLER.slice(0, 8).map((r) => `<i style="background:${r.hex}"></i>`).join("")}${RENKLER.length > 8 ? `<small>+${RENKLER.length - 8} renk</small>` : ""}</span>` : ""}</span>`;
  b.addEventListener("click", () => perdeAc(p));
  return b;
}

const jsonAl = (u) => fetch(u).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); });
async function perdeYukle() {
  const [pm, rk, tf] = await Promise.allSettled([jsonAl("veri/perde-modeller.json"), jsonAl("veri/stor-renkler.json"), jsonAl("veri/tul-fon-modeller.json")]);
  PM = pm.status === "fulfilled" ? pm.value : null;
  if (!PM) console.info("Perde 3D listesi yüklenemedi; perdeler görselle gösterilir.");
  if (tf.status === "fulfilled" && tf.value?.turler) {
    PM ||= { enler: tf.value.enler, boylar: tf.value.boylar, turler: {} };
    TULFON = Object.entries(tf.value.turler).map(([k, t]) => {
      PM.turler[k] = { ad: t.ad, modeller: t.modeller, enler: tf.value.enler, boylar: tf.value.boylar };
      return { id: k, grup: t.grup, ad: t.ad, tur: k, kumas: true, opak: t.opak, magaza: true, gorsel: t.gorsel, gorselAlt: t.gorsel_alt };
    });
  } else console.info("Tül ve fon kumaş modelleri yüklenemedi; fotoğraf şeridi gösterilir.");
  tulfonHazir(TULFON.length > 0);
  RENKLER = rk.status === "fulfilled" ? rk.value.renkler || [] : [];
  $("#pd-renkler").innerHTML = RENKLER.map((r, i) =>
    `<button type="button" data-renk="${i}" aria-label="${r.ad}" aria-pressed="false" title="${r.ad}" style="background:${r.hex}"></button>`).join("");
  $$("#pd-renkler button").forEach((b) => b.addEventListener("click", () => renkSec(+b.dataset.renk)));
  const g = $("#perde-gruplar");
  g.innerHTML = PERDE_GRUPLAR.map(([id, ad]) =>
    `<button type="button" role="tab" data-grup="${id}" aria-selected="${id === perdeGrup}">${ad}<sup>${PERDELER.filter((p) => p.grup === id).length}</sup></button>`).join("");
  g.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    perdeGrup = b.dataset.grup;
    $$("button", g).forEach((x) => x.setAttribute("aria-selected", x === b));
    perdeCiz();
  });
  const sl = $("#stor-liste");
  STORLAR.forEach((ad) => sl.append(perdeKarti(PERDELER.find((p) => p.ad === ad), "pkart pkart-stor")));
  if (TULFON.length) {
    const tz = $("#tf-izgara");
    TULFON.forEach((p) => tz.append(perdeKarti(p)));
    $("#tf-serit").hidden = false;
    gozle($("#tf-serit"));
  }
  perdeCiz();
  gozle($("#perde"));
  const hs = location.hash.match(/^#perde=([^&]+)(?:&en=(\d+)&boy=(\d+))?(?:&renk=(\d+))?$/);
  if (hs) {
    const p = [...PERDELER, ...TULFON].find((x) => x.id === decodeURIComponent(hs[1]));
    if (hs[4] && RENKLER[+hs[4]]) ps.renk = +hs[4];
    if (p) setTimeout(() => perdeAc(p, hs[2] && +hs[2], hs[3] && +hs[3]), 1400);
  }
}

function perdeCiz() {
  const z = $("#perde-izgara");
  z.innerHTML = "";
  const liste = PERDELER.filter((p) => p.grup === perdeGrup);
  liste.forEach((p, i) => { const k = perdeKarti(p); k.style.transitionDelay = `${(i % 4) * 70}ms`; z.append(k); });
  const uc = liste.filter((p) => p.tur && PM).length;
  $("#perde-sayac").textContent = `${liste.length} çeşit${uc ? ` · ${uc} tanesi 3D ve «Odamda gör» ile` : ""}`;
  gozle(z);
}

const modelVar = (p) => !!(p?.tur && PM?.turler?.[p.tur]);
function perdeAc(p, en, boy) {
  ps.p = p;
  $("#pd-grup").textContent = grupAd[p.grup];
  $("#pd-ad").textContent = p.ad;
  $("#pd-img").src = p.gorsel; $("#pd-img").alt = p.ad;
  const uc = modelVar(p);
  $("#pd-olcu-kutu").hidden = !uc;
  $("#pd-ornek").hidden = !uc;
  $("#pd-renk-kutu").hidden = !(uc && renkli(p));
  $("#pd-kaynak").textContent = p.kumas
    ? "Görsel: Gülnur Halı & Perde mağazasında çekildi. 3D modeldeki doku bu fotoğraftan kesildi; doku ölçeği ve renk ekranda yaklaşık görünür."
    : p.magaza
    ? "Görsel: Gülnur Halı & Perde mağazasında çekildi."
    : `Görsel: Gülnur Halı & Perde'nin önceki sitesi.${uc ? " 3D model ölçüye göre hazırlanmış örnektir." : ""}`;
  $("#pd-ar").disabled = !uc;
  $("#pd-gecis [data-g='3d']").disabled = !uc;
  $("#pd-qr").hidden = true;
  pdetay.hidden = false;   // önce pencere görünür olsun: gizli model-viewer'a kaynak verilmez
  // Açık renk tül: mağaza fotoğraflarında arkası koyu kumaş; aynı zeminde göster ki ağ gözü ve desen okunsun.
  // Koyu iplikli tül (tul-03) açık zeminde kalır. «Odamda gör» bundan etkilenmez (gerçek duvar).
  pmv.dataset.zemin = p.kumas && !p.opak ? (p.id === "tul-03" ? "acik" : "koyu") : "";
  if (uc) {
    const tur = PM.turler[p.tur];
    const enler = tur.enler || PM.enler, boylar = tur.boylar || PM.boylar;
    $("#pd-aciklama").textContent = p.kumas
      ? `Mağazamızda çektiğimiz ${p.opak ? "fon kumaşı" : "tülü"} pileli perde olarak görün: ${p.ad}. Eni seçin; model o ölçüde açılır, «Odamda gör» ile duvarınıza gerçek boyutunda asılır. Kumaş ve renk mağazada seçilir, ekranda yaklaşık görünür.`
      : `3D model: ${tur.ad}. Pencerenize en yakın eni ve boyu seçin; model o ölçüde açılır, «Odamda gör» ile duvarınıza gerçek boyutunda asılır.`;
    if (enler.includes(en)) ps.en = en; else if (!enler.includes(ps.en)) ps.en = enler.includes(200) ? 200 : enler[0];
    if (boylar.includes(boy)) ps.boy = boy; else if (!boylar.includes(ps.boy)) ps.boy = boylar[boylar.length - 1];
    $("#pd-enler").innerHTML = enler.map((e) => `<button type="button" data-en="${e}">${e}</button>`).join("");
    $("#pd-boylar").innerHTML = boylar.map((b) => `<button type="button" data-boy="${b}">${b}</button>`).join("");
    $$("#pd-enler button").forEach((b) => b.addEventListener("click", () => { ps.en = +b.dataset.en; perdeOlcu(); }));
    $$("#pd-boylar button").forEach((b) => b.addEventListener("click", () => { ps.boy = +b.dataset.boy; perdeOlcu(); }));
    ps.gorunum = telefon ? "gorsel" : "3d";
    renkSec(ps.renk, false);
    perdeOlcu();
    perdeGorunum(ps.gorunum);
  } else {
    $("#pd-aciklama").textContent = p.grup === "aksesuar"
      ? "Çeşit ve renk için mağazaya sorun."
      : "Bu çeşidin 3D modeli yok; kumaşı, modeli ve ölçüyü mağazada birlikte seçebilirsiniz.";
    $("#pd-durum").textContent = "";
    ps.model = null;
    perdeGorunum("gorsel");
  }
  perdeWa();
  document.documentElement.style.overflow = "hidden";
  history.replaceState(null, "", perdeIz());
  $("#pd-kapat").focus({ preventScroll: true });
}

const perdeIz = () => `#perde=${encodeURIComponent(ps.p.id)}${modelVar(ps.p) ? `&en=${ps.en}&boy=${ps.boy}${renkli(ps.p) ? `&renk=${ps.renk}` : ""}` : ""}`;
function perdeWa() {
  const p = ps.p, uc = modelVar(p);
  const ek = uc ? ` (yaklaşık ${ps.en} × ${ps.boy} cm${renkli(p) ? `, renk: ${RENKLER[ps.renk].ad}` : ""})` : "";
  $("#pd-wa").href = `https://wa.me/905415702938?text=${encodeURIComponent(`Merhaba, sitedeki şu perdeyi sormak istiyorum: ${p.ad}${ek}.`)}`;
}

// Renk: kumaş malzemesinin baseColorFactor'ı değişir; profil (kasa/boru) ve zincir değişmez.
// GLB malzemeleri (modeller/perde/*.glb): stor = profil, kumas, zincir · zebra = profil, kumas, tul, zincir.
// GLB'deki «kumas» dokusu bejdir; model yüklenince açık gri «nötr» dokuyla (img/perde/kumas-notr-*.png, aynı örgü) değiştirilir,
// çarpan = doğrusal(hedef) / doğrusal(nötr ortalama). Nötr ortalama kartelanın en açık renginden açık olduğu için çarpan hep ≤ 1
// (glTF baseColorFactor [0,1]); iPhone'da kurulan USDZ ya da başka görüntüleyici kırpınca açık renkler bej kalmaz.
// iPhone: ios-src verilmediği için model-viewer USDZ'yi o anki sahneden kurar; renk AR'a taşınır.
const NOTR = { stor: "img/perde/kumas-notr-stor.png", zebra: "img/perde/kumas-notr-zebra.png" };
const DOKU_ORT = { stor: [240.6, 240.6, 240.6], zebra: [240.4, 240.4, 240.4] };   // nötr 256 px dokuların ortalaması (sRGB ≈240; eski bej hesabıyla aynı parlaklığı verecek biçimde ayarlı)
const DOKU_BEJ = { stor: [212, 201, 181], zebra: [205, 198, 182] };   // nötr doku yüklenemezse: GLB'deki bej dokunun ortalaması
const dogrusal = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
const hexRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const notrDoku = {};             // tür → Promise<Texture>; her tür bir kez yüklenir, her yeni modelde yeniden kullanılır
const kumasDurum = new WeakMap(); // kumaş malzemesi → "notr" | "bej" | "bekliyor"
function notrTak(m, tur) {
  const model = pmv.model;
  kumasDurum.set(m, "bekliyor");
  (notrDoku[tur] ||= pmv.createTexture(NOTR[tur]).then((t) => {
    t.sampler.setWrapS(10497); t.sampler.setWrapT(10497);   // GLB'deki gibi döşenir (REPEAT)
    t.sampler.setMinFilter(9987); t.sampler.setMagFilter(9729);
    return t;
  })).then((t) => {
    if (pmv.model !== model) return;
    m.pbrMetallicRoughness.baseColorTexture.setTexture(t);
    kumasDurum.set(m, "notr");
    renkUygula();
  }).catch(() => {
    delete notrDoku[tur];
    kumasDurum.set(m, "bej");
    console.info("Nötr kumaş dokusu yüklenemedi; GLB dokusuyla gösteriliyor.");
    renkUygula();
  });
}
function renkUygula() {
  if (!renkli(ps.p) || !pmv.model || pmv.src !== ps.model?.glb) return;
  const tur = ps.p.tur, hedef = hexRgb(RENKLER[ps.renk].hex);
  for (const m of pmv.model.materials) {
    const pbr = m.pbrMetallicRoughness;
    if (m.name === "kumas") {
      const d = kumasDurum.get(m);
      if (!d) { notrTak(m, tur); continue; }
      if (d === "bekliyor") continue;
      const doku = (d === "notr" ? DOKU_ORT : DOKU_BEJ)[tur];
      pbr.setBaseColorFactor([...hedef.map((c, i) => Math.min(1, dogrusal(c) / dogrusal(doku[i]))), 1]);
    } else if (m.name === "tul") pbr.setBaseColorFactor([...hedef.map(dogrusal), pbr.baseColorFactor[3]]);   // zebra tül bandı: aynı renk, saydamlık korunur
  }
}
pmv.addEventListener("load", renkUygula);   // ölçü değişip model yeniden yüklenince seçili renk yeniden uygulanır
function renkSec(i, guncelle = true) {
  if (!RENKLER[i]) i = 0;
  ps.renk = i;
  const r = RENKLER[i];
  $$("#pd-renkler button").forEach((b) => b.setAttribute("aria-pressed", +b.dataset.renk === i));
  if (r) $("#pd-renk-ad").textContent = r.ad;
  $("#pd-ornek").textContent = ps.p?.kumas ? "Kumaş ve renk mağazada seçilir · ekranda yaklaşık görünür"
    : renkli(ps.p) ? `${r.ad} · Renkler mağaza kartelamızdan, ekranda yaklaşık görünür` : "Örnek renk · kumaş mağazada seçilir";
  if (!guncelle) return;
  renkUygula();
  perdeWa();
  $("#pd-qr").hidden = true;
  if (!pdetay.hidden) history.replaceState(null, "", perdeIz());
}
function perdeOlcu() {
  const m = PM.turler[ps.p.tur].modeller[`${ps.en}x${ps.boy}`];
  $$("#pd-enler button").forEach((b) => b.classList.toggle("secili", +b.dataset.en === ps.en));
  $$("#pd-boylar button").forEach((b) => b.classList.toggle("secili", +b.dataset.boy === ps.boy));
  ps.model = m;
  if (ps.gorunum === "3d") modelYukle();
  $("#pd-durum").textContent = `${ps.en} × ${ps.boy} cm · 3D ve «Odamda gör» hazır. ${ps.p.kumas ? "Kumaş ve renk mağazada seçilir, ekranda yaklaşık görünür." : renkli(ps.p) ? "Kesin renk tonu mağazada görülür." : "Örnek renk; kumaş mağazada seçilir."}`;
  $("#pd-qr").hidden = true;
  perdeWa();
  if (!pdetay.hidden) history.replaceState(null, "", perdeIz());
}

// model yalnız 3D görünümdeyken yüklenir (gizli model-viewer'a kaynak verilmez)
let kumasKamera = false;   // kumaş modelleri geniş olabilir (300 cm): kamera ene göre uzaklaşır; öteki türlerde kamera eskisi gibi
function modelYukle() {
  if (ps.p?.kumas) { pmv.cameraOrbit = `14deg 86deg ${Math.min(8, Math.max(6.2, (ps.en / 100) * 2.4))}m`; kumasKamera = true; }
  else if (kumasKamera) { pmv.cameraOrbit = "14deg 86deg 6.2m"; kumasKamera = false; }
  if (!ps.model || pmv.getAttribute("src") === ps.model.glb) return;
  // iPhone: ios-src verilmez; model-viewer USDZ'yi GLB'den kendisi kurar ve ar-placement="wall" ile duvara bağlar.
  // Blender USDZ'lerinde (modeller/perde/*.usdz) dikey yerleşim bilgisi yok; Quick Look onları zemine koyabilir.
  pmv.src = ps.model.glb;
}
function perdeGorunum(g) {
  if (g === "3d" && !modelVar(ps.p)) g = "gorsel";
  ps.gorunum = g;
  if (g === "3d") modelYukle();
  pmv.hidden = g !== "3d"; $("#pd-gorsel").hidden = g === "3d";
  if (g === "3d") renkUygula();   // model zaten yüklüyse (aynı kaynak) 'load' gelmez
  $("#pd-ornek").hidden = g !== "3d";
  $$("#pd-gecis button").forEach((b) => b.classList.toggle("secili", b.dataset.g === g));
}
$$("#pd-gecis button").forEach((b) => b.addEventListener("click", () => perdeGorunum(b.dataset.g)));

function perdeKapat() {
  pdetay.hidden = true; document.documentElement.style.overflow = "";
  history.replaceState(null, "", location.pathname + location.search);
}
$("#pd-kapat").addEventListener("click", perdeKapat);
$("#pd-kapat-arka").addEventListener("click", perdeKapat);

$("#pd-ar").addEventListener("click", async () => {
  if (!modelVar(ps.p)) return;
  if (telefon) {
    perdeGorunum("3d");
    await pmv.updateComplete;
    if (pmv.canActivateAR) pmv.activateAR();
    else $("#pd-durum").textContent = "Bu telefonda «Odamda gör» açılamadı. Android'de Chrome, iPhone'da Safari ile deneyin.";
  } else {
    await qrCiz($("#pd-qr-kod"), perdeIz());
    $("#pd-qr").hidden = false;
  }
});

/* ---------------- Mağaza fotoğrafları (Alican'ın mağazada çektiği fotoğraflar) ---------------- */
// veri/magaza-gorseller.json: perde, tül ve kartela fotoğrafları. Mağaza halıları veri/magaza-halilar.json ile katalogda.
function magazaSerit(kutu, liste) {
  kutu.innerHTML = "";
  liste.forEach((g) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "ms-oge";
    b.setAttribute("aria-label", `Büyüt: ${g.alt}`);
    b.innerHTML = `<img src="${g.dosya}" alt="${g.alt.replace(/"/g, "&quot;")}" width="${g.en}" height="${g.boy}" loading="lazy" decoding="async">`;
    b.addEventListener("click", () => isikAc(g));
    kutu.append(b);
  });
}
async function magazaYukle() {
  let M;
  try { M = await jsonAl("veri/magaza-gorseller.json"); } catch { $$(".magaza-serit").forEach((x) => (x.hidden = true)); return; }
  const kartlar = await tulfonSoz;   // tül ve fon kartları açıldıysa fotoğraf şeridinde yalnız vitrin kalır
  if (kartlar) {
    $("#ms-perde-baslik").textContent = "Mağaza vitrini";
    $("#ms-perde-baslik").closest(".magaza-serit").querySelector(".ms-bas p").textContent = "Mağazamızın vitrininden iki kare.";
    magazaSerit($("#ms-perde"), M.vitrin || []);
  } else magazaSerit($("#ms-perde"), [...(M.tul || []), ...(M.fon || []), ...(M.vitrin || [])]);
  magazaSerit($("#ms-kartela"), M.kartela || []);
}
let isikOnce = null;
function isikAc(g) {
  isikOnce = document.activeElement;
  const img = $("#isik-img");
  img.src = g.dosya; img.alt = g.alt; img.width = g.en; img.height = g.boy;
  $("#isik-yazi").textContent = g.alt;
  $("#isik").hidden = false;
  document.documentElement.style.overflow = "hidden";
  $("#isik-kapat").focus({ preventScroll: true });
}
function isikKapat() {
  $("#isik").hidden = true;
  if (detay.hidden && pdetay.hidden) document.documentElement.style.overflow = "";
  isikOnce?.focus?.({ preventScroll: true });
}
$("#isik-kapat").addEventListener("click", isikKapat);
$("#isik-arka").addEventListener("click", isikKapat);

/* ---------------- 6 · Halıdan perdeye geçiş (tül kapanır) ---------------- */
const gecis = $("#gecis");
let tul = null;
try { tul = new Perde($("#tul-tuval"), { tur: "tul" }); if (tul.yok) tul = null; } catch { tul = null; }
const y1 = $(".gecis-yazi-1"), y2 = $(".gecis-yazi-2"), arka = $(".gecis-arka img");
function gecisGuncelle() {
  const r = gecis.getBoundingClientRect();
  const p = sinir(-r.top / (r.height - innerHeight));
  const kapan = yumusak(sinir((p - 0.08) / 0.62));
  if (tul) tul.acik = 1 - kapan;
  else $("#tul-tuval").style.background = `rgba(240,234,224,${kapan * 0.92})`;
  y1.style.opacity = 1 - sinir(kapan * 1.6);
  y1.style.transform = `translateY(${-kapan * 40}px)`;
  y2.style.opacity = sinir((kapan - 0.6) / 0.35);
  y2.style.transform = `translateY(${(1 - sinir((kapan - 0.6) / 0.35)) * 30}px)`;
  arka.style.transform = `scale(${1.08 + p * 0.06})`;
}
addEventListener("scroll", () => requestAnimationFrame(gecisGuncelle), { passive: true });
addEventListener("resize", gecisGuncelle);
gecisGuncelle();

katalogYukle();
perdeYukle();
magazaYukle();
