// Halı listesi, ölçü seçimi, AR, QR, WhatsApp ve ölçü rehberi planı.
const mv = document.getElementById("mv");
const telefon = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
let hali, secili;

const cm = (o) => `${o.en} × ${o.boy} cm`;

async function yukle() {
  const liste = await (await fetch("veri/halilar.json")).json();
  const secici = document.getElementById("halilar");
  liste.forEach((h, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.title = h.ad;
    b.setAttribute("aria-label", h.ad);
    b.style.backgroundImage = `url(${h.modeller[0].kapak})`;
    b.onclick = () => {
      secici.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      goster(h);
    };
    secici.append(b);
    if (i === 0) b.click();
  });
  if (!telefon) qrKur();
}

function goster(h) {
  hali = h;
  secili = null;
  document.getElementById("k-ad").textContent = hali.ad;
  document.getElementById("k-aciklama").textContent = hali.aciklama;
  if (hali.marka) document.getElementById("k-marka").textContent = hali.marka;
  document.getElementById("demo-not").hidden = !hali.demo;
  const cekim = document.getElementById("cekim-not");
  cekim.textContent = hali.musteri_notu || "";
  cekim.hidden = !hali.musteri_notu;
  // halı başına pozlama: render parlaklığı dokuyla eşitlensin
  mv.exposure = hali.pozlama ?? 1.05;
  mv.alt = `${hali.ad} halı, 3D model`;
  const kutu = document.getElementById("olculer");
  kutu.innerHTML = "";
  hali.modeller.forEach((o) => {
    const b = document.createElement("button");
    b.type = "button";
    b.setAttribute("role", "radio");
    b.textContent = `${o.en}×${o.boy}`;
    b.onclick = () => sec(o, b);
    kutu.append(b);
    if (o.en === hali.varsayilan_olcu[0] && o.boy === hali.varsayilan_olcu[1]) sec(o, b);
  });
  if (!secili) sec(hali.modeller[0], kutu.firstChild);
}

function sec(o, dugme) {
  secili = o;
  document.querySelectorAll("#olculer button").forEach((b) => b.setAttribute("aria-checked", String(b === dugme)));
  mv.src = o.glb;
  mv.iosSrc = o.usdz;
  document.getElementById("gercek").textContent = `${cm(o)} · gerçek boyut${hali.sacak ? " · saçaklı" : ""}`;
  const metin = `Merhaba, sitenizdeki «${hali.ad}» halıyı ${cm(o)} ölçüsünde sormak istiyorum.`;
  document.getElementById("wa-sor").href = "https://wa.me/905415702938?text=" + encodeURIComponent(metin);
  planCiz();
}

document.getElementById("ar-ac").onclick = () => {
  if (mv.canActivateAR) mv.activateAR();
  else if (!telefon) document.getElementById("qr-kutu").scrollIntoView({ behavior: "smooth", block: "center" });
  else alert("Bu telefonda AR açılamadı. Chrome (Android) ya da Safari (iPhone) ile deneyin.");
};

async function qrKur() {
  let url = location.href;
  if (/^(localhost|127\.)/.test(location.hostname)) {
    try { url = (await (await fetch("veri/ag.json")).json()).url; } catch { /* yerel ağ adresi yok */ }
  }
  const q = qrcode(0, "M");
  q.addData(url);
  q.make();
  document.getElementById("qr").innerHTML = q.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
  document.getElementById("qr-kutu").hidden = false;
}

// ---- Ölçü rehberi: yukarıdan oda planı, 1 cm = 1 birim ölçekli ----
const ODALAR = {
  salon: { en: 450, boy: 380, esya: [
    { ad: "Koltuk 230×95", x: 110, y: 20, w: 230, h: 95 },
    { ad: "Sehpa", x: 175, y: 175, w: 100, h: 60 },
    { ad: "TV ünitesi", x: 125, y: 335, w: 200, h: 40 } ] },
  yatak: { en: 400, boy: 380, esya: [
    { ad: "Yatak 160×200", x: 120, y: 10, w: 160, h: 200 },
    { ad: "Komodin", x: 60, y: 10, w: 50, h: 40 },
    { ad: "Komodin", x: 290, y: 10, w: 50, h: 40 } ] },
  yemek: { en: 380, boy: 360, esya: [
    { ad: "Masa 180×90", x: 100, y: 135, w: 180, h: 90 } ] },
};
let oda = "salon";

function planCiz() {
  if (!secili) return;
  const o = ODALAR[oda];
  const svg = document.getElementById("plan");
  const olcek = Math.min(480 / o.en, 380 / o.boy);
  const ox = (520 - o.en * olcek) / 2, oy = (420 - o.boy * olcek) / 2;
  const r = (x, y, w, h, cls, t = "") =>
    `<rect class="${cls}" x="${ox + x * olcek}" y="${oy + y * olcek}" width="${w * olcek}" height="${h * olcek}" rx="${cls === "p-hali" ? 2 : 4}"/>` +
    (t ? `<text x="${ox + (x + w / 2) * olcek}" y="${oy + (y + h / 2) * olcek + 4}" text-anchor="middle">${t}</text>` : "");
  // halı odanın ortasına (yatak odasında yatağın altına doğru) yerleşir
  const hx = (o.en - secili.en) / 2;
  const hy = oda === "yatak" ? 120 : (o.boy - secili.boy) / 2;
  let s = r(0, 0, o.en, o.boy, "p-oda");
  s += r(hx, hy, secili.en, secili.boy, "p-hali", cm(secili));
  o.esya.forEach((e) => (s += r(e.x, e.y, e.w, e.h, "p-esya", e.ad)));
  s += `<text class="p-olcu" x="${ox + (o.en * olcek) / 2}" y="${oy - 6}" text-anchor="middle">${o.en / 100} m</text>`;
  s += `<text class="p-olcu" x="${ox - 6}" y="${oy + (o.boy * olcek) / 2}" text-anchor="end">${o.boy / 100} m</text>`;
  svg.innerHTML = s;
}

document.querySelectorAll(".sekmeler button").forEach((b) => {
  b.onclick = () => {
    oda = b.dataset.oda;
    document.querySelectorAll(".sekmeler button").forEach((x) => x.setAttribute("aria-selected", String(x === b)));
    planCiz();
  };
});

const ust = document.querySelector(".ust");
addEventListener("scroll", () => ust.classList.toggle("koyu", scrollY > 80), { passive: true });

yukle();
