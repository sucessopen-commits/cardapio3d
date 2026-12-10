import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// ============================================================================
// GERADOR PROCEDURAL DE HAMBÚRGUER DUPLO EM 3D (ESCALA REAL ~12 CM) + GLB
// ============================================================================
// Constrói um hambúrguer duplo artesanal com materiais PBR e texturas
// procedurais (pão brioche com gergelim, duas carnes tostadas, cheddar
// derretido nas bordas, alface ondulada, tomate, picles e molho), apoiado
// com a base em y = 0, e exporta em memória como arquivo .glb via GLTFExporter.
// ============================================================================

let cachedBurgerBlobUrl: string | null = null;
let pendingExportPromise: Promise<string> | null = null;

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash2D(ix: number, iy: number, seed = 1337): number {
  let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) | 0;
  n = Math.imul(n, 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function valueNoise2D(x: number, y: number, seed = 1337): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);

  const a = hash2D(ix, iy, seed);
  const b = hash2D(ix + 1, iy, seed);
  const c = hash2D(ix, iy + 1, seed);
  const d = hash2D(ix + 1, iy + 1, seed);

  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm2D(x: number, y: number, octaves = 4, seed = 1337): number {
  let value = 0;
  let amplitude = 0.5;
  let frequency = 1;
  let norm = 0;

  for (let i = 0; i < octaves; i++) {
    value += amplitude * valueNoise2D(x * frequency, y * frequency, seed + i * 97);
    norm += amplitude;
    amplitude *= 0.5;
    frequency *= 2.02;
  }
  return value / norm;
}

function clampByte(v: number): number {
  return Math.max(0, Math.min(255, Math.round(v)));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

interface ProceduralTextureSet {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

function createNormalCanvasTexture(
  heightField: Float32Array,
  size: number,
  strength: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const data = img.data;

  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;

      const hL = heightField[y * size + xm];
      const hR = heightField[y * size + xp];
      const hD = heightField[ym * size + x];
      const hU = heightField[yp * size + x];

      const dx = (hL - hR) * strength;
      const dy = (hD - hU) * strength;
      const dz = 1.0;
      const invLen = 1 / Math.sqrt(dx * dx + dy * dy + dz * dz);

      const idx = (y * size + x) * 4;
      data[idx] = clampByte((dx * invLen * 0.5 + 0.5) * 255);
      data[idx + 1] = clampByte((dy * invLen * 0.5 + 0.5) * 255);
      data[idx + 2] = clampByte((dz * invLen * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

function createGrayscaleDataTexture(
  values: Float32Array,
  size: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const data = img.data;

  for (let i = 0; i < size * size; i++) {
    const byteVal = clampByte(values[i] * 255);
    const idx = i * 4;
    data[idx] = byteVal;
    data[idx + 1] = byteVal;
    data[idx + 2] = byteVal;
    data[idx + 3] = 255;
  }

  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

function createBriocheTextures(isTopCrown: boolean): ProceduralTextureSet {
  const size = 256;
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const ctx = albedoCanvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const data = img.data;

  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    // CanvasTexture.flipY=true mapeia y=size-1 para v=0 (início do Lathe) e y=0 para v=1 (fim do Lathe)
    const v = 1 - y / (size - 1);
    for (let x = 0; x < size; x++) {
      const u = x / (size - 1);
      const angle = u * Math.PI * 2;
      const nx = Math.cos(angle) * 2.2 + 4.0;
      const ny = Math.sin(angle) * 2.2 + 4.0;

      const macro = fbm2D(nx + v * 2.4, ny + v * 2.4, 4, 101);
      const pores = fbm2D(nx * 5.2, v * 16.0 + ny * 5.2, 3, 202);

      let r = 210;
      let g = 140;
      let b = 68;
      let roughnessVal = 0.6;
      let hVal = macro * 0.5 + pores * 0.35;

      if (isTopCrown) {
        // Arc-length do LatheGeometry: v 0..0.43 = base cortada (miolo); 0.43..0.58 = borda dourada; >0.58 = cúpula brilhante
        const crumbFactor = 1.0 - THREE.MathUtils.smoothstep(v, 0.41, 0.47);
        const glazeFactor = THREE.MathUtils.smoothstep(v, 0.48, 0.82);
        const charCrown = THREE.MathUtils.smoothstep(v, 0.78, 0.99) * (0.55 + macro * 0.45);

        // Cor base da casca brioche com egg-wash dourado-âmbar
        const crustR = lerp(224, 178, glazeFactor) - charCrown * 30 + (macro - 0.5) * 24;
        const crustG = lerp(164, 96, glazeFactor) - charCrown * 24 + (macro - 0.5) * 18;
        const crustB = lerp(92, 34, glazeFactor) - charCrown * 12 + (macro - 0.5) * 10;

        // Miolo claro poroso na face de corte
        const crumbR = 238 - pores * 26;
        const crumbG = 202 - pores * 26;
        const crumbB = 138 - pores * 22;

        r = lerp(crustR, crumbR, crumbFactor);
        g = lerp(crustG, crumbG, crumbFactor);
        b = lerp(crustB, crumbB, crumbFactor);

        roughnessVal = lerp(lerp(0.64, 0.30, glazeFactor), 0.92, crumbFactor) + (pores - 0.5) * 0.08;
        hVal = lerp(macro * 0.5 + pores * 0.2, pores * 0.95, crumbFactor);
      } else {
        // Arc-length do pão inferior: v 0..0.35 = sola dourada; 0.35..0.56 = lateral; >0.56 = miolo superior
        const crumbFactor = THREE.MathUtils.smoothstep(v, 0.55, 0.61);
        const sideToast = THREE.MathUtils.smoothstep(v, 0.32, 0.52) * (1 - crumbFactor);

        const crustR = 208 - sideToast * 16 + (macro - 0.5) * 22;
        const crustG = 146 - sideToast * 18 + (macro - 0.5) * 16;
        const crustB = 76 - sideToast * 12 + (macro - 0.5) * 10;

        const crumbR = 234 - pores * 32;
        const crumbG = 194 - pores * 32;
        const crumbB = 130 - pores * 26;

        r = lerp(crustR, crumbR, crumbFactor);
        g = lerp(crustG, crumbG, crumbFactor);
        b = lerp(crustB, crumbB, crumbFactor);

        roughnessVal = lerp(0.60, 0.90, crumbFactor) + (pores - 0.5) * 0.08;
        hVal = lerp(macro * 0.45 + pores * 0.25, pores * 0.95, crumbFactor);
      }

      const idx = (y * size + x) * 4;
      data[idx] = clampByte(r);
      data[idx + 1] = clampByte(g);
      data[idx + 2] = clampByte(b);
      data[idx + 3] = 255;

      height[y * size + x] = hVal;
      rough[y * size + x] = THREE.MathUtils.clamp(roughnessVal, 0.22, 0.96);
    }
  }

  ctx.putImageData(img, 0, 0);
  const map = new THREE.CanvasTexture(albedoCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  map.needsUpdate = true;

  const normalMap = createNormalCanvasTexture(height, size, 2.6);
  normalMap.wrapT = THREE.ClampToEdgeWrapping;

  const roughnessMap = createGrayscaleDataTexture(rough, size);
  roughnessMap.wrapT = THREE.ClampToEdgeWrapping;

  return { map, normalMap, roughnessMap };
}

function createPattyTextures(seedOffset: number): ProceduralTextureSet {
  const size = 256;
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const ctx = albedoCanvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const data = img.data;

  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      // Padrão granular de carne moída prensada na chapa (smash) + crosta Maillard
      const coarse = fbm2D(u * 9.5, v * 9.5, 4, 301 + seedOffset);
      const medium = fbm2D(u * 22.0, v * 22.0, 3, 409 + seedOffset);
      const fine = fbm2D(u * 48.0, v * 48.0, 2, 521 + seedOffset);

      // Listras sutis de grelha na diagonal
      const grillWave = Math.sin((u + v) * Math.PI * 10.0) * 0.5 + 0.5;
      const grillChar = Math.pow(grillWave, 3.0) * 0.35;

      const crustMask = THREE.MathUtils.smoothstep(coarse, 0.42, 0.72);
      const fatFlecks = THREE.MathUtils.smoothstep(medium, 0.68, 0.84) * (1 - crustMask * 0.5);

      // Base carne assada + áreas tostadas escuras + suculência
      let r = lerp(84, 42, crustMask) - grillChar * 28 + fatFlecks * 58 + (fine - 0.5) * 18;
      let g = lerp(42, 20, crustMask) - grillChar * 16 + fatFlecks * 38 + (fine - 0.5) * 12;
      let b = lerp(26, 13, crustMask) - grillChar * 10 + fatFlecks * 22 + (fine - 0.5) * 8;

      const hVal = coarse * 0.45 + medium * 0.35 + fine * 0.2 - grillChar * 0.15;
      const roughnessVal = lerp(0.76, 0.26, fatFlecks) - crustMask * 0.08 + (fine - 0.5) * 0.1;

      const idx = (y * size + x) * 4;
      data[idx] = clampByte(r);
      data[idx + 1] = clampByte(g);
      data[idx + 2] = clampByte(b);
      data[idx + 3] = 255;

      height[y * size + x] = hVal;
      rough[y * size + x] = THREE.MathUtils.clamp(roughnessVal, 0.2, 0.92);
    }
  }

  ctx.putImageData(img, 0, 0);
  const map = new THREE.CanvasTexture(albedoCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.needsUpdate = true;

  const normalMap = createNormalCanvasTexture(height, size, 4.4);
  const roughnessMap = createGrayscaleDataTexture(rough, size);

  return { map, normalMap, roughnessMap };
}

function createCheddarTextures(): ProceduralTextureSet {
  const size = 256;
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const ctx = albedoCanvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const data = img.data;

  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const distEdge = Math.max(Math.abs(u - 0.5), Math.abs(v - 0.5)) * 2.0;
      const edgeToast = THREE.MathUtils.smoothstep(distEdge, 0.72, 1.0);
      const meltSwirl = fbm2D(u * 5.0, v * 5.0, 3, 701);

      const r = lerp(248, 224, edgeToast) + (meltSwirl - 0.5) * 14;
      const g = lerp(168, 114, edgeToast) + (meltSwirl - 0.5) * 16;
      const b = lerp(24, 14, edgeToast) + (meltSwirl - 0.5) * 8;

      const idx = (y * size + x) * 4;
      data[idx] = clampByte(r);
      data[idx + 1] = clampByte(g);
      data[idx + 2] = clampByte(b);
      data[idx + 3] = 255;

      height[y * size + x] = meltSwirl * 0.4;
      rough[y * size + x] = lerp(0.21, 0.34, edgeToast) + (meltSwirl - 0.5) * 0.06;
    }
  }

  ctx.putImageData(img, 0, 0);
  const map = new THREE.CanvasTexture(albedoCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.needsUpdate = true;

  const normalMap = createNormalCanvasTexture(height, size, 1.4);
  const roughnessMap = createGrayscaleDataTexture(rough, size);

  return { map, normalMap, roughnessMap };
}

function createLettuceTextures(): ProceduralTextureSet {
  const size = 256;
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const ctx = albedoCanvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const data = img.data;

  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const cx = u - 0.5;
      const cy = v - 0.5;
      const radial = Math.min(1, Math.sqrt(cx * cx + cy * cy) * 2.0);
      const angle = Math.atan2(cy, cx);

      const vein = Math.pow(Math.abs(Math.sin(angle * 7.0 + fbm2D(u * 4, v * 4, 2, 811) * 1.4)), 6.0);
      const crinkle = fbm2D(u * 12.0, v * 12.0, 3, 823);

      // Centro nervura mais clara, bordas verde intenso crocante
      const r = lerp(155, 72, radial) + vein * 42 + (crinkle - 0.5) * 18;
      const g = lerp(212, 148, radial) + vein * 28 + (crinkle - 0.5) * 22;
      const b = lerp(108, 42, radial) + vein * 24 + (crinkle - 0.5) * 12;

      const idx = (y * size + x) * 4;
      data[idx] = clampByte(r);
      data[idx + 1] = clampByte(g);
      data[idx + 2] = clampByte(b);
      data[idx + 3] = 255;

      height[y * size + x] = vein * 0.55 + crinkle * 0.45;
      rough[y * size + x] = 0.36 + (1 - vein) * 0.14;
    }
  }

  ctx.putImageData(img, 0, 0);
  const map = new THREE.CanvasTexture(albedoCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.needsUpdate = true;

  const normalMap = createNormalCanvasTexture(height, size, 2.6);
  const roughnessMap = createGrayscaleDataTexture(rough, size);

  return { map, normalMap, roughnessMap };
}

function createTomatoTexture(): ProceduralTextureSet {
  const size = 256;
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const ctx = albedoCanvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const data = img.data;

  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size - 0.5;
      const v = y / size - 0.5;
      const dist = Math.sqrt(u * u + v * v) * 2.0;
      const angle = Math.atan2(v, u);

      const skinEdge = THREE.MathUtils.smoothstep(dist, 0.86, 1.0);
      const pocketAngle = Math.sin(angle * 3.0);
      const isPocket = dist > 0.28 && dist < 0.72 && Math.abs(pocketAngle) > 0.38;
      const pulpNoise = fbm2D(u * 10 + 5, v * 10 + 5, 3, 919);

      let r = 212;
      let g = 42;
      let b = 34;
      let h = 0.6;
      let roughVal = 0.28;

      if (skinEdge > 0.05) {
        r = lerp(r, 165, skinEdge);
        g = lerp(g, 24, skinEdge);
        b = lerp(b, 20, skinEdge);
        roughVal = lerp(roughVal, 0.36, skinEdge);
      } else if (isPocket) {
        r = 186 + pulpNoise * 25;
        g = 56 + pulpNoise * 24;
        b = 28;
        h = 0.35 + pulpNoise * 0.2;
        roughVal = 0.16; // gelatina úmida das sementes
      } else {
        r = 218 + (pulpNoise - 0.5) * 22;
        g = 58 + (pulpNoise - 0.5) * 16;
        b = 46 + (pulpNoise - 0.5) * 14;
        h = 0.65 + pulpNoise * 0.2;
      }

      const idx = (y * size + x) * 4;
      data[idx] = clampByte(r);
      data[idx + 1] = clampByte(g);
      data[idx + 2] = clampByte(b);
      data[idx + 3] = 255;
      height[y * size + x] = h;
      rough[y * size + x] = roughVal;
    }
  }

  // Sementes de tomate nos bolsos radiais
  ctx.putImageData(img, 0, 0);
  ctx.fillStyle = '#F7DF9C';
  for (let lobe = 0; lobe < 3; lobe++) {
    const baseA = (lobe * Math.PI * 2) / 3 + Math.PI / 6;
    for (let s = -2; s <= 2; s++) {
      const a = baseA + s * 0.16;
      const rad = (0.48 + (Math.abs(s) % 2) * 0.09) * (size * 0.5);
      const sx = size * 0.5 + Math.cos(a) * rad;
      const sy = size * 0.5 + Math.sin(a) * rad;
      ctx.beginPath();
      ctx.ellipse(sx, sy, 4.5, 2.6, a, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const map = new THREE.CanvasTexture(albedoCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.needsUpdate = true;

  const normalMap = createNormalCanvasTexture(height, size, 2.2);
  const roughnessMap = createGrayscaleDataTexture(rough, size);

  return { map, normalMap, roughnessMap };
}

function createSauceTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#DE6B35';
  ctx.fillRect(0, 0, size, size);

  const rand = mulberry32(4242);
  for (let i = 0; i < 240; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const radius = 0.8 + rand() * 1.6;
    ctx.fillStyle = rand() > 0.35 ? '#8C2F14' : '#4E6B2A';
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

// ============================================================================
// CONSTRUTORES DE GEOMETRIA ORGÂNICA
// ============================================================================

function buildBottomBunGeometry(): THREE.BufferGeometry {
  // Raio ~5.8 cm (diâmetro ~11.6 cm), base plana em y = 0 até y = 0.017
  const points = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.044, 0.0),
    new THREE.Vector2(0.053, 0.002),
    new THREE.Vector2(0.0575, 0.0065),
    new THREE.Vector2(0.058, 0.0115),
    new THREE.Vector2(0.0565, 0.0165),
    new THREE.Vector2(0.054, 0.0172),
    new THREE.Vector2(0.0, 0.0172),
  ];

  const geo = new THREE.LatheGeometry(points, 56);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.sqrt(x * x + z * z);

    if (r > 0.002 && y > 0.001) {
      const ang = Math.atan2(z, x);
      const organic =
        1.0 +
        0.016 * Math.sin(ang * 3 + 0.4) +
        0.009 * Math.cos(ang * 5 - 1.1);
      pos.setX(i, x * organic);
      pos.setZ(i, z * organic);
    }
    if (y < 0.0005) {
      pos.setY(i, 0.0); // garante base apoiada no chão y = 0
    }
  }

  geo.computeVertexNormals();
  return geo;
}

function buildTopBunGeometry(): THREE.BufferGeometry {
  // Coroa brioche de y = 0 até y = 0.033 (depois posicionada em y = 0.061)
  const points = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.0545, 0.0),
    new THREE.Vector2(0.057, 0.0022),
    new THREE.Vector2(0.0585, 0.0075),
    new THREE.Vector2(0.0565, 0.0145),
    new THREE.Vector2(0.0505, 0.022),
    new THREE.Vector2(0.0395, 0.0282),
    new THREE.Vector2(0.024, 0.0322),
    new THREE.Vector2(0.0, 0.0338),
  ];

  const geo = new THREE.LatheGeometry(points, 64);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.sqrt(x * x + z * z);

    if (r > 0.002) {
      const ang = Math.atan2(z, x);
      const organic =
        1.0 +
        0.015 * Math.sin(ang * 2 + 0.7) +
        0.011 * Math.cos(ang * 5 + 0.2);
      pos.setX(i, x * organic);
      pos.setZ(i, z * organic);
      if (y > 0.015) {
        pos.setY(i, y + 0.0009 * Math.sin(ang * 3) * (r / 0.058));
      }
    }
  }

  geo.computeVertexNormals();
  return geo;
}

function buildSesameSeedsGeometry(topBunGeo: THREE.BufferGeometry, bunOffsetY: number): THREE.BufferGeometry {
  // Coleta as normais/posições da coroa para assentar o gergelim rente ao pão
  const seedBase = new THREE.SphereGeometry(0.00145, 8, 6);
  seedBase.scale(1.55, 0.65, 0.95);

  const rand = mulberry32(8888);
  const geometries: THREE.BufferGeometry[] = [];
  const up = new THREE.Vector3(0, 1, 0);
  const normal = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const mat = new THREE.Matrix4();
  const scaleVec = new THREE.Vector3();
  const posVec = new THREE.Vector3();

  // Amostragem em anéis de Fibonacci na parte superior da cúpula
  const totalSeeds = 96;
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));

  // Usamos raycaster simples ou função paramétrica alinhada com buildTopBunGeometry
  for (let i = 0; i < totalSeeds; i++) {
    const t = (i + 0.6) / totalSeeds;
    const polar = Math.acos(1 - t * 0.44); // ângulo entre ~5° e ~56° do topo
    const azimuth = i * goldenAngle + (rand() - 0.5) * 0.22;

    // Aproximação suave do perfil elipsoidal da coroa brioche
    const sinP = Math.sin(polar);
    const cosP = Math.cos(polar);
    const baseR = 0.0582 * sinP;
    const ang = azimuth;
    const organic =
      1.0 +
      0.015 * Math.sin(ang * 2 + 0.7) +
      0.011 * Math.cos(ang * 5 + 0.2);

    const x = Math.cos(azimuth) * baseR * organic;
    const z = Math.sin(azimuth) * baseR * organic;
    const localY = 0.006 + 0.0278 * Math.pow(cosP, 0.88);
    const y = bunOffsetY + localY - 0.0003;

    // Encontra o vértice mais próximo em topBunGeo para encaixe preciso na superfície
    const bunPos = topBunGeo.attributes.position;
    let bestIdx = 0;
    let bestDistSq = Infinity;
    for (let v = 0; v < bunPos.count; v++) {
      const bx = bunPos.getX(v);
      const by = bunPos.getY(v) + bunOffsetY;
      const bz = bunPos.getZ(v);
      const dSq = (bx - x) * (bx - x) + (by - y) * (by - y) + (bz - z) * (bz - z);
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestIdx = v;
      }
    }

    const bunNorm = topBunGeo.attributes.normal;
    normal.set(bunNorm.getX(bestIdx), bunNorm.getY(bestIdx), bunNorm.getZ(bestIdx)).normalize();
    posVec.set(
      bunPos.getX(bestIdx) + normal.x * 0.00015,
      bunPos.getY(bestIdx) + bunOffsetY + normal.y * 0.00015,
      bunPos.getZ(bestIdx) + normal.z * 0.00015
    );

    quat.setFromUnitVectors(up, normal);
    const yawQuat = new THREE.Quaternion().setFromEuler(
      euler.set(0, rand() * Math.PI * 2, 0)
    );
    quat.multiply(yawQuat);

    const s = 0.85 + rand() * 0.35;
    scaleVec.set(s, s, s);
    mat.compose(posVec, quat, scaleVec);

    const clone = seedBase.clone();
    clone.applyMatrix4(mat);
    geometries.push(clone);
  }

  seedBase.dispose();
  const merged = mergeGeometries(geometries, false);
  geometries.forEach((g) => g.dispose());
  return merged;
}

function buildPattyGeometry(radius: number, thickness: number, seed: number): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(radius, radius * 0.99, thickness, 64, 5, false);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.sqrt(x * x + z * z);
    const u = x / radius;
    const v = z / radius;
    const angle = Math.atan2(z, x);

    // Bordas irregulares de smash burger
    const rimNoise =
      0.04 * Math.sin(angle * 7 + seed) +
      0.025 * Math.cos(angle * 13 - seed * 0.5) +
      0.035 * (fbm2D(u * 2.5 + 3, v * 2.5 + 3, 3, seed) - 0.5);

    const radialFactor = r / radius;
    const scaleR = 1.0 + rimNoise * Math.pow(radialFactor, 1.5);
    const bumpY = (fbm2D(u * 4.5 + 8, v * 4.5 + 8, 3, seed + 50) - 0.5) * 0.0018;

    // Arredondamento suave da borda superior/inferior da carne
    const edgeRound =
      radialFactor > 0.86
        ? Math.sign(y) * -0.0014 * Math.pow((radialFactor - 0.86) / 0.14, 2)
        : 0;

    pos.setXYZ(i, x * scaleR, y + bumpY + edgeRound, z * scaleR);
  }

  geo.computeVertexNormals();
  return geo;
}

function buildMeltedCheeseGeometry(
  size: number,
  pattyRadius: number,
  seed: number
): THREE.BufferGeometry {
  // Fatia sólida (BoxGeometry subdividida) com cantos arredondados derretendo pela borda da carne
  const segs = 32;
  const half = size * 0.5;
  const thickness = 0.0024;
  const geo = new THREE.BoxGeometry(size, thickness, size, segs, 1, segs);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    const yOrig = pos.getY(i);
    let z = pos.getZ(i);

    // Suave arredondamento dos cantos da fatia
    const nx = x / half;
    const nz = z / half;
    const cornerDist = Math.max(Math.abs(nx), Math.abs(nz));
    if (cornerDist > 0.8) {
      const pull = (cornerDist - 0.8) * 0.16;
      x *= 1 - pull * 0.36;
      z *= 1 - pull * 0.36;
    }

    const r = Math.sqrt(x * x + z * z);
    const overEdge = Math.max(0, r - (pattyRadius - 0.004));
    const droop = Math.min(0.0155, Math.pow(overEdge / 0.025, 1.45) * 0.0115);
    const meltWave =
      (fbm2D(x * 35 + seed, z * 35 + seed, 2, seed) - 0.5) * 0.0014;

    pos.setXYZ(i, x, yOrig - droop + meltWave, z);
  }

  geo.computeVertexNormals();
  return geo;
}

function buildRuffledLettuceGeometry(innerR: number, outerR: number, seed: number): THREE.BufferGeometry {
  const geo = new THREE.RingGeometry(innerR, outerR, 96, 8);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const r = Math.sqrt(x * x + z * z);
    const t = THREE.MathUtils.clamp((r - innerR) / (outerR - innerR), 0, 1);
    const angle = Math.atan2(z, x);

    // Franja ondulada e pregueada nas bordas
    const edgeRuffle =
      Math.sin(angle * 11 + seed) * 0.0026 +
      Math.cos(angle * 19 - seed * 1.3) * 0.0016 +
      Math.sin(angle * 5 + 0.5) * 0.0014;

    const radialSquiggle = 1.0 + Math.sin(angle * 9 + seed) * 0.055 * t;
    const y = edgeRuffle * Math.pow(t, 1.3);

    pos.setXYZ(i, x * radialSquiggle, y, z * radialSquiggle);
    uv.setXY(i, 0.5 + (x / (outerR * 2)), 0.5 + (z / (outerR * 2)));
  }

  geo.computeVertexNormals();
  return geo;
}

function buildSauceLayerGeometry(radius: number, seed: number): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(radius, radius * 0.98, 0.0024, 56, 1, false);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.sqrt(x * x + z * z);
    if (r > 0.01) {
      const ang = Math.atan2(z, x);
      const drip =
        1.0 +
        0.045 * Math.sin(ang * 6 + seed) +
        0.025 * Math.cos(ang * 11 - seed);
      const waveY = Math.sin(ang * 6 + seed) * 0.0005 * (r / radius);
      pos.setXYZ(i, x * drip, y + waveY, z * drip);
    }
  }

  geo.computeVertexNormals();
  return geo;
}

function buildPickleChipGeometry(radius: number): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(radius, radius, 0.0028, 36, 1, false);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.sqrt(x * x + z * z);
    const ang = Math.atan2(z, x);
    // Corte ondulado característico de picles
    const crinkleY = Math.sin(x * 520) * 0.00045;
    const scallop = r > radius * 0.8 ? 1 + Math.sin(ang * 16) * 0.025 : 1;
    pos.setXYZ(i, x * scallop, y + crinkleY, z * scallop);
  }
  geo.computeVertexNormals();
  return geo;
}

// ============================================================================
// MONTAGEM COMPLETA E EXPORTAÇÃO GLB VIA GLTFExporter
// ============================================================================

function assembleDoubleBurgerGroup(): {
  group: THREE.Group;
  dispose: () => void;
} {
  const group = new THREE.Group();
  group.name = 'BrasaSmashDuplo';

  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };
  const trackSet = (set: ProceduralTextureSet) => {
    track(set.map);
    track(set.normalMap);
    track(set.roughnessMap);
    return set;
  };

  // Texturas e materiais PBR distintos por ingrediente
  const bottomBunTex = trackSet(createBriocheTextures(false));
  const bottomBunMat = track(
    new THREE.MeshStandardMaterial({
      map: bottomBunTex.map,
      normalMap: bottomBunTex.normalMap,
      normalScale: new THREE.Vector2(0.8, 0.8),
      roughnessMap: bottomBunTex.roughnessMap,
      roughness: 1.0,
      metalness: 0.0,
    })
  );

  const topBunTex = trackSet(createBriocheTextures(true));
  const topBunMat = track(
    new THREE.MeshStandardMaterial({
      map: topBunTex.map,
      normalMap: topBunTex.normalMap,
      normalScale: new THREE.Vector2(0.7, 0.7),
      roughnessMap: topBunTex.roughnessMap,
      roughness: 1.0,
      metalness: 0.0,
    })
  );

  const sesameMat = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#F2E0B6'),
      roughness: 0.65,
      metalness: 0.0,
    })
  );

  const pattyTex1 = trackSet(createPattyTextures(11));
  const pattyMat1 = track(
    new THREE.MeshStandardMaterial({
      map: pattyTex1.map,
      normalMap: pattyTex1.normalMap,
      normalScale: new THREE.Vector2(1.35, 1.35),
      roughnessMap: pattyTex1.roughnessMap,
      roughness: 1.0,
      metalness: 0.02,
    })
  );

  const pattyTex2 = trackSet(createPattyTextures(77));
  const pattyMat2 = track(
    new THREE.MeshStandardMaterial({
      map: pattyTex2.map,
      normalMap: pattyTex2.normalMap,
      normalScale: new THREE.Vector2(1.35, 1.35),
      roughnessMap: pattyTex2.roughnessMap,
      roughness: 1.0,
      metalness: 0.02,
    })
  );

  const cheeseTex = trackSet(createCheddarTextures());
  const cheeseMat = track(
    new THREE.MeshStandardMaterial({
      map: cheeseTex.map,
      normalMap: cheeseTex.normalMap,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughnessMap: cheeseTex.roughnessMap,
      roughness: 1.0,
      metalness: 0.0,
    })
  );

  const lettuceTex = trackSet(createLettuceTextures());
  const lettuceMat = track(
    new THREE.MeshStandardMaterial({
      map: lettuceTex.map,
      normalMap: lettuceTex.normalMap,
      normalScale: new THREE.Vector2(0.9, 0.9),
      roughnessMap: lettuceTex.roughnessMap,
      roughness: 1.0,
      metalness: 0.0,
      side: THREE.DoubleSide,
    })
  );

  const tomatoTex = trackSet(createTomatoTexture());
  const tomatoMat = track(
    new THREE.MeshStandardMaterial({
      map: tomatoTex.map,
      normalMap: tomatoTex.normalMap,
      normalScale: new THREE.Vector2(0.75, 0.75),
      roughnessMap: tomatoTex.roughnessMap,
      roughness: 1.0,
      metalness: 0.0,
    })
  );

  const pickleMat = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#5F8A24'),
      roughness: 0.32,
      metalness: 0.0,
    })
  );

  const sauceTex = track(createSauceTexture());
  const sauceMat = track(
    new THREE.MeshStandardMaterial({
      map: sauceTex,
      roughness: 0.22,
      metalness: 0.0,
    })
  );

  // 1. Pão inferior apoiado no chão (y = 0)
  const bottomBunGeo = track(buildBottomBunGeometry());
  const bottomBun = new THREE.Mesh(bottomBunGeo, bottomBunMat);
  bottomBun.name = 'PaoInferior';
  group.add(bottomBun);

  // 2. Molho inferior
  const bottomSauceGeo = track(buildSauceLayerGeometry(0.0565, 1.2));
  const bottomSauce = new THREE.Mesh(bottomSauceGeo, sauceMat);
  bottomSauce.position.y = 0.0178;
  group.add(bottomSauce);

  // 3. Alface ondulada (2 camadas para volume orgânico)
  const lettuceGeo1 = track(buildRuffledLettuceGeometry(0.018, 0.0635, 2.1));
  const lettuce1 = new THREE.Mesh(lettuceGeo1, lettuceMat);
  lettuce1.position.y = 0.0205;
  group.add(lettuce1);

  const lettuceGeo2 = track(buildRuffledLettuceGeometry(0.02, 0.0615, 5.4));
  const lettuce2 = new THREE.Mesh(lettuceGeo2, lettuceMat);
  lettuce2.position.y = 0.0225;
  lettuce2.rotation.y = 1.1;
  group.add(lettuce2);

  // 4. Duas rodelas de tomate fresco
  const tomatoGeo = track(new THREE.CylinderGeometry(0.028, 0.028, 0.005, 36));
  const tomato1 = new THREE.Mesh(tomatoGeo, tomatoMat);
  tomato1.position.set(-0.022, 0.0255, 0.017);
  tomato1.rotation.set(0.04, 0.4, -0.05);
  group.add(tomato1);

  const tomato2 = new THREE.Mesh(tomatoGeo, tomatoMat);
  tomato2.position.set(0.021, 0.026, -0.016);
  tomato2.rotation.set(-0.04, 1.9, 0.04);
  group.add(tomato2);

  // 5. Primeira carne smash (y = 0.028 .. 0.041)
  const pattyGeo1 = track(buildPattyGeometry(0.0605, 0.0135, 101));
  const patty1 = new THREE.Mesh(pattyGeo1, pattyMat1);
  patty1.position.y = 0.0345;
  group.add(patty1);

  // 6. Primeira fatia de cheddar derretendo pelas bordas
  const cheeseGeo1 = track(buildMeltedCheeseGeometry(0.112, 0.058, 17));
  const cheese1 = new THREE.Mesh(cheeseGeo1, cheeseMat);
  cheese1.position.y = 0.0422;
  cheese1.rotation.y = 0.32;
  group.add(cheese1);

  // 7. Segunda carne smash (y = 0.043 .. 0.056)
  const pattyGeo2 = track(buildPattyGeometry(0.059, 0.013, 307));
  const patty2 = new THREE.Mesh(pattyGeo2, pattyMat2);
  patty2.position.y = 0.0495;
  patty2.rotation.y = 1.85;
  group.add(patty2);

  // 8. Segunda fatia de cheddar (girada ~45° da primeira para 8 pontas derretidas)
  const cheeseGeo2 = track(buildMeltedCheeseGeometry(0.11, 0.057, 43));
  const cheese2 = new THREE.Mesh(cheeseGeo2, cheeseMat);
  cheese2.position.y = 0.057;
  cheese2.rotation.y = 1.1;
  group.add(cheese2);

  // 9. Picles ondulados
  const pickleGeo = track(buildPickleChipGeometry(0.017));
  const pickleAngles = [0.4, 2.5, 4.6];
  pickleAngles.forEach((ang, idx) => {
    const pickle = new THREE.Mesh(pickleGeo, pickleMat);
    pickle.position.set(
      Math.cos(ang) * 0.03,
      0.0592 + idx * 0.0004,
      Math.sin(ang) * 0.03
    );
    pickle.rotation.set(0.03 * Math.sin(ang), ang, -0.03 * Math.cos(ang));
    group.add(pickle);
  });

  // 10. Molho superior sob a coroa
  const topSauceGeo = track(buildSauceLayerGeometry(0.0525, 3.8));
  const topSauce = new THREE.Mesh(topSauceGeo, sauceMat);
  topSauce.position.y = 0.061;
  group.add(topSauce);

  // 11. Coroa do pão brioche
  const topBunOffsetY = 0.0615;
  const topBunGeo = track(buildTopBunGeometry());
  const topBun = new THREE.Mesh(topBunGeo, topBunMat);
  topBun.position.y = topBunOffsetY;
  group.add(topBun);

  // 12. Sementes de gergelim assentadas na coroa
  const sesameGeo = track(buildSesameSeedsGeometry(topBunGeo, topBunOffsetY));
  const sesame = new THREE.Mesh(sesameGeo, sesameMat);
  sesame.name = 'Gergelim';
  group.add(sesame);

  // Garante rigorosamente que o ponto mais baixo do grupo esteja em y = 0
  const box = new THREE.Box3().setFromObject(group);
  if (Math.abs(box.min.y) > 1e-5) {
    group.position.y -= box.min.y;
  }

  return {
    group,
    dispose: () => {
      disposables.forEach((item) => item.dispose());
    },
  };
}

/**
 * Gera e exporta o hambúrguer duplo como GLB binário (Blob URL).
 * O resultado é armazenado em cache na sessão para abertura instantânea.
 */
export async function getDoubleBurgerGlbUrl(): Promise<string> {
  if (cachedBurgerBlobUrl) {
    return cachedBurgerBlobUrl;
  }
  if (pendingExportPromise) {
    return pendingExportPromise;
  }

  pendingExportPromise = new Promise<string>((resolve, reject) => {
    // Executa em próximo frame para não travar a abertura imediata do modal
    requestAnimationFrame(() => {
      const { group, dispose } = assembleDoubleBurgerGroup();
      const exporter = new GLTFExporter();

      exporter.parse(
        group,
        (result) => {
          dispose();
          if (result instanceof ArrayBuffer) {
            const blob = new Blob([result], { type: 'model/gltf-binary' });
            cachedBurgerBlobUrl = URL.createObjectURL(blob);
            resolve(cachedBurgerBlobUrl);
          } else {
            const json = JSON.stringify(result);
            const blob = new Blob([json], { type: 'model/gltf+json' });
            cachedBurgerBlobUrl = URL.createObjectURL(blob);
            resolve(cachedBurgerBlobUrl);
          }
        },
        (error) => {
          dispose();
          pendingExportPromise = null;
          reject(error);
        },
        { binary: true }
      );
    });
  });

  return pendingExportPromise;
}
