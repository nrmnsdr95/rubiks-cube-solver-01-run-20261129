import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const FACES = 'URFDLB';
const moveName = (m: number): string => FACES[(m / 3) | 0]! + ['', '2', "'"][m % 3]!;
const [URF, UFL, ULB, UBR, DFR, DLF, DBL, DRB] = [0, 1, 2, 3, 4, 5, 6, 7];
const [UR, UF, UL, UB, DR, DF, DL, DB, FR, FL, BL, BR] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const ff = (face: string, n: number): number => 9 * FACES.indexOf(face) + n - 1;

const CORNER_FACELET = [
  [ff('U', 9), ff('R', 1), ff('F', 3)], [ff('U', 7), ff('F', 1), ff('L', 3)],
  [ff('U', 1), ff('L', 1), ff('B', 3)], [ff('U', 3), ff('B', 1), ff('R', 3)],
  [ff('D', 3), ff('F', 9), ff('R', 7)], [ff('D', 1), ff('L', 9), ff('F', 7)],
  [ff('D', 7), ff('B', 9), ff('L', 7)], [ff('D', 9), ff('R', 9), ff('B', 7)],
];
const EDGE_FACELET = [
  [ff('U', 6), ff('R', 2)], [ff('U', 8), ff('F', 2)], [ff('U', 4), ff('L', 2)], [ff('U', 2), ff('B', 2)],
  [ff('D', 6), ff('R', 8)], [ff('D', 2), ff('F', 8)], [ff('D', 4), ff('L', 8)], [ff('D', 8), ff('B', 8)],
  [ff('F', 6), ff('R', 4)], [ff('F', 4), ff('L', 6)], [ff('B', 6), ff('L', 4)], [ff('B', 4), ff('R', 6)],
];
const CORNER_COLOR = ['URF', 'UFL', 'ULB', 'UBR', 'DFR', 'DLF', 'DBL', 'DRB'];
const EDGE_COLOR = ['UR', 'UF', 'UL', 'UB', 'DR', 'DF', 'DL', 'DB', 'FR', 'FL', 'BL', 'BR'];

interface Cubie { cp: Int8Array; co: Int8Array; ep: Int8Array; eo: Int8Array; }

const BASIC: Cubie[] = [
  { cp: Int8Array.from([UBR, URF, UFL, ULB, DFR, DLF, DBL, DRB]), co: Int8Array.from([0, 0, 0, 0, 0, 0, 0, 0]), ep: Int8Array.from([UB, UR, UF, UL, DR, DF, DL, DB, FR, FL, BL, BR]), eo: Int8Array.from([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]) },
  { cp: Int8Array.from([DFR, UFL, ULB, URF, DRB, DLF, DBL, UBR]), co: Int8Array.from([2, 0, 0, 1, 1, 0, 0, 2]), ep: Int8Array.from([FR, UF, UL, UB, BR, DF, DL, DB, DR, FL, BL, UR]), eo: Int8Array.from([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]) },
  { cp: Int8Array.from([UFL, DLF, ULB, UBR, URF, DFR, DBL, DRB]), co: Int8Array.from([1, 2, 0, 0, 2, 1, 0, 0]), ep: Int8Array.from([UR, FL, UL, UB, DR, FR, DL, DB, UF, DF, BL, BR]), eo: Int8Array.from([0, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0]) },
  { cp: Int8Array.from([URF, UFL, ULB, UBR, DLF, DBL, DRB, DFR]), co: Int8Array.from([0, 0, 0, 0, 0, 0, 0, 0]), ep: Int8Array.from([UR, UF, UL, UB, DF, DL, DB, DR, FR, FL, BL, BR]), eo: Int8Array.from([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]) },
  { cp: Int8Array.from([URF, ULB, DBL, UBR, DFR, UFL, DLF, DRB]), co: Int8Array.from([0, 1, 2, 0, 0, 2, 1, 0]), ep: Int8Array.from([UR, UF, BL, UB, DR, DF, FL, DB, FR, UL, DL, BR]), eo: Int8Array.from([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]) },
  { cp: Int8Array.from([URF, UFL, UBR, DRB, DFR, DLF, ULB, DBL]), co: Int8Array.from([0, 0, 1, 2, 0, 0, 2, 1]), ep: Int8Array.from([UR, UF, UL, BR, DR, DF, DL, BL, FR, FL, UB, DB]), eo: Int8Array.from([0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 1]) },
];
const URF3: Cubie = {
  cp: Int8Array.from([URF, DFR, DLF, UFL, UBR, DRB, DBL, ULB]),
  co: Int8Array.from([1, 2, 1, 2, 2, 1, 2, 1]),
  ep: Int8Array.from([UF, FR, DF, FL, UB, BR, DB, BL, UR, DR, DL, UL]),
  eo: Int8Array.from([1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 1, 1]),
};

const makeCubie = (): Cubie => ({
  cp: Int8Array.from([0, 1, 2, 3, 4, 5, 6, 7]), co: new Int8Array(8),
  ep: Int8Array.from([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]), eo: new Int8Array(12),
});
const cloneCubie = (c: Cubie): Cubie => ({ cp: c.cp.slice(), co: c.co.slice(), ep: c.ep.slice(), eo: c.eo.slice() });

function cornerMult(a: Cubie, b: Cubie, out: Cubie): void {
  const cp = new Int8Array(8), co = new Int8Array(8);
  for (let i = 0; i < 8; i++) { const f = b.cp[i]!; cp[i] = a.cp[f]!; co[i] = (a.co[f]! + b.co[i]!) % 3; }
  out.cp = cp; out.co = co;
}
function edgeMult(a: Cubie, b: Cubie, out: Cubie): void {
  const ep = new Int8Array(12), eo = new Int8Array(12);
  for (let i = 0; i < 12; i++) { const f = b.ep[i]!; ep[i] = a.ep[f]!; eo[i] = (a.eo[f]! + b.eo[i]!) % 2; }
  out.ep = ep; out.eo = eo;
}
function multCubie(a: Cubie, b: Cubie): Cubie { const o = makeCubie(); cornerMult(a, b, o); edgeMult(a, b, o); return o; }

function invertCubie(c: Cubie): Cubie {
  const o = makeCubie();
  for (let i = 0; i < 8; i++) o.cp[c.cp[i]!] = i;
  for (let i = 0; i < 8; i++) { const v = c.co[o.cp[i]!]!; o.co[i] = v === 0 ? 0 : 3 - v; }
  for (let i = 0; i < 12; i++) o.ep[c.ep[i]!] = i;
  for (let i = 0; i < 12; i++) o.eo[i] = c.eo[o.ep[i]!]!;
  return o;
}
function cubieEquals(a: Cubie, b: Cubie): boolean {
  for (let i = 0; i < 8; i++) if (a.cp[i] !== b.cp[i] || a.co[i] !== b.co[i]) return false;
  for (let i = 0; i < 12; i++) if (a.ep[i] !== b.ep[i] || a.eo[i] !== b.eo[i]) return false;
  return true;
}

function fromFacelets(s: string): Cubie {
  const c = makeCubie();
  for (let i = 0; i < 8; i++) {
    let ori = 0;
    while (ori < 3 && s[CORNER_FACELET[i]![ori]!] !== 'U' && s[CORNER_FACELET[i]![ori]!] !== 'D') ori++;
    const c1 = s[CORNER_FACELET[i]![(ori + 1) % 3]!]!, c2 = s[CORNER_FACELET[i]![(ori + 2) % 3]!]!;
    c.cp[i] = CORNER_COLOR.findIndex((cc) => cc[0] === s[CORNER_FACELET[i]![ori]!] && cc[1] === c1 && cc[2] === c2);
    c.co[i] = ori;
  }
  for (let i = 0; i < 12; i++) {
    const a = s[EDGE_FACELET[i]![0]!]!, b = s[EDGE_FACELET[i]![1]!]!;
    let j = EDGE_COLOR.findIndex((ec) => ec[0] === a && ec[1] === b), o = 0;
    if (j < 0) { j = EDGE_COLOR.findIndex((ec) => ec[0] === b && ec[1] === a); o = 1; }
    c.ep[i] = j; c.eo[i] = o;
  }
  return c;
}

const Cnk = (n: number, k: number): number => {
  if (n < k) return 0;
  if (k > n / 2) k = n - k;
  let s = 1;
  for (let i = n, j = 1; i !== n - k; i--, j++) { s *= i; s /= j; }
  return s;
};
const fact = (n: number): number => { let r = 1; for (let i = 2; i <= n; i++) r *= i; return r; };
const rotL = (a: Int32Array, l: number, r: number): void => { const t = a[l]!; for (let i = l; i < r; i++) a[i] = a[i + 1]!; a[r] = t; };
const rotR = (a: Int32Array, l: number, r: number): void => { const t = a[r]!; for (let i = r; i > l; i--) a[i] = a[i - 1]!; a[l] = t; };

function permCoord(corners: boolean, start: number, end: number, fromEnd = false) {
  const maxOur = end - start, maxB = fact(maxOur + 1), maxAll = corners ? 7 : 11, our = new Int32Array(maxOur + 1);
  return {
    set(c: Cubie, idx: number): Cubie {
      for (let i = 0; i <= maxOur; i++) our[i] = i + start;
      let b = idx % maxB, a = (idx / maxB) | 0;
      const perm = corners ? c.cp : c.ep;
      for (let i = 0; i <= maxAll; i++) perm[i] = -1;
      for (let j = 1; j <= maxOur; j++) { let k = b % (j + 1); b = (b / (j + 1)) | 0; while (k-- > 0) rotR(our, 0, j); }
      let x = maxOur;
      if (fromEnd) {
        for (let j = 0; j <= maxAll; j++) { const v = Cnk(maxAll - j, x + 1); if (a - v >= 0) { perm[j] = our[maxOur - x]!; a -= v; x--; } }
      } else {
        for (let j = maxAll; j >= 0; j--) { const v = Cnk(j, x + 1); if (a - v >= 0) { perm[j] = our[x]!; a -= v; x--; } }
      }
      return c;
    },
    get(c: Cubie): number {
      const perm = corners ? c.cp : c.ep;
      let a = 0, b = 0, x = 0;
      if (fromEnd) {
        for (let j = maxAll; j >= 0; j--) if (start <= perm[j]! && perm[j]! <= end) { a += Cnk(maxAll - j, x + 1); our[maxOur - x] = perm[j]!; x++; }
      } else {
        for (let j = 0; j <= maxAll; j++) if (start <= perm[j]! && perm[j]! <= end) { a += Cnk(j, x + 1); our[x] = perm[j]!; x++; }
      }
      for (let j = maxOur; j >= 0; j--) { let k = 0; while (our[j] !== start + j) { rotL(our, 0, j); k++; } b = (j + 1) * b + k; }
      return a * maxB + b;
    },
  };
}

const twistCoord = {
  set(c: Cubie, v: number): Cubie { let p = 0; for (let i = 6; i >= 0; i--) { const o = v % 3; v = (v / 3) | 0; c.co[i] = o; p += o; } c.co[7] = (3 - (p % 3)) % 3; return c; },
  get(c: Cubie): number { let v = 0; for (let i = 0; i <= 6; i++) v = 3 * v + c.co[i]!; return v; },
};
const flipCoord = {
  set(c: Cubie, v: number): Cubie { let p = 0; for (let i = 10; i >= 0; i--) { const o = v % 2; v = (v / 2) | 0; c.eo[i] = o; p += o; } c.eo[11] = (2 - (p % 2)) % 2; return c; },
  get(c: Cubie): number { let v = 0; for (let i = 0; i <= 10; i++) v = 2 * v + c.eo[i]!; return v; },
};

const URFtoDLF = permCoord(true, 0, 5);
const URtoUL = permCoord(false, 0, 2);
const UBtoDF = permCoord(false, 3, 5);
const URtoDF = permCoord(false, 0, 5);
const FRtoBR = permCoord(false, 8, 11, true);

function cornerParity(c: Cubie): number {
  let s = 0;
  for (let i = 7; i >= 1; i--) for (let j = i - 1; j >= 0; j--) if (c.cp[j]! > c.cp[i]!) s++;
  return s & 1;
}

const N_TWIST = 2187, N_FLIP = 2048, N_SLICE1 = 495, N_SLICE2 = 24, N_URFtoDLF = 20160, N_URtoDF = 20160;
const MOVES2 = [0, 1, 2, 4, 7, 9, 10, 11, 13, 16];
const IN_MOVES2 = new Uint8Array(18);
for (const m of MOVES2) IN_MOVES2[m] = 1;
const PARITY_MOVE = [
  Int8Array.from([1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1]),
  Int8Array.from([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]),
];
const NEXT1 = Array.from({ length: 7 }, (_, last) => {
  const out: number[] = [];
  for (let f = 0; f < 6; f++) if (last === 6 || (f !== last && f !== last - 3)) for (let p = 0; p < 3; p++) out.push(f * 3 + p);
  return Int8Array.from(out);
});
const NEXT2 = Array.from({ length: 7 }, (_, last) =>
  Int8Array.from(MOVES2.filter((m) => last === 6 || (((m / 3) | 0) !== last && ((m / 3) | 0) !== last - 3))),
);

const ALL_MOVES: Cubie[] = [];
for (let f = 0; f < 6; f++) { let c = makeCubie(); for (let p = 0; p < 3; p++) { c = multCubie(c, BASIC[f]!); ALL_MOVES.push(c); } }
const ROTS: Cubie[] = [makeCubie(), URF3, multCubie(URF3, URF3)];
const INV_ROTS: Cubie[] = ROTS.map(invertCubie);
const UNMAP_MOVE: Int8Array[] = [0, 1, 2].map((k) => {
  const out = new Int8Array(18);
  for (let m = 0; m < 18; m++) {
    const conj = multCubie(multCubie(ROTS[k]!, ALL_MOVES[m]!), INV_ROTS[k]!);
    const idx = ALL_MOVES.findIndex((am) => cubieEquals(am, conj));
    if (idx < 0) throw new Error(`Bad URF3 conjugation at k=${k}, m=${m}`);
    out[m] = idx;
  }
  return out;
});
const INV_MOVE = Int8Array.from({ length: 18 }, (_, m) => ((m / 3) | 0) * 3 + (2 - (m % 3)));

function buildMoveTable(corners: boolean, coord: { get(c: Cubie): number; set(c: Cubie, v: number): Cubie }, size: number): Int32Array {
  const table = new Int32Array(size * 18), c = makeCubie(), fn = corners ? cornerMult : edgeMult;
  for (let i = 0; i < size; i++) {
    coord.set(c, i);
    for (let f = 0; f < 6; f++) {
      for (let p = 0; p < 3; p++) { fn(c, BASIC[f]!, c); table[i * 18 + f * 3 + p] = coord.get(c); }
      fn(c, BASIC[f]!, c);
    }
  }
  return table;
}

function bfsPrune(size: number, moves: number[], nextFn: (i: number, m: number) => number): Uint8Array {
  const table = new Uint8Array(size).fill(255), queue = new Int32Array(size);
  table[0] = 0;
  let head = 0, tail = 1;
  while (head < tail) {
    const cur = queue[head++]!, d = table[cur]! + 1;
    for (let k = 0; k < moves.length; k++) {
      const nxt = nextFn(cur, moves[k]!);
      if (table[nxt] === 255) { table[nxt] = d; queue[tail++] = nxt; }
    }
  }
  return table;
}

let mvTwist!: Int32Array, mvFlip!: Int32Array, mvFRtoBR!: Int32Array, mvURFtoDLF!: Int32Array;
let mvURtoDF!: Int32Array, mvURtoUL!: Int32Array, mvUBtoDF!: Int32Array, mvMerge!: Int32Array, mvSlice1!: Int32Array;
let prSliceTwist!: Uint8Array, prSliceFlip!: Uint8Array, prTwistFlip!: Uint8Array, prSliceURFtoDLF!: Uint8Array, prSliceURtoDF!: Uint8Array;

function initTables(): void {
  mvTwist = buildMoveTable(true, twistCoord, N_TWIST);
  mvFlip = buildMoveTable(false, flipCoord, N_FLIP);
  mvFRtoBR = buildMoveTable(false, FRtoBR, 11880);
  mvURFtoDLF = buildMoveTable(true, URFtoDLF, N_URFtoDLF);
  mvURtoDF = buildMoveTable(false, URtoDF, N_URtoDF);
  mvURtoUL = buildMoveTable(false, URtoUL, 1320);
  mvUBtoDF = buildMoveTable(false, UBtoDF, 1320);
  mvSlice1 = new Int32Array(N_SLICE1 * 18);
  for (let s = 0; s < N_SLICE1; s++) for (let m = 0; m < 18; m++) mvSlice1[s * 18 + m] = (mvFRtoBR[s * 24 * 18 + m]! / 24) | 0;
  mvMerge = new Int32Array(336 * 336);
  const a = makeCubie(), b = makeCubie();
  for (let x = 0; x < 336; x++) {
    for (let y = 0; y < 336; y++) {
      URtoUL.set(a, x); UBtoDF.set(b, y);
      let ok = true;
      for (let i = 0; i < 8; i++) if (a.ep[i] !== -1) { if (b.ep[i] !== -1) { ok = false; break; } b.ep[i] = a.ep[i]!; }
      mvMerge[x * 336 + y] = ok ? URtoDF.get(b) : -1;
    }
  }
  const all18 = Array.from({ length: 18 }, (_, i) => i);
  prSliceTwist = bfsPrune(N_TWIST * N_SLICE1, all18, (i, m) => mvTwist[((i / N_SLICE1) | 0) * 18 + m]! * N_SLICE1 + mvSlice1[(i % N_SLICE1) * 18 + m]!);
  prSliceFlip = bfsPrune(N_FLIP * N_SLICE1, all18, (i, m) => mvFlip[((i / N_SLICE1) | 0) * 18 + m]! * N_SLICE1 + mvSlice1[(i % N_SLICE1) * 18 + m]!);
  prTwistFlip = bfsPrune(N_TWIST * N_FLIP, all18, (i, m) => (mvTwist[(i >>> 11) * 18 + m]! << 11) | mvFlip[(i & 2047) * 18 + m]!);
  prSliceURFtoDLF = bfsPrune(N_URFtoDLF * N_SLICE2 * 2, MOVES2, (i, m) =>
    ((mvURFtoDLF[(((i >>> 1) / N_SLICE2) | 0) * 18 + m]! * N_SLICE2 + mvFRtoBR[((i >>> 1) % N_SLICE2) * 18 + m]!) << 1) | PARITY_MOVE[i & 1]![m]!);
  prSliceURtoDF = bfsPrune(N_URtoDF * N_SLICE2 * 2, MOVES2, (i, m) =>
    ((mvURtoDF[(((i >>> 1) / N_SLICE2) | 0) * 18 + m]! * N_SLICE2 + mvFRtoBR[((i >>> 1) % N_SLICE2) * 18 + m]!) << 1) | PARITY_MOVE[i & 1]![m]!);
}

interface AxisInit {
  rotIdx: number; isInv: boolean; flip0: number; twist0: number; slice0: number;
  frtobr0: number; parity0: number; urftodlf0: number; urtoul0: number; ubtodf0: number; rootOrder: Int8Array;
}

function makeAxisInit(c: Cubie, rotIdx: number, isInv: boolean): AxisInit {
  const frtobr0 = FRtoBR.get(c), flip0 = flipCoord.get(c), twist0 = twistCoord.get(c), slice0 = (frtobr0 / 24) | 0;
  const hByMove = new Uint8Array(18);
  const order = Array.from({ length: 18 }, (_, m) => m);
  for (let m = 0; m < 18; m++) {
    const nf = mvFlip[flip0 * 18 + m]!, nt = mvTwist[twist0 * 18 + m]!, ns = mvSlice1[slice0 * 18 + m]!;
    hByMove[m] = Math.max(prSliceFlip[nf * N_SLICE1 + ns]!, prSliceTwist[nt * N_SLICE1 + ns]!, prTwistFlip[(nt << 11) | nf]!);
  }
  order.sort((a, b) => (hByMove[a]! - hByMove[b]!) || (a - b));
  return {
    rotIdx, isInv, flip0, twist0, slice0, frtobr0,
    parity0: cornerParity(c), urftodlf0: URFtoDLF.get(c), urtoul0: URtoUL.get(c), ubtodf0: UBtoDF.get(c),
    rootOrder: Int8Array.from(order),
  };
}

function unmapSolution(path: Int8Array, len: number, rotIdx: number, isInv: boolean): number[] {
  const unmap = UNMAP_MOVE[rotIdx]!, out = new Array<number>(len);
  if (!isInv) for (let i = 0; i < len; i++) out[i] = unmap[path[i]!]!;
  else for (let i = 0; i < len; i++) out[i] = unmap[INV_MOVE[path[len - 1 - i]!]!]!;
  return out;
}

const capFor = (len: number): number =>
  len <= 14 ? 0 : len === 15 ? 3_000_000 : len === 16 ? 9_000_000 : len === 17 ? 20_000_000 : 54_000_000;

function solveCube(baseCube: Cubie): number[] {
  const invBase = invertCubie(baseCube);
  const axes: AxisInit[] = [];
  for (let inv = 0; inv < 2; inv++) {
    const src = inv === 0 ? baseCube : invBase;
    for (let r = 0; r < 3; r++) axes.push(makeAxisInit(r === 0 ? cloneCubie(src) : multCubie(multCubie(INV_ROTS[r]!, src), ROTS[r]!), r, inv === 1));
  }

  let bestLen = 23, bestMoves: number[] = [], totalSpent = 0, axisCap = 0, axisStop = false;
  const path = new Int8Array(32);

  function phase2(depth: number, togo: number, urtodf: number, urftodlf: number, frtobr: number, parity: number, last: number): boolean {
    if (++totalSpent > axisCap) { axisStop = true; return false; }
    const h = Math.max(prSliceURtoDF[((N_SLICE2 * urtodf + frtobr) << 1) | parity]!, prSliceURFtoDLF[((N_SLICE2 * urftodlf + frtobr) << 1) | parity]!);
    if (h > togo) return false;
    if (togo === 0) return true;
    const next = NEXT2[last]!;
    for (let k = 0; k < next.length; k++) {
      const m = next[k]!;
      path[depth] = m;
      if (phase2(depth + 1, togo - 1, mvURtoDF[urtodf * 18 + m]!, mvURFtoDLF[urftodlf * 18 + m]!, mvFRtoBR[frtobr * 18 + m]!, PARITY_MOVE[parity]![m]!, (m / 3) | 0)) return true;
      if (axisStop) return false;
    }
    return false;
  }

  function startPhase2(ax: AxisInit, d1: number): void {
    let urftodlf = ax.urftodlf0, frtobr = ax.frtobr0, parity = ax.parity0, urtoul = ax.urtoul0, ubtodf = ax.ubtodf0;
    for (let i = 0; i < d1; i++) {
      const m = path[i]!;
      urftodlf = mvURFtoDLF[urftodlf * 18 + m]!; frtobr = mvFRtoBR[frtobr * 18 + m]!;
      parity = PARITY_MOVE[parity]![m]!; urtoul = mvURtoUL[urtoul * 18 + m]!; ubtodf = mvUBtoDF[ubtodf * 18 + m]!;
    }
    const urtodf = mvMerge[urtoul * 336 + ubtodf]!;
    const h2 = Math.max(prSliceURtoDF[((N_SLICE2 * urtodf + frtobr) << 1) | parity]!, prSliceURFtoDLF[((N_SLICE2 * urftodlf + frtobr) << 1) | parity]!);
    if (d1 + h2 >= bestLen) return;
    const last = d1 === 0 ? 6 : (path[d1 - 1]! / 3) | 0;
    for (let d2 = h2; d1 + d2 < bestLen; d2++) {
      if (phase2(d1, d2, urtodf, urftodlf, frtobr, parity, last)) {
        bestLen = d1 + d2;
        bestMoves = unmapSolution(path, bestLen, ax.rotIdx, ax.isInv);
        axisCap = Math.min(axisCap, capFor(bestLen));
        if (totalSpent >= axisCap) axisStop = true;
        return;
      }
      if (axisStop) return;
    }
  }

  function phase1(ax: AxisInit, depth: number, togo: number, flip: number, twist: number, slice: number, last: number): void {
    if (++totalSpent > axisCap) { axisStop = true; return; }
    const h1 = Math.max(prSliceFlip[flip * N_SLICE1 + slice]!, prSliceTwist[twist * N_SLICE1 + slice]!, prTwistFlip[(twist << 11) | flip]!);
    if (h1 > togo) return;
    if (togo === 0) {
      if (depth === 0 || !IN_MOVES2[path[depth - 1]!]) startPhase2(ax, depth);
      return;
    }
    const next = depth === 0 ? ax.rootOrder : NEXT1[last]!;
    for (let k = 0; k < next.length; k++) {
      const m = next[k]!;
      path[depth] = m;
      phase1(ax, depth + 1, togo - 1, mvFlip[flip * 18 + m]!, mvTwist[twist * 18 + m]!, mvSlice1[slice * 18 + m]!, (m / 3) | 0);
      if (axisStop) return;
    }
  }

  for (let a = 0; a < 6 && bestLen > 14; a++) {
    const ax = axes[a]!, before = bestLen;
    axisCap = Math.min(capFor(bestLen), totalSpent + 15_000);
    axisStop = false;
    for (let d1 = 0; d1 < bestLen && d1 <= 10 && !axisStop && bestLen > 14; d1++) {
      phase1(ax, 0, d1, ax.flip0, ax.twist0, ax.slice0, 6);
      if (bestLen < before && bestLen <= 19) break;
    }
  }

  for (let d1 = 0; d1 < bestLen && d1 <= 11 && totalSpent < capFor(bestLen); d1++) {
    for (let a = 0; a < 6 && d1 < bestLen; a++) {
      const cap = capFor(bestLen);
      if (totalSpent >= cap) break;
      const ax = axes[a]!;
      axisCap = Math.min(cap, totalSpent + 2_500_000);
      axisStop = false;
      phase1(ax, 0, d1, ax.flip0, ax.twist0, ax.slice0, 6);
    }
  }

  for (let d1 = 12; d1 < bestLen && d1 <= 13 && totalSpent < capFor(bestLen); d1++) {
    const slice = d1 === 12 ? 6_000_000 : 2_000_000;
    for (let a = 0; a < 6 && d1 < bestLen; a++) {
      const cap = capFor(bestLen);
      if (totalSpent >= cap) break;
      const ax = axes[a]!;
      axisCap = Math.min(cap, totalSpent + slice);
      axisStop = false;
      phase1(ax, 0, d1, ax.flip0, ax.twist0, ax.slice0, 6);
    }
  }

  return bestMoves;
}

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

initTables();
for (const id of readdirSync(I).sort()) {
  const cube = fromFacelets(readFileSync(join(I, id, 'cube.txt'), 'utf8').trim());
  const moves = solveCube(cube);
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), moves.map(moveName).join(' ') + '\n');
}
