// Giriş perdesi: Three.js ile gerçek 3D kadife perde. İki kanat, katlanarak yanlara toplanır.
// Kumaş kıvrımları her karede köşe noktalarından hesaplanır (CSS sahte 3D değil).
import * as THREE from "./vendor/three.module.min.js";

const sahneEl = document.getElementById("perde");
const yazi = document.getElementById("perde-yazi");
const azHareket = matchMedia("(prefers-reduced-motion: reduce)").matches;

function bitir() {
  sahneEl.classList.add("bitti");
  document.body.classList.remove("perde-acik-degil");
  setTimeout(() => sahneEl.remove(), 900);
}

if (azHareket || !window.WebGLRenderingContext) {
  bitir();
} else {
  baslat();
}

function kadifeDokusu() {
  // dikey dokuma + ince tüy gürültüsü (normal haritası olarak)
  const c = document.createElement("canvas");
  c.width = 256; c.height = 256;
  const g = c.getContext("2d");
  const img = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const i = (y * 256 + x) * 4;
    const dokuma = Math.sin(x * 1.7) * 10 + (Math.random() - 0.5) * 26;
    img.data[i] = 128 + dokuma; img.data[i + 1] = 128 + (Math.random() - 0.5) * 12; img.data[i + 2] = 255; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(10, 6);
  return t;
}

function baslat() {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  sahneEl.prepend(renderer.domElement);

  const sahne = new THREE.Scene();
  const kamera = new THREE.PerspectiveCamera(35, 1, 0.1, 50);
  kamera.position.set(0, 0, 6);

  sahne.add(new THREE.AmbientLight(0xfff2dd, 0.35));
  const spot = new THREE.SpotLight(0xffe2b0, 60, 20, Math.PI / 5, 0.6, 1.4);
  spot.position.set(0, 3.5, 5);
  sahne.add(spot, spot.target);
  const yan = new THREE.DirectionalLight(0xffe7c2, 1.6);
  yan.position.set(-5, 1.5, 2.2); // yandan sıyıran ışık kıvrımları gösterir
  sahne.add(yan);

  const nor = kadifeDokusu();
  const malzeme = new THREE.MeshPhysicalMaterial({
    color: 0x14234a, roughness: 0.78, sheen: 1, sheenRoughness: 0.35, sheenColor: new THREE.Color(0x5c74c4),
    normalMap: nor, normalScale: new THREE.Vector2(0.35, 0.35), side: THREE.DoubleSide,
  });

  const SX = 140, SY = 24;
  let G = 4, Y = 3; // görünür alan (dünya birimi), boyutlanınca güncellenir
  const kanatlar = [-1, 1].map((yon) => {
    const geo = new THREE.PlaneGeometry(1, 1, SX, SY);
    const m = new THREE.Mesh(geo, malzeme);
    m.userData = { yon, taban: geo.attributes.position.array.slice() };
    sahne.add(m);
    return m;
  });

  // altın korniş + saçaklı kenar (üst çizgi)
  const kornis = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1, 24),
    new THREE.MeshStandardMaterial({ color: 0xc9a54a, metalness: 0.9, roughness: 0.3 }));
  kornis.rotation.z = Math.PI / 2;
  sahne.add(kornis);

  function boyutla() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h);
    kamera.aspect = w / h;
    kamera.updateProjectionMatrix();
    Y = 2 * Math.tan(THREE.MathUtils.degToRad(kamera.fov / 2)) * kamera.position.z * 1.04;
    G = Y * kamera.aspect * 1.04;
    kornis.scale.y = G * 1.1;
    kornis.position.set(0, Y / 2 - 0.02, 0.25);
  }
  boyutla();
  addEventListener("resize", boyutla);

  let acilis = 0, basladi = false, t0 = 0;
  const SURE = 2.6; // sn
  const yumusat = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

  function kumasiGuncelle(zaman) {
    for (const k of kanatlar) {
      const { yon, taban } = k.userData;
      const p = k.geometry.attributes.position.array;
      for (let i = 0; i < p.length; i += 3) {
        const u = taban[i] + 0.5;           // 0..1 kanat boyunca (ortadan kenara doğru çevrilecek)
        const v = taban[i + 1] + 0.5;       // 0 alt, 1 üst
        const merkezdenUzak = yon < 0 ? 1 - u : u; // 0 = ortadaki kenar, 1 = dış kenar
        // alt kısım üstten biraz geç gelir (kumaş ağırlığı)
        const a = Math.min(1, Math.max(0, acilis * 1.12 - (1 - v) * 0.12));
        const topla = 1 - 0.86 * a;          // kanadın genişliği bu orana iner
        const x = yon * (G / 2) * (1 - (1 - merkezdenUzak) * topla);
        const genlik = 0.075 + 0.15 * a;     // toplandıkça kıvrımlar derinleşir
        // kıvrımlar üstte sık (korniş halkaları), aşağı doğru hafif açılır
        const dalga = Math.sin(merkezdenUzak * 22 * Math.PI + yon * 0.6) * genlik * (0.8 + 0.35 * (1 - v));
        const esinti = Math.sin(zaman * 1.3 + v * 3 + merkezdenUzak * 5) * 0.012 * (1 - a);
        // alt köşe hafif içe savrulur
        const savrulma = Math.sin(a * Math.PI) * 0.18 * (1 - v) * (1 - merkezdenUzak) * -yon;
        p[i] = x + savrulma;
        p[i + 1] = (v - 0.5) * Y;
        p[i + 2] = dalga + esinti;
      }
      k.geometry.attributes.position.needsUpdate = true;
      k.geometry.computeVertexNormals();
    }
  }

  function ac() {
    if (basladi) return;
    basladi = true;
    t0 = performance.now();
    yazi.classList.add("gizle");
  }
  sahneEl.addEventListener("click", ac);
  addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") ac(); });
  if (!new URLSearchParams(location.search).has("elle")) setTimeout(ac, 2600); // ?elle = yalnız dokununca açılır

  let bittiMi = false;
  renderer.setAnimationLoop((ms) => {
    const z = ms / 1000;
    if (basladi) {
      acilis = yumusat(Math.min(1, (performance.now() - t0) / 1000 / SURE));
      if (acilis >= 1 && !bittiMi) {
        bittiMi = true;
        bitir();
        setTimeout(() => { renderer.setAnimationLoop(null); renderer.dispose(); }, 900);
      }
    }
    kumasiGuncelle(z);
    renderer.render(sahne, kamera);
  });
}
