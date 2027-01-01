// 3D錦鯉エンジン（描画とシミュレーションのみ）。UI・録画は index.html と Shared/studio の共通制作UIが担当する。
// オリジナル版（legacy.html）の造形・遊泳ロジックを移植。Three.js r128 をグローバルの THREE として使う。
const THREE = window.THREE;
const BOUND_X = 19.5;
const BOUND_Z = 10.6;
export const FIXED_DT = 1 / 30;
const KEY_COLORS = ['#00FF00', '#0000FF'];

export function createSeededRandom(seed) {
  let a = seed >>> 0;
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createKoiEngine({ canvas, state }) {
if (!THREE) throw new Error('Three.js を読み込めませんでした。');
const renderer = new THREE.WebGLRenderer({
  canvas, antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: 'high-performance'
});
renderer.setPixelRatio(1);
renderer.setSize(1920, 1080, false);
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy() || 1);
// クロマキー背景では、発光ハロー・水紋・コースティクスを消して色のにじみを防ぐ
// 背景なしで書き出す時も同じ
let clearBack = false;
const isKeyed = () => clearBack || KEY_COLORS.includes(state.background);

const scene = new THREE.Scene();
scene.background = new THREE.Color(state.background);

const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 200);
camera.position.set(0, 34, 0.01);
camera.up.set(0, 0, -1);
camera.lookAt(0, 0, 0);

// ライティング（緑色成分が突出しない純白・暖色金・ローズ・ロイヤルブルー構成）
const hemiLight = new THREE.HemisphereLight(0xfff5eb, 0x2b1d38, 1.0);
scene.add(hemiLight);

const mainLight = new THREE.DirectionalLight(0xfff8f0, 1.42);
mainLight.position.set(12, 32, 14);
scene.add(mainLight);

const warmRimLight = new THREE.DirectionalLight(0xff9e5e, 0.88);
warmRimLight.position.set(-16, 18, -14);
scene.add(warmRimLight);

const violetFillLight = new THREE.DirectionalLight(0x8b6eff, 0.58);
violetFillLight.position.set(14, 12, -18);
scene.add(violetFillLight);

// ==========================================
// 4. 高精細プロシージャルテクスチャ（緑色成分厳密排除）
// ==========================================
const KOI_VARIANTS = {
  kohaku: {
    name: '紅白',
    swatch: '#e62217',
    baseColor: '#fff9f5',
    hiColor: '#e62217',
    sumiColor: null,
    finBase: '#fff5ee',
    finTip: '#ffcabd',
    irisColor: '#ffd166',
    glowColor: 0xff7b42,
    roughness: 0.22,
    metalness: 0.06,
    clearcoat: 0.92
  },
  sanke: {
    name: '大正三色',
    swatch: '#ff5238',
    baseColor: '#fffaf6',
    hiColor: '#df1f14',
    sumiColor: '#14121d',
    finBase: '#fff5ee',
    finTip: '#f5c2b8',
    irisColor: '#ffcf5c',
    glowColor: 0xff854d,
    roughness: 0.22,
    metalness: 0.06,
    clearcoat: 0.92
  },
  showa: {
    name: '昭和三色',
    swatch: '#b81d13',
    baseColor: '#161321',
    hiColor: '#e82515',
    sumiColor: '#fff8f2',
    finBase: '#1d182b',
    finTip: '#ff6b4a',
    irisColor: '#ffaa33',
    glowColor: 0xff5526,
    roughness: 0.24,
    metalness: 0.08,
    clearcoat: 0.90
  },
  ogon: {
    name: '山吹黄金',
    swatch: '#ffb71c',
    baseColor: '#ffb71c',
    hiColor: '#ff8000',
    sumiColor: null,
    finBase: '#ffd15c',
    finTip: '#fff0b8',
    irisColor: '#fff3c4',
    glowColor: 0xffaa22,
    roughness: 0.16,
    metalness: 0.58,
    clearcoat: 0.96
  },
  platinum: {
    name: 'プラチナ黄金',
    swatch: '#fff0f5',
    baseColor: '#fff8fa',
    hiColor: '#ffe6ee',
    sumiColor: null,
    finBase: '#ffffff',
    finTip: '#f5d9e6',
    irisColor: '#ffd470',
    glowColor: 0xfff0f5,
    roughness: 0.15,
    metalness: 0.52,
    clearcoat: 0.98
  },
  tancho: {
    name: '丹頂',
    swatch: '#ff8a80',
    baseColor: '#fffafa',
    hiColor: '#ea1d15',
    sumiColor: null,
    tanchoOnly: true,
    finBase: '#fff6f6',
    finTip: '#ffd4d4',
    irisColor: '#ffd166',
    glowColor: 0xff7052,
    roughness: 0.20,
    metalness: 0.08,
    clearcoat: 0.95
  },
  asagi: {
    name: '幻想浅黄・青紫',
    swatch: '#6c76e8',
    baseColor: '#4852b8',
    hiColor: '#ff4929',
    sumiColor: '#25286e',
    asagiStyle: true,
    finBase: '#ff6845',
    finTip: '#ffb8a6',
    irisColor: '#ffcf66',
    glowColor: 0x826eff,
    roughness: 0.20,
    metalness: 0.32,
    clearcoat: 0.94
  }
};

function pickVariantKey(index, rng) {
  const mode = state.paletteMode;
  if (mode === 'custom') {
    const list = state.customColors;
    return customVariant(list[(index + Math.floor(rng() * list.length)) % list.length]);
  }
  if (mode === 'golden') {
    const list = ['ogon', 'ogon', 'platinum', 'ogon', 'platinum'];
    return list[(index + Math.floor(rng() * 5)) % list.length];
  }
  if (mode === 'kohaku') {
    const list = ['kohaku', 'sanke', 'tancho', 'kohaku', 'platinum'];
    return list[(index + Math.floor(rng() * 5)) % list.length];
  }
  if (mode === 'mystic') {
    const list = ['asagi', 'platinum', 'asagi', 'showa', 'asagi'];
    return list[(index + Math.floor(rng() * 5)) % list.length];
  }
  if (mode === 'crimson') {
    const list = ['showa', 'kohaku', 'showa', 'sanke', 'tancho'];
    return list[(index + Math.floor(rng() * 5)) % list.length];
  }
  const mixedList = ['kohaku', 'sanke', 'ogon', 'showa', 'platinum', 'tancho', 'asagi'];
  return mixedList[(index + Math.floor(rng() * 7)) % mixedList.length];
}

// 1024x512 ウロコバンプマップ（u=0尾左, u=1頭右 / x>=0.74は無鱗 / 尾向きの丸弧）
let sharedScaleBumpMap = null;
function getSharedScaleBumpMap() {
  if (sharedScaleBumpMap) return sharedScaleBumpMap;
  const w = 1024;
  const h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#707070';
  ctx.fillRect(0, 0, w, h);

  const cols = 38;
  const rows = 22;
  const cellW = w / cols;
  const cellH = h / rows;

  for (let col = 0; col < cols; col++) {
    const cx = col * cellW + cellW * 0.5;
    if (cx >= w * 0.74) continue; // 頭部・鰓蓋は滑らかな無鱗
    for (let row = 0; row <= rows; row++) {
      const offsetY = (col % 2) * (cellH * 0.5);
      const cy = row * cellH + offsetY;
      const r = Math.max(cellW, cellH) * 0.62;

      const grad = ctx.createRadialGradient(cx + r * 0.14, cy, r * 0.08, cx, cy, r);
      grad.addColorStop(0.0, '#ededed');
      grad.addColorStop(0.70, '#9a9a9a');
      grad.addColorStop(0.92, '#424242');
      grad.addColorStop(1.0, '#222222');

      ctx.fillStyle = grad;
      ctx.beginPath();
      // 左向き（尾方向）の丸いフチ
      ctx.arc(cx, cy, r, Math.PI * 0.52, Math.PI * 1.48);
      ctx.closePath();
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  sharedScaleBumpMap = tex;
  return tex;
}

// 1024x512 魚体スキンテクスチャ（v=0.5 / y=h*0.5 が背中真上、腹は上下端）
function createKoiSkinTexture(variantKey, seedVal) {
  const variant = KOI_VARIANTS[variantKey];
  const rng = createSeededRandom(seedVal);
  const w = 1024;
  const h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  if (variant.asagiStyle) {
    // 幻想浅黄・青紫：背に青紫の網目＋腹と側面に朱色
    const asagiGrad = ctx.createLinearGradient(0, 0, 0, h);
    asagiGrad.addColorStop(0.0, '#ff5938');
    asagiGrad.addColorStop(0.22, '#ff6845');
    asagiGrad.addColorStop(0.32, '#4852b8');
    asagiGrad.addColorStop(0.50, '#383fa0');
    asagiGrad.addColorStop(0.68, '#4852b8');
    asagiGrad.addColorStop(0.78, '#ff6845');
    asagiGrad.addColorStop(1.0, '#ff5938');
    ctx.fillStyle = asagiGrad;
    ctx.fillRect(0, 0, w, h);
  } else {
    const bodyGrad = ctx.createLinearGradient(0, 0, 0, h);
    bodyGrad.addColorStop(0.0, '#fff7f4');
    bodyGrad.addColorStop(0.18, '#fff7f4');
    bodyGrad.addColorStop(0.32, variant.baseColor);
    bodyGrad.addColorStop(0.50, variant.baseColor);
    bodyGrad.addColorStop(0.68, variant.baseColor);
    bodyGrad.addColorStop(0.82, '#fff7f4');
    bodyGrad.addColorStop(1.0, '#fff7f4');
    ctx.fillStyle = bodyGrad;
    ctx.fillRect(0, 0, w, h);
  }

  if (variant.tanchoOnly) {
    // 丹頂：額の中央（x=0.86, y=0.50）に丸い紅斑
    ctx.fillStyle = variant.hiColor;
    ctx.beginPath();
    ctx.ellipse(w * 0.86, h * 0.50, w * 0.055, h * 0.13, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (variant.hiColor && !variant.asagiStyle) {
    const patchCount = 3 + Math.floor(rng() * 4);
    for (let i = 0; i < patchCount; i++) {
      const px = w * (0.14 + rng() * 0.68);
      const py = h * (0.34 + rng() * 0.32);
      const rx = w * (0.075 + rng() * 0.11);
      const ry = h * (0.13 + rng() * 0.21);
      const phaseSeed = rng() * 6.28;

      ctx.fillStyle = variant.hiColor;
      ctx.beginPath();
      const steps = 16;
      for (let s = 0; s <= steps; s++) {
        const ang = (s / steps) * Math.PI * 2;
        const wobble = 0.80 + 0.30 * Math.sin(ang * 3 + phaseSeed);
        const x = px + Math.cos(ang) * rx * wobble;
        const y = py + Math.sin(ang) * ry * wobble;
        if (s === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
    }
  }

  if (variant.sumiColor && !variant.asagiStyle) {
    const sumiCount = 3 + Math.floor(rng() * 5);
    ctx.fillStyle = variant.sumiColor;
    for (let i = 0; i < sumiCount; i++) {
      const sx = w * (0.14 + rng() * 0.68);
      const sy = h * (0.26 + rng() * 0.48);
      const rx = w * (0.030 + rng() * 0.055);
      const ry = h * (0.065 + rng() * 0.12);
      ctx.beginPath();
      ctx.ellipse(sx, sy, rx, ry, rng() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ウロコ網目線（胴体 x < w * 0.74 のみ、左向き=尾向きの丸いフチ）
  const cols = 38;
  const rows = 22;
  const cellW = w / cols;
  const cellH = h / rows;
  ctx.strokeStyle = variant.asagiStyle
    ? 'rgba(205, 212, 255, 0.42)'
    : 'rgba(255, 238, 225, 0.22)';
  ctx.lineWidth = 1.3;

  for (let col = 1; col < cols; col++) {
    const cx = col * cellW + cellW * 0.5;
    if (cx >= w * 0.74) continue;
    for (let row = 0; row <= rows; row++) {
      const offsetY = (col % 2) * (cellH * 0.5);
      const cy = row * cellH + offsetY;
      if (cy < h * 0.16 || cy > h * 0.84) continue;
      const r = Math.max(cellW, cellH) * 0.60;
      ctx.beginPath();
      ctx.arc(cx, cy, r, Math.PI * 0.52, Math.PI * 1.48);
      ctx.stroke();
    }
  }

  // 鰓蓋（x ≈ w * 0.78）の繊細な陰影カーブ
  ctx.strokeStyle = 'rgba(30, 18, 24, 0.22)';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(w * 0.78, h * 0.20);
  ctx.quadraticCurveTo(w * 0.735, h * 0.34, w * 0.765, h * 0.45);
  ctx.moveTo(w * 0.78, h * 0.80);
  ctx.quadraticCurveTo(w * 0.735, h * 0.66, w * 0.765, h * 0.55);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

// 軟条入り半透明ヒレテクスチャ（キャッシュして高速化）
const finTextureCache = {};
function getFinTexture(variantKey) {
  if (finTextureCache[variantKey]) return finTextureCache[variantKey];
  const variant = KOI_VARIANTS[variantKey];
  const w = 256;
  const h = 256;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, w, 0);
  grad.addColorStop(0.0, variant.finBase);
  grad.addColorStop(0.65, variant.finTip);
  grad.addColorStop(1.0, 'rgba(255, 240, 235, 0.14)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(255, 235, 220, 0.42)';
  ctx.lineWidth = 1.6;
  for (let i = 1; i < 18; i++) {
    const y = (i / 18) * h;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.5 + (y - h * 0.5) * 0.28);
    ctx.quadraticCurveTo(w * 0.5, y, w, y + (y - h * 0.5) * 0.14);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  finTextureCache[variantKey] = tex;
  return tex;
}

// 非緑色の下側水平ハロー用テクスチャ
let sharedGlowHaloMap = null;
function getSharedGlowHaloMap() {
  if (sharedGlowHaloMap) return sharedGlowHaloMap;
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  const grad = ctx.createRadialGradient(
    size * 0.5, size * 0.5, size * 0.04,
    size * 0.5, size * 0.5, size * 0.48
  );
  grad.addColorStop(0.0, 'rgba(255, 235, 210, 0.85)');
  grad.addColorStop(0.35, 'rgba(255, 170, 115, 0.42)');
  grad.addColorStop(0.72, 'rgba(255, 110, 85, 0.12)');
  grad.addColorStop(1.0, 'rgba(255, 80, 60, 0.0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  tex.needsUpdate = true;
  sharedGlowHaloMap = tex;
  return tex;
}

// ==========================================
// 5. Fritsch-Carlson 単調3次スプライン & 解剖学的ジオメトリ
// ==========================================
const Z_MIN = -1.75;
const Z_MAX = 1.55;
const BODY_LEN = Z_MAX - Z_MIN;

function createMonotoneSpline(points) {
  const n = points.length;
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const dxs = [];
  const ms = [];
  for (let i = 0; i < n - 1; i++) {
    const dx = Math.max(1e-6, xs[i + 1] - xs[i]);
    dxs.push(dx);
    ms.push((ys[i + 1] - ys[i]) / dx);
  }
  const c1s = [ms[0]];
  for (let i = 0; i < n - 2; i++) {
    const m = ms[i];
    const mNext = ms[i + 1];
    if (m * mNext <= 0) {
      c1s.push(0);
    } else {
      const dx0 = dxs[i];
      const dx1 = dxs[i + 1];
      const common = dx0 + dx1;
      const denom = (common + dx1) / m + (common + dx0) / mNext;
      c1s.push(Math.abs(denom) < 1e-9 ? 0 : (3 * common) / denom);
    }
  }
  c1s.push(ms[n - 2]);

  const c2s = [];
  const c3s = [];
  for (let i = 0; i < n - 1; i++) {
    const c1 = c1s[i];
    const m = ms[i];
    const invDx = 1 / dxs[i];
    const common = c1 + c1s[i + 1] - m - m;
    c2s.push((m - c1 - common) * invDx);
    c3s.push(common * invDx * invDx);
  }

  return function (t) {
    if (t <= xs[0]) return ys[0];
    if (t >= xs[n - 1]) return ys[n - 1];
    let lo = 0;
    let hi = n - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (xs[mid] <= t) lo = mid;
      else hi = mid;
    }
    const d = t - xs[lo];
    const v = ys[lo] + c1s[lo] * d + c2s[lo] * d * d + c3s[lo] * d * d * d;
    return Number.isFinite(v) ? Math.max(0.002, v) : Math.max(0.002, ys[lo]);
  };
}

const evalRx = createMonotoneSpline([
  [0.00, 0.055], [0.08, 0.085], [0.20, 0.145], [0.35, 0.255],
  [0.50, 0.380], [0.63, 0.465], [0.72, 0.475], [0.80, 0.435],
  [0.88, 0.355], [0.94, 0.250], [0.985, 0.130], [1.00, 0.004]
]);
const evalRy = createMonotoneSpline([
  [0.00, 0.135], [0.08, 0.175], [0.20, 0.230], [0.35, 0.320],
  [0.50, 0.425], [0.63, 0.485], [0.72, 0.480], [0.80, 0.435],
  [0.88, 0.355], [0.94, 0.255], [0.985, 0.140], [1.00, 0.004]
]);

function getKoiBodyProfile(t) {
  const tc = THREE.MathUtils.clamp(t, 0, 1);
  return {
    rx: evalRx(tc),
    ry: evalRy(tc),
    yCenter: Math.sin(tc * Math.PI) * 0.06
  };
}

// 共通背骨カーブ関数（全パーツ・全頂点で同一計算を共有）
function getSpineOffset(z, simTime, freq, ampBase, phase, turnBias) {
  const normFromHead = THREE.MathUtils.clamp((Z_MAX - z) / BODY_LEN, 0, 1);
  const envelope = Math.pow(normFromHead, 1.65);
  return Math.sin(simTime * freq - normFromHead * 3.8 + phase) * ampBase * envelope + turnBias * normFromHead * normFromHead;
}

function getSpineSlope(z, simTime, freq, ampBase, phase, turnBias) {
  const eps = 0.04;
  const x1 = getSpineOffset(z + eps, simTime, freq, ampBase, phase, turnBias);
  const x0 = getSpineOffset(z - eps, simTime, freq, ampBase, phase, turnBias);
  return (x1 - x0) / (2 * eps);
}

function createAnatomicalKoiBodyGeometry() {
  const segZ = 56;
  const segRad = 28;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let iz = 0; iz <= segZ; iz++) {
    const t = iz / segZ;
    const z = Z_MIN + t * BODY_LEN;
    const prof = getKoiBodyProfile(t);

    for (let ir = 0; ir <= segRad; ir++) {
      // v=0.5 (theta=+π/2) が背中真上(+Y)、シーム(v=0,1)が腹の下(-Y)
      const theta = (ir / segRad) * Math.PI * 2 - Math.PI / 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      const yMod = sinT >= 0 ? sinT * prof.ry : sinT * prof.ry * 0.78;
      const x = cosT * prof.rx;
      const y = prof.yCenter + yMod;

      positions.push(x, y, z);
      uvs.push(t, ir / segRad);
    }
  }

  const stride = segRad + 1;
  for (let iz = 0; iz < segZ; iz++) {
    for (let ir = 0; ir < segRad; ir++) {
      const a = iz * stride + ir;
      const b = (iz + 1) * stride + ir;
      const c = (iz + 1) * stride + (ir + 1);
      const d = iz * stride + (ir + 1);
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createDorsalFinGeometry() {
  const segX = 24;
  const segY = 8;
  const geo = new THREE.PlaneGeometry(1.15, 0.48, segX, segY);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const lx = pos.getX(i);
    const ly = pos.getY(i);
    const u = Math.max(0, (lx + 0.575) / 1.15); // 丸め誤差で負になるとpowがNaNになり、ヒレの付け根が欠ける
    const v = (ly + 0.24) / 0.48;

    const heightProfile = Math.sin(Math.pow(u, 0.75) * Math.PI) * (0.45 + u * 0.55);
    const z = (u - 0.5) * 1.15 - (1 - u) * v * 0.22;
    const y = v * 0.48 * heightProfile;
    pos.setXYZ(i, 0, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

function createCaudalFinGeometry() {
  const segZ = 18;
  const segY = 20;
  const geo = new THREE.PlaneGeometry(1.08, 0.96, segZ, segY);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const lx = pos.getX(i);
    const ly = pos.getY(i);
    const u = Math.max(0, 1.0 - (lx + 0.54) / 1.08);
    const v = ly / 0.48;

    const spread = 0.14 + Math.pow(u, 0.85) * 0.50;
    const forkNotch = 1.0 - Math.exp(-v * v * 5.0) * 0.22 * u;
    const z = -u * 1.10 * forkNotch;
    const y = v * spread;
    // 真上俯瞰でも薄く消えない微細フレア
    const flareX = Math.sin(v * Math.PI * 0.85) * 0.055 * u;
    pos.setXYZ(i, flareX, y, z);
  }
  geo.computeVertexNormals();
  // 付け根側をヒレ模様の不透明な側に合わせ、体と途切れず先端に向かって透けるようにする
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
  return geo;
}

// 前縁が前方(+Z)・後縁が後方(-Z)になる優美な扇形胸びれ
function createPectoralFinGeometry() {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.02);
  shape.bezierCurveTo(0.18, 0.18, 0.48, 0.18, 0.64, -0.02);
  shape.bezierCurveTo(0.68, -0.18, 0.52, -0.34, 0.30, -0.34);
  shape.bezierCurveTo(0.12, -0.30, 0.02, -0.16, 0, -0.06);
  shape.closePath();

  const geo = new THREE.ShapeGeometry(shape, 14);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const dist = Math.hypot(x, z);
    pos.setY(i, Math.sin(dist * 3.4) * 0.02);
    uv.setXY(i, THREE.MathUtils.clamp(x / 0.68, 0, 1), THREE.MathUtils.clamp(0.5 + z / 0.68, 0, 1));
  }
  geo.computeVertexNormals();
  return geo;
}

function createPelvicFinGeometry() {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(0.12, 0.08, 0.28, 0.04, 0.38, -0.10);
  shape.bezierCurveTo(0.32, -0.22, 0.14, -0.22, 0, -0.08);
  shape.closePath();
  const geo = new THREE.ShapeGeometry(shape, 10);
  geo.rotateX(-Math.PI / 2);
  return geo;
}

function createBarbelGeometry(isLong) {
  const len = isLong ? 0.24 : 0.15;
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(len * 0.48, -len * 0.24, -len * 0.20),
    new THREE.Vector3(len * 0.88, -len * 0.46, -len * 0.56)
  ]);
  return new THREE.TubeGeometry(curve, 8, 0.013, 6, false);
}

const sharedPectoralGeo = createPectoralFinGeometry();
const sharedPelvicGeo = createPelvicFinGeometry();
const sharedLongBarbelGeo = createBarbelGeometry(true);
const sharedShortBarbelGeo = createBarbelGeometry(false);
const sharedEyeSphereGeo = new THREE.SphereGeometry(0.056, 14, 14);
const sharedPupilGeo = new THREE.SphereGeometry(0.032, 10, 10);
const sharedGlowHaloGeo = new THREE.PlaneGeometry(2.8, 4.8);
sharedGlowHaloGeo.rotateX(-Math.PI / 2);

// ==========================================
// 6. 水中コースティクス（62×38）＆非緑色水紋
// ==========================================
function createCausticsTexture() {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(255, 240, 225, 0.25)';
  ctx.lineWidth = 2.2;
  const nodes = [];
  const rng = createSeededRandom(777);
  for (let i = 0; i < 42; i++) {
    nodes.push({ x: rng() * size, y: rng() * size });
  }
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const dx = nodes[i].x - nodes[j].x;
      const dy = nodes[i].y - nodes[j].y;
      const d = Math.hypot(dx, dy);
      if (d < 135) {
        ctx.beginPath();
        ctx.moveTo(nodes[i].x, nodes[i].y);
        ctx.quadraticCurveTo(
          (nodes[i].x + nodes[j].x) * 0.5 + 14,
          (nodes[i].y + nodes[j].y) * 0.5 - 14,
          nodes[j].x,
          nodes[j].y
        );
        ctx.stroke();
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 2.5);
  return tex;
}

const causticsPlaneMat = new THREE.MeshBasicMaterial({
  map: createCausticsTexture(),
  transparent: true,
  opacity: 0.35,
  blending: THREE.AdditiveBlending,
  depthWrite: false
});
const causticsPlane = new THREE.Mesh(new THREE.PlaneGeometry(62, 38), causticsPlaneMat);
causticsPlane.rotation.x = -Math.PI / 2;
causticsPlane.position.y = 1.65;
scene.add(causticsPlane);

// 水紋。位置と時刻だけを記録し、描く時に使い回しのメッシュへ反映する
let ripples = [];
const rippleMeshes = [];
const rippleGeo = new THREE.RingGeometry(0.88, 1.0, 48);
rippleGeo.rotateX(-Math.PI / 2);

function spawnRipple(x, z, color) {
  if (ripples.length <= 26) ripples.push({ x, z, color, age: 0 });
}
const RIPPLE_AGE = 2.2;
function drawRipples() {
  const shown = !isKeyed() && state.causticsIntensity > 0.02;
  ripples.forEach((r, i) => {
    let mesh = rippleMeshes[i];
    if (!mesh) {
      mesh = rippleMeshes[i] = new THREE.Mesh(rippleGeo, new THREE.MeshBasicMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false }));
      scene.add(mesh);
    }
    const p = r.age / RIPPLE_AGE, sc = 0.25 + p * 2.8;
    mesh.position.set(r.x, 1.55, r.z);
    mesh.scale.set(sc, 1, sc);
    mesh.material.color.set(r.color);
    mesh.material.opacity = (1 - p) * 0.45 * state.causticsIntensity;
  });
  rippleMeshes.forEach((m, i) => { m.visible = shown && i < ripples.length; });
}

// ==========================================
// 7. 個体自律・自由遊泳する錦鯉エージェント
// ==========================================
const koiGroup = new THREE.Group();
scene.add(koiGroup);

class KoiAgent {
  constructor(index) {
    this.index = index;
    this.root = new THREE.Group();
    this.tiltGroup = new THREE.Group();
    this.root.add(this.tiltGroup);
    this.pos = new THREE.Vector3();
    this.vel = new THREE.Vector3();
    this.acc = new THREE.Vector3();

    this.variantKey = variantOf(index);
    this.dress = this.variantKey + '|' + state.seed;
    const variant = KOI_VARIANTS[this.variantKey];
    const skinTex = skinOf(this.variantKey, state.seed + index * 131);
    const finTex = getFinTexture(this.variantKey);
    const glowCol = new THREE.Color(variant.glowColor);

    this.bodyGeo = createAnatomicalKoiBodyGeometry();
    this.bodyBasePos = Float32Array.from(this.bodyGeo.attributes.position.array);

    this.bodyMat = new THREE.MeshPhysicalMaterial({
      map: skinTex,
      bumpMap: getSharedScaleBumpMap(),
      bumpScale: 0.024,
      emissive: glowCol,
      emissiveMap: skinTex,
      emissiveIntensity: 0.46,
      roughness: variant.roughness,
      metalness: variant.metalness,
      clearcoat: variant.clearcoat,
      clearcoatRoughness: 0.12,
      reflectivity: 0.95
    });
    this.bodyMesh = new THREE.Mesh(this.bodyGeo, this.bodyMat);
    this.tiltGroup.add(this.bodyMesh);

    this.finMat = new THREE.MeshPhysicalMaterial({
      map: finTex,
      emissive: glowCol,
      emissiveMap: finTex,
      emissiveIntensity: 0.38,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      roughness: 0.25,
      clearcoat: 0.85,
      depthWrite: false
    });

    // 下側水平ハローメッシュ（y = -0.45、模様を一切濁らせず幻想的に浮かせる）
    this.glowHaloMat = new THREE.MeshBasicMaterial({
      map: getSharedGlowHaloMap(),
      color: glowCol,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    this.glowHalo = new THREE.Mesh(sharedGlowHaloGeo, this.glowHaloMat);
    this.glowHalo.position.set(0, -0.45, -0.10);
    this.glowHalo.renderOrder = -1;
    this.tiltGroup.add(this.glowHalo);

    // 背びれ
    this.dorsalGeo = createDorsalFinGeometry();
    this.dorsalBasePos = Float32Array.from(this.dorsalGeo.attributes.position.array);
    this.dorsalMesh = new THREE.Mesh(this.dorsalGeo, this.finMat);
    this.dorsalMesh.position.set(0, 0.34, -0.22);
    this.tiltGroup.add(this.dorsalMesh);

    // 尾びれ（z = -1.70 で尾柄内側にわずかに埋め込み隙間ゼロ）
    this.caudalGeo = createCaudalFinGeometry();
    this.caudalBasePos = Float32Array.from(this.caudalGeo.attributes.position.array);
    this.caudalMesh = new THREE.Mesh(this.caudalGeo, this.finMat);
    this.caudalMesh.position.set(0, 0.02, -1.70);
    this.tiltGroup.add(this.caudalMesh);

    // 左右の胸びれ（z=0.62, x=±0.34 に埋め込み）
    this.leftPectoral = new THREE.Mesh(sharedPectoralGeo, this.finMat);
    this.leftPectoral.position.set(0.34, -0.12, 0.62);
    this.tiltGroup.add(this.leftPectoral);

    this.rightPectoral = new THREE.Mesh(sharedPectoralGeo, this.finMat);
    this.rightPectoral.scale.x = -1;
    this.rightPectoral.position.set(-0.34, -0.12, 0.62);
    this.tiltGroup.add(this.rightPectoral);

    // 左右の腹びれ（z=-0.15, x=±0.20, y=-0.24）
    this.leftPelvic = new THREE.Mesh(sharedPelvicGeo, this.finMat);
    this.leftPelvic.position.set(0.20, -0.24, -0.15);
    this.tiltGroup.add(this.leftPelvic);

    this.rightPelvic = new THREE.Mesh(sharedPelvicGeo, this.finMat);
    this.rightPelvic.scale.x = -1;
    this.rightPelvic.position.set(-0.20, -0.24, -0.15);
    this.tiltGroup.add(this.rightPelvic);

    // 左右の目（z=1.08, x=±0.33, y=0.13 に半埋め込み）
    this.irisMat = new THREE.MeshStandardMaterial({
      color: variant.irisColor,
      roughness: 0.2,
      metalness: 0.6
    });
    this.pupilMat = new THREE.MeshBasicMaterial({ color: 0x09080d });

    this.eyeGroups = [];
    [1, -1].forEach((sign) => {
      const eyeGroup = new THREE.Group();
      eyeGroup.position.set(sign * 0.33, 0.13, 1.08);
      const iris = new THREE.Mesh(sharedEyeSphereGeo, this.irisMat);
      const pupil = new THREE.Mesh(sharedPupilGeo, this.pupilMat);
      pupil.position.set(sign * 0.032, 0.008, 0.015);
      eyeGroup.add(iris, pupil);
      eyeGroup.userData = { baseX: sign * 0.33, baseY: 0.13, baseZ: 1.08 };
      this.eyeGroups.push(eyeGroup);
      this.tiltGroup.add(eyeGroup);
    });

    // 左右各2本の口ヒゲ（z=1.42 / 1.48 に埋め込み）
    this.barbelMat = new THREE.MeshStandardMaterial({
      color: variant.finBase,
      roughness: 0.4
    });
    this.barbels = [];
    [1, -1].forEach((sign) => {
      const longB = new THREE.Mesh(sharedLongBarbelGeo, this.barbelMat);
      longB.scale.x = sign;
      longB.position.set(sign * 0.14, -0.04, 1.42);
      longB.userData = { baseX: sign * 0.14, baseY: -0.04, baseZ: 1.42 };
      const shortB = new THREE.Mesh(sharedShortBarbelGeo, this.barbelMat);
      shortB.scale.x = sign;
      shortB.position.set(sign * 0.09, -0.02, 1.48);
      shortB.userData = { baseX: sign * 0.09, baseY: -0.02, baseZ: 1.48 };
      this.barbels.push(longB, shortB);
      this.tiltGroup.add(longB, shortB);
    });

    koiGroup.add(this.root);
  }

  // シードと配色に合わせて、模様と色を着せ替える
  redress() {
    const key = variantOf(this.index), dress = key + '|' + state.seed;
    if (dress === this.dress) return;
    this.dress = dress;
    this.variantKey = key;
    const variant = KOI_VARIANTS[key];
    const skinTex = skinOf(key, state.seed + this.index * 131);
    const finTex = getFinTexture(this.variantKey);
    const glowCol = new THREE.Color(variant.glowColor);

    this.bodyMat.map = skinTex;
    this.bodyMat.emissive.copy(glowCol);
    this.bodyMat.emissiveMap = skinTex;
    this.bodyMat.roughness = variant.roughness;
    this.bodyMat.metalness = variant.metalness;
    this.bodyMat.clearcoat = variant.clearcoat;
    this.bodyMat.needsUpdate = true;

    this.finMat.map = finTex;
    this.finMat.emissive.copy(glowCol);
    this.finMat.emissiveMap = finTex;
    this.finMat.needsUpdate = true;

    this.glowHaloMat.color.copy(glowCol);
    this.irisMat.color.set(variant.irisColor);
    this.barbelMat.color.set(variant.finBase);
  }

  // 泳ぎ始めの位置と個性。シードと番号だけで決まる
  spawn() {
    const rng = streamAt(state.seed + 999, this.index * 14);
    // 16:9 楕円境界内に美しく一様分散配置
    const angle = rng() * Math.PI * 2;
    const radius = Math.sqrt(rng()) * 0.90;
    this.pos.set(
      Math.cos(angle) * BOUND_X * radius,
      (rng() - 0.5) * 1.4,
      Math.sin(angle) * BOUND_Z * radius
    );
    const heading = rng() * Math.PI * 2;

    this.cruiseSpeedFactor = 0.72 + rng() * 0.58;
    this.turnBiasSign = rng() > 0.5 ? 1 : -1;
    this.arcTurnRate = (0.14 + rng() * 0.26) * this.turnBiasSign;
    this.wanderTimer = 1.5 + rng() * 3.5;
    this.wanderSeed = rng() * 100.0;

    this.vel.set(Math.sin(heading), 0, Math.cos(heading)).multiplyScalar(3.2 * this.cruiseSpeedFactor);

    this.individualScale = 0.78 + rng() * 0.46;
    this.phase = rng() * Math.PI * 2;
    this.baseFreq = 5.2 + rng() * 1.8;
    this.currentRoll = 0;
    this.rippleCooldown = rng() * 2.5;
    this.heading = heading;
    this.turnRate = 0;
    this.swim = 0;
    this.draws = 0;
  }

  // 泳いでいる途中の乱数。何度再生しても同じ値になる
  random() {
    return createSeededRandom(state.seed * 31 + this.index * 7919 + this.draws++ * 104729)();
  }

  update(dt, simTime, allKoi) {
    const sepForce = new THREE.Vector3();
    const aliForce = new THREE.Vector3();
    const cohForce = new THREE.Vector3();
    let neighborCount = 0;

    const perceptionRadius = 4.5;
    const separationRadius = 2.6;

    for (let i = 0; i < allKoi.length; i++) {
      const other = allKoi[i];
      if (other === this) continue;
      const dist = this.pos.distanceTo(other.pos);
      if (dist < perceptionRadius && dist > 0.001) {
        if (state.cohesion > 0.01) {
          aliForce.add(other.vel);
          cohForce.add(other.pos);
          neighborCount++;
        }
        if (dist < separationRadius) {
          const diff = new THREE.Vector3().subVectors(this.pos, other.pos).divideScalar(dist * dist);
          sepForce.add(diff);
        }
      }
    }

    this.acc.set(0, 0, 0);

    if (neighborCount > 0 && state.cohesion > 0.01) {
      aliForce.divideScalar(neighborCount).normalize().multiplyScalar(3.4).sub(this.vel).clampLength(0, 2.4);
      cohForce.divideScalar(neighborCount).sub(this.pos).normalize().multiplyScalar(3.4).sub(this.vel).clampLength(0, 2.0);
      this.acc.addScaledVector(aliForce, 0.55 * state.cohesion);
      this.acc.addScaledVector(cohForce, 0.50 * state.cohesion);
    }

    this.acc.addScaledVector(sepForce, 2.8);

    this.wanderTimer -= dt;
    if (this.wanderTimer <= 0) {
      this.wanderTimer = 2.2 + this.random() * 4.0;
      this.arcTurnRate = (this.random() - 0.5) * 0.72;
    }

    const currentHeading = Math.atan2(this.vel.x, this.vel.z);
    const meander = Math.sin(simTime * 0.95 + this.wanderSeed) * 0.35 + this.arcTurnRate;
    const steerAngle = currentHeading + Math.PI * 0.5;
    this.acc.x += Math.sin(steerAngle) * meander * 1.45;
    this.acc.z += Math.cos(steerAngle) * meander * 1.45;

    // 16:9 楕円境界の滑らかな内側誘導
    const ellipseDist = Math.hypot(this.pos.x / BOUND_X, this.pos.z / BOUND_Z);
    if (ellipseDist > 1.0) {
      const pullStrength = (ellipseDist - 1.0) * 14.0;
      const radialDist = Math.hypot(this.pos.x, this.pos.z) || 1;
      const inwardX = -this.pos.x / radialDist;
      const inwardZ = -this.pos.z / radialDist;
      const tangentX = -inwardZ * this.turnBiasSign * 0.45;
      const tangentZ = inwardX * this.turnBiasSign * 0.45;
      this.acc.x += (inwardX + tangentX) * pullStrength;
      this.acc.z += (inwardZ + tangentZ) * pullStrength;
    }

    const targetY = Math.sin(simTime * 0.6 + this.phase) * 0.55;
    this.acc.y += (targetY - this.pos.y) * 1.35;

    this.vel.addScaledVector(this.acc, dt);
    const targetSpeed = (3.15 * this.cruiseSpeedFactor + Math.sin(simTime * 1.3 + this.phase) * 0.42) * state.swimSpeed;
    this.vel.y *= 0.92;
    const horizSpeed = Math.hypot(this.vel.x, this.vel.z);
    if (horizSpeed > 0.001) {
      const clamped = THREE.MathUtils.lerp(horizSpeed, targetSpeed, 0.12);
      this.vel.x = (this.vel.x / horizSpeed) * clamped;
      this.vel.z = (this.vel.z / horizSpeed) * clamped;
    }

    this.pos.addScaledVector(this.vel, dt);
    const newHeading = Math.atan2(this.vel.x, this.vel.z);
    this.heading = newHeading;

    let turnRate = newHeading - currentHeading;
    while (turnRate > Math.PI) turnRate -= Math.PI * 2;
    while (turnRate < -Math.PI) turnRate += Math.PI * 2;
    const targetRoll = THREE.MathUtils.clamp(-turnRate * 14.0, -0.44, 0.44);
    this.currentRoll = THREE.MathUtils.lerp(this.currentRoll, targetRoll, 0.1);
    this.turnRate = turnRate;
    this.swim += dt * this.baseFreq * (0.72 + 0.28 * state.swimSpeed * this.cruiseSpeedFactor);

    this.rippleCooldown -= dt;
    if (this.rippleCooldown <= 0 && this.pos.y > 0.25) {
      this.rippleCooldown = 2.8 + this.random() * 2.5;
      spawnRipple(this.pos.x, this.pos.z, variantOf(this.index) === 'ogon' ? 0xffe49e : 0xffe8e0);
    }
  }

  // 今の状態で、体の形と色を作る（時間は進めない）
  pose(simTime) {
    const { turnRate, swim } = this;
    this.redress();
    this.root.position.copy(this.pos);
    this.root.rotation.y = this.heading;
    this.tiltGroup.rotation.z = this.currentRoll;

    const s = this.individualScale * state.fishScale;
    this.root.scale.set(s, s, s);

    const glowPulse = 1.0 + Math.sin(simTime * 2.4 + this.phase) * 0.09;
    const gVal = state.glowIntensity * glowPulse;
    this.bodyMat.emissiveIntensity = 0.48 * gVal;
    this.finMat.emissiveIntensity = 0.40 * gVal;
    // クロマキー時は下側ハローを控えめ/非表示にして緑色へのにじみを防止
    this.glowHaloMat.opacity = isKeyed() ? 0 : Math.min(0.75, 0.38 * gVal);
    this.glowHalo.visible = !isKeyed() && state.glowIntensity > 0.01;

    // 共通背骨カーブ関数（getSpineOffset / getSpineSlope）による完全一体モーション
    const ampBase = 0.14 * state.waveStrength;
    const turnBias = THREE.MathUtils.clamp(turnRate * 4.5, -0.26, 0.26);

    const bPos = this.bodyGeo.attributes.position;
    for (let i = 0; i < bPos.count; i++) {
      const bx = this.bodyBasePos[i * 3];
      const by = this.bodyBasePos[i * 3 + 1];
      const bz = this.bodyBasePos[i * 3 + 2];
      const spX = getSpineOffset(bz, swim, 1, ampBase, this.phase, turnBias);
      bPos.setXYZ(i, bx + spX, by, bz);
    }
    bPos.needsUpdate = true;

    // 尾びれ（z=-1.70 で尾柄内側に密着＆遅延追従波動）
    const tailX = getSpineOffset(-1.70, swim, 1, ampBase, this.phase, turnBias);
    const tailSlope = getSpineSlope(-1.70, swim, 1, ampBase, this.phase, turnBias);
    this.caudalMesh.position.x = tailX;
    this.caudalMesh.rotation.y = Math.atan(tailSlope) * 0.45;
    const cPos = this.caudalGeo.attributes.position;
    for (let i = 0; i < cPos.count; i++) {
      const cx = this.caudalBasePos[i * 3];
      const cy = this.caudalBasePos[i * 3 + 1];
      const cz = this.caudalBasePos[i * 3 + 2];
      const finDist = THREE.MathUtils.clamp(-cz / 1.10, 0, 1);
      const finLagWave = Math.sin(swim - 3.8 - finDist * 2.1 + this.phase) * (ampBase * 1.45 * finDist);
      cPos.setXYZ(i, cx + finLagWave, cy, cz);
    }
    cPos.needsUpdate = true;

    // 背びれ
    const dPos = this.dorsalGeo.attributes.position;
    for (let i = 0; i < dPos.count; i++) {
      const dx = this.dorsalBasePos[i * 3];
      const dy = this.dorsalBasePos[i * 3 + 1];
      const dz = this.dorsalBasePos[i * 3 + 2];
      const worldZ = dz - 0.22;
      const spX = getSpineOffset(worldZ, swim, 1, ampBase, this.phase, turnBias);
      const heightLag = Math.sin(swim - 2.4 + this.phase) * (0.04 * state.waveStrength * THREE.MathUtils.clamp(dy / 0.45, 0, 1));
      dPos.setXYZ(i, dx + spX + heightLag, dy, dz);
    }
    dPos.needsUpdate = true;

    // 左右の目・口ヒゲ（背骨カーブ追従）
    for (let i = 0; i < this.eyeGroups.length; i++) {
      const eg = this.eyeGroups[i];
      const spX = getSpineOffset(eg.userData.baseZ, swim, 1, ampBase, this.phase, turnBias);
      eg.position.set(eg.userData.baseX + spX, eg.userData.baseY, eg.userData.baseZ);
    }
    for (let i = 0; i < this.barbels.length; i++) {
      const bb = this.barbels[i];
      const spX = getSpineOffset(bb.userData.baseZ, swim, 1, ampBase, this.phase, turnBias);
      bb.position.set(bb.userData.baseX + spX, bb.userData.baseY, bb.userData.baseZ);
    }

    // 胸びれ（z=0.62 に密着追従）
    const pec = state.pectoralScale;
    const pecX = getSpineOffset(0.62, swim, 1, ampBase, this.phase, turnBias);
    this.leftPectoral.position.x = 0.34 + pecX;
    this.rightPectoral.position.x = -0.34 + pecX;
    this.leftPectoral.scale.set(pec, pec, pec);
    this.rightPectoral.scale.set(-pec, pec, pec);
    const paddle = Math.sin(swim * 0.75 + this.phase) * 0.24;
    this.leftPectoral.rotation.y = -0.22 + paddle;
    this.rightPectoral.rotation.y = 0.22 - paddle;

    // 腹びれ（z=-0.15 に密着追従）
    const fGrace = state.finGrace;
    const pelX = getSpineOffset(-0.15, swim, 1, ampBase, this.phase, turnBias);
    this.leftPelvic.position.x = 0.20 + pelX;
    this.rightPelvic.position.x = -0.20 + pelX;
    this.caudalMesh.scale.set(1, fGrace, fGrace);
    this.dorsalMesh.scale.set(1, fGrace, 1);
    this.leftPelvic.scale.set(fGrace, fGrace, fGrace);
    this.rightPelvic.scale.set(-fGrace, fGrace, fGrace);
  }
}

// HEXから、紅白と同じ模様の「自由配色」品種を作る。色がキーで変わっても増えすぎないよう、近い色はまとめる
function customVariant(hex) {
  const c = new THREE.Color(hex), key = 'custom' + [c.r, c.g, c.b].map(v => Math.round(v * 51)).join('_');
  if (!KOI_VARIANTS[key]) {
    const tip = '#' + new THREE.Color(hex).lerp(new THREE.Color('#ffffff'), 0.6).getHexString();
    KOI_VARIANTS[key] = { ...KOI_VARIANTS.kohaku, name: '自由配色', swatch: hex, hiColor: hex, finTip: tip, glowColor: hex };
  }
  return key;
}
// シードの乱数列を、n個進めた所から使う
function streamAt(seed, n) {
  const rng = createSeededRandom(seed);
  for (let i = 0; i < n; i++) rng();
  return rng;
}
const variantOf = index => pickVariantKey(index, streamAt(state.seed, index));
// 模様の画像は使い回し、使っていない古いものから捨てる
const skins = new Map();
function skinOf(variantKey, seedVal) {
  const key = variantKey + '|' + seedVal;
  let tex = skins.get(key);
  if (tex) skins.delete(key);
  else tex = createKoiSkinTexture(variantKey, seedVal);
  skins.set(key, tex);
  if (skins.size > 110) for (const [k, v] of skins) {
    if (skins.size <= 90) break;
    if (!koiList.some(q => q.bodyMat.map === v)) { v.dispose(); skins.delete(k); }
  }
  return tex;
}

const koiList = [];
let alive = 0;
function sync() {
  const n = Math.round(state.koiCount);
  while (alive < n) {
    if (!koiList[alive]) koiList.push(new KoiAgent(alive));
    koiList[alive++].spawn();
  }
  alive = n;
}

// ==========================================
// 8. シミュレーション進行＆カメラ旋回制御
// ==========================================
let simTime = 0;
let cameraOrbitAngle = 0;
const cameraPos = new THREE.Vector3(), cameraGoal = new THREE.Vector3();

function moveCamera(snap) {
  const a = cameraOrbitAngle, d = { top: 0.01, angle: 27.5, orbit: 29 }[state.cameraMode];
  cameraGoal.set(Math.sin(a) * d, { top: 34, angle: 24, orbit: 23.5 }[state.cameraMode], Math.cos(a) * d);
  if (state.cameraMode === 'angle' && !snap) cameraPos.lerp(cameraGoal, 0.12);
  else cameraPos.copy(cameraGoal);
}

// 0フレーム目の状態にする
function reset() {
  simTime = cameraOrbitAngle = alive = 0;
  ripples = [];
  sync();
  moveCamera(true);
  for (const k of koiList.slice(0, alive)) k.update(0, 0, koiList.slice(0, alive));
}

function step(dt) {
  simTime += dt;
  cameraOrbitAngle += dt * 0.35 * state.cameraOrbitSpeed;
  moveCamera(false);
  ripples = ripples.map(r => ({ ...r, age: r.age + dt })).filter(r => r.age < RIPPLE_AGE);
  sync();
  const list = koiList.slice(0, alive);
  for (const k of list) k.update(dt, simTime, list);
}

function render(alpha = false) {
  clearBack = alpha;
  scene.background = alpha ? null : new THREE.Color(state.background);
  renderer.setClearColor(0, 0);
  const a = cameraOrbitAngle;
  if (state.cameraMode === 'top') camera.up.set(Math.sin(a), 0, -Math.cos(a)); else camera.up.set(0, 1, 0);
  camera.position.copy(cameraPos);
  camera.lookAt(0, 0, 0);
  camera.zoom = state.zoom;
  camera.updateProjectionMatrix();
  causticsPlaneMat.opacity = (isKeyed() ? 0.0 : 0.40) * state.causticsIntensity;
  causticsPlane.visible = !isKeyed();
  causticsPlaneMat.map.offset.set((simTime * 0.018) % 1, (simTime * 0.013) % 1);
  drawRipples();
  koiList.forEach((k, i) => { k.root.visible = i < alive; if (i < alive) k.pose(simTime); });
  renderer.render(scene, camera);
  clearBack = false;
}

// 途中の状態の保存と復元（戻るシークを速くする）
const FIELDS = ['cruiseSpeedFactor', 'turnBiasSign', 'arcTurnRate', 'wanderTimer', 'wanderSeed', 'individualScale', 'phase', 'baseFreq', 'currentRoll', 'rippleCooldown', 'heading', 'turnRate', 'swim', 'draws'];
const save = () => ({ simTime, cameraOrbitAngle, alive, camera: cameraPos.toArray(), ripples, koi: koiList.slice(0, alive).map(k => [k.pos.toArray(), k.vel.toArray(), ...FIELDS.map(f => k[f])]) });
function load(s) {
  ({ simTime, cameraOrbitAngle, alive, ripples } = s);
  cameraPos.fromArray(s.camera);
  s.koi.forEach(([p, v, ...rest], i) => { const k = koiList[i]; k.pos.fromArray(p); k.vel.fromArray(v); FIELDS.forEach((f, j) => { k[f] = rest[j]; }); });
}

return { reset, step: () => step(FIXED_DT), render, save, load };
}
