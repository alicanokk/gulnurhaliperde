// Gülnur Halı & Perde — sayfa davranışları.
// Yükleme ekranı, harf harf başlık, kırmızı bantta yazılan cümle, katalog bandı,
// halı ızgarası + 3D/AR penceresi, perde ızgarası, mağaza fotoğrafları, SSS, WhatsApp.
const WA = "905415702938";
const telefon = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
const azHareket = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (s, k = document) => k.querySelector(s);
const $$ = (s, k = document) => [...k.querySelectorAll(s)];
const cm = (o) => `${o.en} × ${o.boy} cm`;
const iki = (n) => String(n).padStart(2, "0");
const waLink = (metin) => `https://wa.me/${WA}?text=${encodeURIComponent(metin)}`;

let VERI = null;
let suzgec = "magaza";

/* ---------------- 1 · yükleme ekranı ---------------- */
function yukleyici() {
  return new Promise((bitir) => {
    const kutu = $("#yukleyici");
    if (azHareket) { kutu.classList.add("bitti"); return bitir(); }
    const gorseller = ["img/hali-6.jpg", "img/krem-pastel-servi.jpg", "img/hali-3.jpg", "img/lacivert-kirmizi-gobekli.jpg"];
    gorseller.forEach((g) => { const i = new Image(); i.src = g; });
    const img = $("#y-gorsel"), yuzde = $("#y-yuzde");
    const sure = 1700, bas = performance.now();
    let son = -1;
    // zamana bağlı: sekme arkada kalsa da süre aynı kalır
    const adim = () => {
      const p = Math.min(1, (performance.now() - bas) / sure);
      yuzde.textContent = Math.round(p * 100) + "%";
      const k = Math.min(gorseller.length - 1, Math.floor(p * gorseller.length));
      if (k !== son) { img.src = gorseller[k]; son = k; }
      if (p >= 1) { clearInterval(z); kutu.classList.add("bitti"); document.body.classList.remove("yukleniyor"); setTimeout(bitir, 200); }
    };
    const z = setInterval(adim, 30);
  });
}

/* ---------------- 2 · açılış başlığı: harf harf ---------------- */
function harfle() {
  let sira = 0;
  $$("[data-harf]").forEach((satir) => {
    const metin = satir.textContent;
    satir.textContent = "";
    for (const ch of metin) {
      const s = document.createElement("span");
      s.className = "h";
      s.textContent = ch === " " ? " " : ch;
      s.style.transitionDelay = `${sira++ * 42}ms`;
      satir.append(s);
    }
  });
}
function girisiAc() {
  const g = $("#giris");
  g.classList.add("acik");
  setTimeout(() => g.classList.add("parcalar"), azHareket ? 0 : 650);
}

/* ---------------- bölüm başlıkları: görününce harf harf açılır (ref: «See it where it actually lives») ---------------- */
function baslikHarfle() {
  const g = new IntersectionObserver((ler) => ler.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add("acil");
    g.unobserve(e.target);
  }), { threshold: 0.4 });
  $$(".b-baslik h2, .alt h2").forEach((h) => {
    h.setAttribute("aria-label", h.textContent.replace(/\s+/g, " ").trim());
    let i = 0;
    const isle = (dugum) => [...dugum.childNodes].forEach((c) => {
      if (c.nodeType === 3) {
        const parca = document.createDocumentFragment();
        for (const ch of c.textContent) {
          const s = document.createElement("span");
          s.className = "bh";
          s.setAttribute("aria-hidden", "true");
          s.textContent = ch;
          s.style.transitionDelay = `${Math.round(i++ * 12 + Math.random() * 700)}ms`;  // ref: harfler dağınık sırayla açılır
          parca.append(s);
        }
        c.replaceWith(parca);
      } else isle(c);
    });
    isle(h);
    if (azHareket) h.classList.add("acil"); else g.observe(h);
  });
}

/* ---------------- 3 · kırmızı bant: harf harf yazılan cümle ---------------- */
function manifesto() {
  const p = $("#manifesto-metin");
  const ham = p.innerHTML;
  p.innerHTML = "";
  const parcalar = ham.split(/(\[\[[^\]]+\]\]|<em>.*?<\/em>)/);
  const ogeler = [];
  const harfEkle = (kap, metin) => {
    for (const ch of metin) {
      const s = document.createElement("span");
      s.className = "c";
      s.textContent = ch;
      s.setAttribute("aria-hidden", "true");
      kap.append(s);
      ogeler.push(s);
    }
  };
  parcalar.forEach((pr) => {
    if (!pr) return;
    if (pr.startsWith("[[")) {
      const k = document.createElement("span");
      k.className = "ig";
      k.innerHTML = `<img src="${pr.slice(2, -2)}" alt="">`;
      p.append(k);
      ogeler.push(k);
    } else if (pr.startsWith("<em>")) {
      const em = document.createElement("em");
      harfEkle(em, pr.slice(4, -5));
      p.append(em);
    } else harfEkle(p, pr.replace(/&amp;/g, "&"));
  });
  let basladi = false;
  const yaz = () => {
    if (basladi) return;
    basladi = true;
    if (azHareket) return ogeler.forEach((o) => o.classList.add("y"));
    // referans: harf harf yazma (~9–10 ms/karakter); zamana bağlı, sekme yavaşlasa da kaymaz
    let i = 0;
    // ref: yazma önü soldan sağa ilerler ama önündeki harfler dağınık sırayla açılır
    const zaman = ogeler.map((_, k) => k * 10 + Math.random() * 160);
    const bas = performance.now();
    const t = setInterval(() => {
      const gecen = performance.now() - bas;
      ogeler.forEach((o, k) => { if (zaman[k] <= gecen) o.classList.add("y"); });
      if (gecen > ogeler.length * 10 + 170) clearInterval(t);
    }, 16);
  };
  new IntersectionObserver((g, o) => {
    if (g[0].isIntersecting) { yaz(); o.disconnect(); }
  }, { threshold: 0.35 }).observe($("#manifesto"));
}

/* ---------------- üst menü (renk değişimi yok) ---------------- */
function ustRenk() {
  const ust = $("#ust");
  const bak = () => {
    const alt = $("#alt").getBoundingClientRect().top < innerHeight - 60;
    document.body.classList.toggle("alt-gorunur", alt);
  };
  addEventListener("scroll", bak, { passive: true });
  addEventListener("resize", bak);
  bak();
  const ac = $("#menu-ac");
  ac.onclick = () => {
    const acik = ust.classList.toggle("menu-acik");
    ac.setAttribute("aria-expanded", String(acik));
    ac.textContent = acik ? "Kapat" : "Menü";
  };
  $$("#menu a").forEach((a) => a.addEventListener("click", () => { ust.classList.remove("menu-acik"); ac.textContent = "Menü"; ac.setAttribute("aria-expanded", "false"); }));
}

/* ---------------- 4 · katalog listesi: seçili satır altı çizili, yan görseller satırı izler ---------------- */
function katalog() {
  const alan = $("#k-alan"), sol = $("#k-sol"), sag = $("#k-sag");
  const satirlar = $$("#k-liste li");
  let aktif = satirlar[2];
  const yerlestir = (li, anim = true) => {
    aktif = li;
    satirlar.forEach((x) => x.classList.toggle("aktif", x === li));
    const ra = alan.getBoundingClientRect(), rb = li.querySelector("button").getBoundingClientRect();
    const orta = rb.top - ra.top + rb.height / 2;
    sol.style.top = sag.style.top = `${orta}px`;
    const degis = (kap, src) => {
      const img = kap.querySelector("img");
      if (img.getAttribute("src") === src) return;
      if (!anim) { img.src = src; return; }
      img.style.opacity = 0;
      setTimeout(() => { img.src = src; img.onload = () => (img.style.opacity = 1); }, 160);
    };
    degis(sol, li.dataset.sol);
    degis(sag, li.dataset.sag);
  };
  satirlar.forEach((li) => {
    const b = li.querySelector("button");
    li.addEventListener("mouseenter", () => yerlestir(li));
    li.addEventListener("transitionend", () => { if (li === aktif) yerlestir(li, false); });
    b.addEventListener("focus", () => yerlestir(li));
    b.addEventListener("click", () => {
      if (li.dataset.suz) suz(li.dataset.suz);
      $(li.dataset.git).scrollIntoView({ behavior: "smooth" });
    });
  });
  const ilk = () => yerlestir(aktif, false);
  addEventListener("resize", ilk);
  document.fonts?.ready.then(ilk);
  ilk();
}

/* ---------------- 5 · halı ızgarası ---------------- */
function olcuListesi(h) {
  // Mağaza halıları: yalnız ölçülen (3D'si olan) ölçü. Vizon: katalog ebatları, kelebekli modellerde 250×350.
  if (h.koleksiyon !== "vizon") return h.olculer;
  const std = VERI.standart_olculer.map(([en, boy]) => ({ en, boy }));
  if (h.kelebekli) std.push({ en: VERI.kelebek_olcu[0], boy: VERI.kelebek_olcu[1], kelebek: true });
  return std.map((o) => h.olculer.find((m) => m.en === o.en && m.boy === o.boy) || o);
}
function suzulmus() {
  return VERI.halilar.filter((h) =>
    suzgec === "vizon" ? h.koleksiyon === "vizon" :
    suzgec === "magaza" ? h.koleksiyon === "magaza" :
    h.koleksiyon === "magaza" && h.tarz === suzgec);
}
function suz(s) {
  suzgec = s;
  $$("#cipler .cip").forEach((c) => c.setAttribute("aria-pressed", String(c.dataset.suz === s)));
  izgara();
}
function izgara() {
  const kutu = $("#izgara");
  kutu.innerHTML = "";
  suzulmus().forEach((h, i) => {
    const vizon = h.koleksiyon === "vizon";
    const olc = olcuListesi(h);
    const ana = vizon ? null : olc[0];
    const k = document.createElement("button");
    k.type = "button";
    k.className = "kart belir" + (h.gorsel ? "" : " yer-tutucu");
    k.setAttribute("aria-label", `${h.ad}: 3D ve ölçü`);
    k.innerHTML = `
      <div class="foto">
        <span class="no">(${iki(i + 1)})</span><span class="arti" aria-hidden="true">+</span>
        ${h.gorsel ? `<img src="${h.gorsel}" alt="${h.ad} halı, tepeden" loading="lazy">` :
          `<div class="kod">${h.ad.split(" ")[0]}<small>${h.ad.split(" ").slice(1).join(" ")} · ${h.seri}<br>Görsel ve 3D, katalog taranınca</small></div>`}
        ${ana?.glb ? `<span class="rozet3d">3D + AR</span>` : ""}
      </div>
      <h3>${h.ad}</h3>
      <p class="alt-satir">${vizon ? `${h.marka} · katalog s. ${h.katalog_sayfa}${h.kelebekli ? " · kelebekli" : ""}` : h.aciklama.split(".")[0]}</p>
      <div class="fiyat-satir">
        ${vizon ? `<span class="hap">${olc.length} ebat</span><span>${olc[0].en}×${olc[0].boy} – ${olc.at(-1).en}×${olc.at(-1).boy}</span>`
          : `<span class="hap ${h.olcu_teyit ? "" : "uyari"}">${h.olcu_teyit ? "Ölçü teyitli" : "Ölçü teyit edilecek"}</span><span>${ana.en} × ${ana.boy} cm</span>`}
      </div>`;
    k.onclick = () => detayAc(h);
    k.style.transitionDelay = `${(i % 4) * 90}ms`;
    kutu.append(k);
  });
  $("#izgara-not").textContent = suzgec === "vizon"
    ? "Vizon (Global Halı) kataloğundan model kodları ve ebatlar. Sayfalar taranınca görseller ve 3D modeller eklenecek. Fiyat için mağazaya sorun."
    : "Ölçüler mağazadaki fotoğraftan ölçüldü; satın almadan önce mağazadan teyit edilecek. Fiyat için mağazaya sorun.";
  belirt();
}

/* ---------------- 3D + Odamda gör penceresi ---------------- */
const mv = $("#mv");
let hali = null, secili = null;
mv.addEventListener("progress", (e) => { $("#mv-cubuk").style.width = `${e.detail.totalProgress * 100}%`; $("#mv-cubuk").style.opacity = e.detail.totalProgress >= 1 ? 0 : 1; });

function detayAc(h, gecmiseYaz = true) {
  hali = h;
  const vizon = h.koleksiyon === "vizon";
  const sira = VERI.halilar.filter((x) => x.koleksiyon === h.koleksiyon).indexOf(h) + 1;
  $("#d-no").textContent = `(${iki(sira)}) — ${vizon ? h.marka : "Mağazada"}`;
  $("#d-ad").textContent = h.ad;
  $("#d-aciklama").textContent = vizon
    ? `${h.seri} serisi, katalog sayfası ${h.katalog_sayfa}. Katalog sayfası taranınca halının görseli ve 3D modeli buraya eklenecek. Bu arada mağazada inceleyebilir, ölçüsünü WhatsApp'tan sorabilirsiniz.`
    : h.aciklama;
  $("#d-yerde").hidden = !h.yerde;
  if (h.yerde) $("#d-yerde-img").src = h.yerde;
  mv.hidden = vizon;
  $("#d-ipucu").hidden = vizon;
  const yt = $("#d-yer-tutucu");
  yt.hidden = !vizon;
  if (vizon) yt.innerHTML = `<div><b>${h.ad.split(" ")[0]}</b><p>${h.ad.split(" ").slice(1).join(" ")} · ${h.seri}<br>3D model hazırlanıyor</p></div>`;
  mv.exposure = h.pozlama ?? 1.05;
  mv.alt = `${h.ad} halı, 3D model`;

  const kutu = $("#olculer");
  kutu.innerHTML = "";
  secili = null;
  olcuListesi(h).forEach((o, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.setAttribute("role", "radio");
    b.innerHTML = `${o.en}×${o.boy}${o.kelebek ? '<span class="k">· kelebekli</span>' : ""}`;
    b.onclick = () => olcuSec(o, b);
    kutu.append(b);
    if (i === 0) olcuSec(o, b);
  });
  $("#detay").classList.add("acik");
  document.body.style.overflow = "hidden";
  if (gecmiseYaz) history.replaceState(null, "", `#hali=${h.id}`);
  if (!telefon) qrKur();
  $("#d-kapat").focus({ preventScroll: true });
}
function olcuSec(o, dugme) {
  secili = o;
  $$("#olculer button").forEach((b) => b.setAttribute("aria-checked", String(b === dugme)));
  if (o.glb) { mv.src = o.glb; mv.iosSrc = o.usdz; }
  const var3d = Boolean(o.glb);
  $("#ar-ac").disabled = !var3d;
  $("#ar-ac").textContent = var3d ? "Odamda gör" : "Odamda gör · yakında";
  $("#d-durum").textContent = `${cm(o)}${var3d ? " · 3D model bu ölçüde, gerçek boyut" : " · bu ölçüde 3D model henüz yok"}${hali.sacak ? " · saçaklı" : ""}`;
  $("#d-uyari").textContent = hali.olcu_teyit ? "" : "Ölçü mağazadan teyit edilecek: fotoğraftan ölçüldü (±%3–4).";
  $("#wa-sor").href = waLink(`Merhaba, sitenizdeki «${hali.ad}» halıyı ${cm(o)} ölçüsünde sormak istiyorum.`);
  $("#d-qr").hidden = telefon || !var3d;
}
function detayKapat() {
  $("#detay").classList.remove("acik");
  document.body.style.overflow = "";
  history.replaceState(null, "", location.pathname + location.search);
}
$("#d-kapat").onclick = detayKapat;
$("#detay").addEventListener("click", (e) => { if (e.target.id === "detay") detayKapat(); });
addEventListener("keydown", (e) => { if (e.key === "Escape" && $("#detay").classList.contains("acik")) detayKapat(); });
$("#ar-ac").onclick = () => {
  if (!secili?.glb) return;
  if (mv.canActivateAR) mv.activateAR();
  else if (!telefon) $("#d-qr").scrollIntoView({ behavior: "smooth", block: "center" });
  else alert("Bu telefonda «Odamda gör» açılamadı. Android'de Chrome, iPhone'da Safari ile deneyin.");
};

let yerelAdres = null;
async function qrKur() {
  let taban = location.origin + location.pathname;
  if (/^(localhost|127\.)/.test(location.hostname)) {
    try {
      yerelAdres ??= new URL((await (await fetch("veri/ag.json")).json()).url).hostname;
      taban = `${location.protocol}//${yerelAdres}:${location.port}${location.pathname}`;
    } catch { /* yerel ağ adresi yok */ }
  }
  const q = qrcode(0, "M");
  q.addData(`${taban}#hali=${hali.id}`);
  q.make();
  $("#qr").innerHTML = q.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
}

/* ---------------- 6 · perde ızgarası ---------------- */
// Kaynak: müşterinin eski sitesindeki kategori sayfaları (244, 245, 273, 274)
const PERDELER = [
  ["perde", "Tül Perdeler", "img/p-1792088941.jpg"],
  ["perde", "Zebra Perdeler", "img/p-1792177673.jpg"],
  ["perde", "Stor Perdeler", "img/p-1792177709.jpg"],
  ["perde", "Ahşap Jaluzi Perdeler", "img/p-1792177760.jpg"],
  ["perde", "Plise Perdeler", "img/p-1792177804.jpg"],
  ["perde", "Tül Dikey Perdeler", "img/p-1792177836.jpg"],
  ["perde", "Blackout Perdeler", "img/p-1792177876.jpg"],
  ["perde", "Sun Screen Perdeler", "img/p-1792177916.jpg"],
  ["perde", "Çiftli Tül Stor Perdeler", "img/p-1792177958.jpg"],
  ["perde", "Silüet Perdeler", "img/p-1792178008.jpg"],
  ["perde", "İp Perdeler", "img/p-1792178116.jpg"],
  ["motorlu", "Motorlu Tül Fon", "img/p-1792089078.jpg"],
  ["motorlu", "Motorlu Ahşap Jaluzi", "img/p-1792178325.jpg"],
  ["motorlu", "Motorlu Plise", "img/p-1792178404.jpg"],
  ["motorlu", "Motorlu Zebra", "img/p-1792178437.jpg"],
  ["motorlu", "Motorlu Stor", "img/p-1792178478.jpg"],
  ["motorlu", "Motorlu Lazer Kesim", "img/p-1792178517.jpg"],
  ["motorlu", "Motorlu Metal Jaluzi", "img/p-1792178580.jpg"],
  ["motorlu", "Motorlu PVC Dikey", "img/p-1792178617.jpg"],
  ["motorlu", "Motorlu Screen Stor", "img/p-1792178664.jpg"],
  ["motorlu", "Motorlu Tül Dikey", "img/p-1792178705.jpg"],
  ["motorlu", "Motorlu Blackout Stor", "img/p-1792178775.jpg"],
  ["motorlu", "Motorlu Projeksiyon", "img/p-1792178840.jpg"],
  ["motorlu", "Motorlu Zip", "img/p-1792178878.jpg"],
  ["motorlu", "Motorlu Sahne Perdeleri", "img/p-1792178924.jpg"],
  ["motorlu", "Motorlu Baskılı", "img/p-1792178993.jpg"],
  ["motorlu", "Motorlu Honeycomb", "img/p-1792179035.jpg"],
  ["fon", "Düz Fon Kumaşlar", "img/p-1792089123.jpg"],
  ["fon", "Desenli Fon Kumaşlar", "img/p-1792173429.jpg"],
  ["fon", "Blackout Karartma", "img/p-1792173462.jpg"],
  ["fon", "Yeni Fon Perdeler", "img/p-1792173583.jpg"],
  ["fon", "Çift Renkli Fon Kumaşlar", "img/p-1792173628.jpg"],
  ["fon", "Şönil Fon Kumaşlar", "img/p-1792173681.jpg"],
  ["fon", "Desenli Fon Kumaşlar II", "img/p-1792173720.jpg"],
  ["fon", "Ducuk Fon Perdeler", "img/p-1792173755.jpg"],
  ["fon", "Baskılı Fon Perdeler", "img/p-1792173790.jpg"],
  ["aksesuar", "Braçol Perde Bağı", "img/p-1792089158.jpg"],
  ["aksesuar", "Perde Sarkıt", "img/p-1792179295.jpg"],
  ["aksesuar", "Renso (Fon Bağlama Demiri)", "img/p-1792179328.jpg"],
  ["aksesuar", "Kordon Fon Toplama Kordonu", "img/p-1792179355.jpg"],
  ["aksesuar", "Perde Tokası", "img/p-1792179388.jpg"],
  ["aksesuar", "Perde Zinciri", "img/p-1792179416.jpg"],
  ["aksesuar", "Perde Mandalı", "img/p-1792179445.jpg"],
  ["aksesuar", "Perde Püskülü", "img/p-1792179472.jpg"],
  ["aksesuar", "Hayalet Kol Bağı", "img/p-1792179574.jpg"],
];
const GRUP_NOT = { perde: "Ölçüye dikim", motorlu: "Kumandalı", fon: "Metre ile", aksesuar: "Aksesuar" };
let perdeGrup = "perde";
function perdeIzgara() {
  const kutu = $("#perde-izgara");
  kutu.innerHTML = "";
  PERDELER.filter((p) => p[0] === perdeGrup).forEach(([grup, ad, img], i) => {
    const a = document.createElement("a");
    a.className = "kart belir";
    a.href = waLink(`Merhaba, «${ad}» için bilgi ve ölçü randevusu almak istiyorum.`);
    a.target = "_blank";
    a.rel = "noopener";
    a.innerHTML = `
      <div class="foto"><span class="no">(${iki(i + 1)})</span><span class="arti" aria-hidden="true">+</span><img src="${img}" alt="${ad}" loading="lazy"></div>
      <h3>${ad}</h3>
      <p class="alt-satir">Kumaş ve renkler mağazada</p>
      <div class="fiyat-satir"><span class="hap">${GRUP_NOT[grup]}</span><span>WhatsApp'tan sor →</span></div>`;
    a.style.transitionDelay = `${(i % 4) * 90}ms`;
    kutu.append(a);
  });
  belirt();
}
$$("#perde-cipler .cip").forEach((c) => (c.onclick = () => {
  perdeGrup = c.dataset.grup;
  $$("#perde-cipler .cip").forEach((x) => x.setAttribute("aria-pressed", String(x === c)));
  perdeIzgara();
}));

/* ---------------- 7 · mağaza fotoğrafları (yerinde gör) ---------------- */
function yerinde() {
  const kareler = $$("#yerinde-kare img"), noktalar = $$("#yerinde-kare .nokta");
  let n = 0, zaman;
  const goster = (i) => {
    n = (i + kareler.length) % kareler.length;
    kareler.forEach((k, j) => k.classList.toggle("aktif", j === n));
    noktalar.forEach((p) => p.classList.toggle("aktif", Number(p.dataset.kare) === n));
    $("#kare-no").textContent = `${iki(n + 1)} / ${iki(kareler.length)}`;
    $("#kare-yazi").textContent = ["Salon · tül ve fon perde", "Salon · zebra perde", "Salon · saçaklı halı"][n];
    clearTimeout(zaman);
    if (!azHareket) zaman = setTimeout(() => goster(n + 1), 5200);
  };
  $("#kare-geri").onclick = () => goster(n - 1);
  $("#kare-ileri").onclick = () => goster(n + 1);
  goster(0);
}

/* ---------------- 8 · SSS ---------------- */
$$("#sss-liste li").forEach((li) => {
  const b = li.querySelector("button");
  b.onclick = () => {
    const acik = !li.classList.contains("acik");
    $$("#sss-liste li").forEach((x) => { x.classList.remove("acik"); x.querySelector("button").setAttribute("aria-expanded", "false"); });
    li.classList.toggle("acik", acik);
    b.setAttribute("aria-expanded", String(acik));
  };
});

/* ---------------- 9 · alt bölüm ---------------- */
$("#wa-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const olcu = $("#wa-olcu").value.trim();
  open(waLink(olcu ? `Merhaba, odamın ölçüsü ${olcu}. Hangi halı ölçüsü uygun olur?` : "Merhaba, halı ve perde için bilgi almak istiyorum."), "_blank", "noopener");
});
$$("[data-suz-git]").forEach((a) => a.addEventListener("click", () => suz(a.dataset.suzGit)));
$$("#cipler .cip").forEach((c) => (c.onclick = () => suz(c.dataset.suz)));

/* ---------------- görünme, harita ---------------- */
const gozcu = new IntersectionObserver((g) => g.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("gorundu"); gozcu.unobserve(e.target); } }), { threshold: 0.12 });
function belirt() { $$(".belir:not(.gorundu)").forEach((el) => gozcu.observe(el)); }
new IntersectionObserver((g, o) => {
  if (!g[0].isIntersecting) return;
  $("#harita").innerHTML = `<iframe title="Gülnur Halı & Perde haritası" loading="lazy" referrerpolicy="no-referrer-when-downgrade"
    src="https://maps.google.com/maps?q=${encodeURIComponent("Gülnur Halı Perde, İvedik Cad. No:151/A, Demetevler, Yenimahalle, Ankara")}&z=16&output=embed"></iframe>`;
  o.disconnect();
}, { rootMargin: "400px" }).observe($("#harita"));

/* ---------------- başlat ---------------- */
harfle();
baslikHarfle();
$$("#k-liste li").forEach((li, i) => { li.classList.add("belir"); li.style.transitionDelay = `${i * 70}ms`; });
manifesto();
ustRenk();
katalog();
yerinde();
perdeIzgara();
const veriHazir = fetch("veri/halilar.json").then((r) => r.json()).then((v) => { VERI = v; izgara(); });
$$(".giris [data-hali]").forEach((a) => a.addEventListener("click", (e) => {
  e.preventDefault();
  const h = VERI?.halilar.find((x) => x.id === a.dataset.hali);
  if (h) detayAc(h);
}));
await yukleyici();
girisiAc();
await veriHazir;
const m = location.hash.match(/^#hali=(.+)$/);
if (m) { const h = VERI.halilar.find((x) => x.id === decodeURIComponent(m[1])); if (h) detayAc(h, false); }
