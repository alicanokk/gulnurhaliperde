// Gerçekçi perde: tam ekran WebGL gölgelendirici.
// Kumaş kıvrımları bir yükseklik alanı; ışık, kadife parlaklığı (sheen), kıvrım dibi gölgesi,
// hav dokusu ve etek salınımı piksel başına hesaplanır. Dış kütüphane yok.
//
//  const p = new Perde(canvas, { tur: "kadife" | "tul" });
//  p.acik = 0..1   (0 kapalı, 1 tam açık)  — değişince kendisi çizer.

const VS = `attribute vec2 p; void main(){ gl_Position = vec4(p,0.,1.); }`;

const FS = `
precision highp float;
uniform vec2  uRes;
uniform float uZaman;
uniform float uAcik;     // 0..1 açıklık (yumuşatılmış)
uniform float uHiz;      // açılma hızı (etek gecikmesi için)
uniform float uTul;      // 0 kadife, 1 tül
uniform vec2  uFare;     // -1..1 ışığın hafif kayması

float h21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float gurultu(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y);
}
float fbm(vec2 p){ float t=0., a=.5; for(int i=0;i<4;i++){ t+=a*gurultu(p); p*=2.03; a*=.5; } return t; }

// Bir panelin genişliği (ekranın kesri), y'ye göre: etek üstten geride kalır.
float genislik(float y){
  float e = 1.0 - uAcik;
  float w = mix(0.065, 0.515, e);
  float gecikme = uHiz * (1.0 - y) * (1.0 - y) * 0.22;   // etek, hareketin gerisinde
  return max(w + gecikme, 0.02);
}

// Kumaş yüksekliği: s = kumaş üzerindeki konum (0 tutturulan kenar, 1 serbest kenar).
float kivrim(float s, float y, float sikisma){
  float F = 6.2831 * clamp(uRes.x / uRes.y * 3.75, 3.0, 6.0);   // dar ekranda daha az, daha geniş kıvrım
  // kıvrım genişlikleri düzensiz; tepede rayda düzenli, eteğe doğru açılır
  float sap = fbm(vec2(s*1.6, y*0.8)) * 4.2 + fbm(vec2(s*5.0+3.1, y*0.5)) * 1.1 * (1.0-y);
  // yerel sıklık değişimi: bazı kıvrımlar geniş, bazıları dar düşer
  float faz = s*F + sap + 1.25*sin(s*F*0.29 + 0.8) + 0.6*sin(s*F*0.11 + 2.3);
  faz += (1.0 - y) * (1.0 - y) * 1.6 * sin(s*F*0.23 + 1.9);   // eteğe doğru kıvrımlar ayrışır, kayar
  float c = cos(faz);
  float h = sign(c) * pow(abs(c), 0.62);                  // yuvarlak sırt, keskin dip
  h += 0.16 * cos(faz*2.03 + 1.3 + sap*0.7) + 0.05 * cos(faz*4.1 + 0.4);
  h += 0.10 * sin(s*6.2831*1.3 + y*1.7);                  // kumaşın geniş dalgası
  float derin = mix(0.45, 1.0, sikisma) * mix(0.75, 1.0, y); // toplandıkça derinleşir
  return h * derin;
}

// Ekran x'ten panel içi değerleri: (yükseklik, eğim, panel içinde mi, kenara uzaklık)
vec4 panel(float x, float y){
  float w = genislik(y);
  float s = x / w;
  float sik = clamp((0.515 - w) / 0.45, 0.0, 1.0);
  float eps = 0.0015;
  float h0 = kivrim(s, y, sik);
  float h1 = kivrim((x+eps)/w, y, sik);
  float hy = kivrim(s, y+eps*2.0, sik);
  float A = 0.0105 + 0.007*sik;                            // ekran biriminde kıvrım derinliği
  float dx = (h1-h0)/eps * A;
  float dy = (hy-h0)/(eps*2.0) * A;
  float kenar = w - x;
  return vec4(h0, dx, dy, kenar);
}

void main(){
  vec2 uv = gl_FragCoord.xy / uRes;
  float en = uRes.x / uRes.y;
  // İki panel ortada üst üste biner: sol panel önde, sağ panel arkada (gerçek perdede olduğu gibi).
  vec4 PL = panel(uv.x, uv.y);
  vec4 PR = panel(1.0 - uv.x, uv.y);
  float pik = 1.5 / uRes.x;
  bool sag = PL.w <= pik;
  vec4 P = sag ? PR : PL;
  float kenar = P.w;
  float icerde = sag ? smoothstep(-pik, pik, PR.w) : 1.0;
  if (!sag) icerde = max(smoothstep(-pik, pik, PL.w), smoothstep(-pik, pik, PR.w));
  // önde duran sol panelin arkadakine düşürdüğü gölge
  float ustGolge = (sag && PR.w > 0.0) ? exp(-max(-PL.w, 0.0) * 70.0) : 0.0;

  // Panelin dışında: içeriğe düşen yumuşak gölge, sonra şeffaf
  float disKenar = max(PL.w, PR.w);
  float golge = (1.0 - icerde) * exp(min(disKenar,0.0) * 38.0) * 0.55 * (1.0 - uTul*0.6);

  float olc = pow(1.6 / en, 0.55);                                 // dar ekranda eğimi koru
  vec3 N = normalize(vec3((sag ? 1.0 : -1.0) * P.y * olc, -P.z*0.35, 0.56));
  // hav: dikey ince çizgiler + mikro gürültü
  float hav = gurultu(vec2(uv.x*uRes.x*0.35, uv.y*10.0));
  float zerre = h21(gl_FragCoord.xy + fract(uZaman)*91.0);
  N = normalize(N + vec3((hav-0.5)*0.05, (gurultu(uv*vec2(900.,500.))-0.5)*0.06, 0.0));

  vec3 V = vec3(0,0,1);
  vec3 konum = vec3(uv.x*en, uv.y, P.x*0.02);
  vec3 isikK = vec3((0.42 + uFare.x*0.05)*en, 1.28 + uFare.y*0.03, 0.85);   // tepeden spot
  vec3 L = normalize(isikK - konum);
  float d = length(isikK.xy - konum.xy);
  float spot = 1.0 / (1.0 + d*d*3.2);
  spot *= smoothstep(1.25, 0.05, abs(uv.x-0.5)*en*0.85 + (1.0-uv.y)*0.75);
  spot = pow(spot, 1.4)*3.2 + 0.05;

  float ndl = max(dot(N,L), 0.0);
  float ndv = max(dot(N,V), 0.0);
  float sirt = smoothstep(-0.9, 1.0, P.x);                // kıvrım dibi kapanması
  float ao = mix(0.28, 1.0, sirt);

  vec3 renk;
  float alfa = 1.0;
  if (uTul < 0.5) {
    // Siyah kadife: tek yönden gelen tepe ışığı kıvrımın bir yüzünü aydınlatır, öbürü gölgede kalır;
    // kadifenin hav parıltısı (sheen) yamaçta hafifçe belirir.
    vec3 Lk = normalize(vec3(-0.50 + uFare.x*0.08, 0.42 + uFare.y*0.05, 0.75));
    float dif = pow(max(dot(N, Lk), 0.0), 1.7);
    float sheen = pow(1.0 - ndv, 3.2);
    vec3 H = normalize(Lk + V);
    float parilti = pow(max(dot(N,H),0.0), 18.0);
    vec3 sicak = vec3(1.0, 0.91, 0.80);
    renk = vec3(0.0025, 0.0022, 0.0024) * ao
         + sicak * (dif*0.05 + sheen*0.016 + parilti*0.022) * spot * ao * (0.9 + 0.2*hav);
    renk = 1.0 - exp(-renk * 1.5);                                   // yumuşak ton eşleme
    renk *= smoothstep(1.0, 0.965, uv.y) * 0.8 + 0.2;                // korniş gölgesi
    renk *= mix(0.45, 1.0, smoothstep(0.0, 0.45, uv.y));             // etek kararır
    // korniş borusu (pirinç) ve üstteki büzgü bandı
    renk *= 1.0 - 0.35 * smoothstep(0.975, 0.955, uv.y) * smoothstep(0.93, 0.955, uv.y);
    // ağırlıklı etek: dikiş çizgisi ve yere değen alt kenar
    float dikis = exp(-pow((uv.y - 0.032) * 420.0, 2.0));
    renk += sicak * 0.012 * dikis * (0.4 + spot*0.3) * ao;
    renk *= mix(0.35, 1.0, smoothstep(0.0, 0.012, uv.y));
    renk *= 1.0 - 0.55 * ustGolge;
  } else {
    // Krem tül/keten: ışığı geçirir, kıvrım dibinde koyulaşır
    vec3 taban = vec3(0.93, 0.90, 0.85);
    float dif = 0.55 + 0.45*ndl;
    renk = taban * dif * mix(0.72, 1.0, sirt) * (0.9 + 0.1*hav);
    renk += vec3(1.0,0.97,0.9) * pow(1.0-ndv, 3.0) * 0.12;
    alfa = mix(0.80, 0.96, 1.0 - sirt) * (0.93 + 0.07*hav);
  }

  // serbest kenarda ince kıvrılma ve antialias
  renk *= mix(0.55, 1.0, smoothstep(0.0, 0.012, kenar));
  renk += (zerre - 0.5) * 0.0025;                                  // film greni
  renk = pow(max(renk, 0.0), vec3(1.0/2.2));

  if (uTul > 0.5) renk *= 1.0 - 0.25 * ustGolge;
  float a = max(alfa * icerde, golge);
  vec3 cikis = icerde > 0.0 ? renk : vec3(0.0);
  gl_FragColor = vec4(cikis * a, a);   // önceden çarpılmış alfa
}`;

export class Perde {
  constructor(canvas, { tur = "kadife" } = {}) {
    this.c = canvas;
    this.tul = tur === "tul" ? 1 : 0;
    this._acik = 0; this.gor = 0; this.hiz = 0; this.fare = [0, 0]; this.hfare = [0, 0];
    const gl = canvas.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: false, preserveDrawingBuffer: true });
    this.gl = gl;
    if (!gl) { this.yok = true; return; }
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o);
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, "p");
    gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    this.u = {}; for (const n of ["uRes", "uZaman", "uAcik", "uHiz", "uTul", "uFare"]) this.u[n] = gl.getUniformLocation(pr, n);
    gl.clearColor(0, 0, 0, 0);
    this.boyut();
    new ResizeObserver(() => { this.boyut(); this.ciz(); }).observe(canvas);
    this.t0 = performance.now();
    this.ciz();
  }
  boyut() {
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    const w = Math.max(1, Math.round(this.c.clientWidth * dpr)), h = Math.max(1, Math.round(this.c.clientHeight * dpr));
    if (this.c.width !== w || this.c.height !== h) { this.c.width = w; this.c.height = h; }
  }
  set acik(v) { this._acik = v; this._baslat(); }
  get acik() { return this._acik; }
  isikKaydir(x, y) { this.fare = [x, y]; this._baslat(); }
  // Hedefe yay-sönüm ile yaklaşır; etek gecikmesi hızdan gelir.
  _baslat() { if (!this.raf) this.raf = requestAnimationFrame((t) => this._adim(t)); }
  _adim(t) {
    this.raf = 0;
    const dt = Math.min(0.05, (t - (this.son || t)) / 1000) || 0.016; this.son = t;
    const k = 26, sn = 2 * Math.sqrt(k) * 0.82;
    const ivme = (this._acik - this.gor) * k - this.hiz * sn;
    this.hiz += ivme * dt; this.gor += this.hiz * dt;
    this.hfare[0] += (this.fare[0] - this.hfare[0]) * 0.06; this.hfare[1] += (this.fare[1] - this.hfare[1]) * 0.06;
    this.ciz();
    const devam = Math.abs(this._acik - this.gor) > 0.0005 || Math.abs(this.hiz) > 0.0005 ||
      Math.abs(this.fare[0] - this.hfare[0]) > 0.001;
    if (devam) this._baslat(); else this.son = 0;
  }
  ciz() {
    if (this.yok) return;
    const gl = this.gl, u = this.u;
    gl.viewport(0, 0, this.c.width, this.c.height);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(u.uRes, this.c.width, this.c.height);
    gl.uniform1f(u.uZaman, (performance.now() - this.t0) / 1000);
    gl.uniform1f(u.uAcik, Math.min(1.2, Math.max(-0.05, this.gor)));
    gl.uniform1f(u.uHiz, Math.max(-1, Math.min(1, this.hiz * 0.5)));
    gl.uniform1f(u.uTul, this.tul);
    gl.uniform2f(u.uFare, this.hfare[0], this.hfare[1]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
