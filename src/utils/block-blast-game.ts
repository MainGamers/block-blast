/** 9×9 拖拽方块消除（Block Blast 类）纯前端逻辑 */

export type BlockPoint = { x: number; y: number };

export const BLOCK_BLAST_GRID_SIZE = 9;
export const BLOCK_BLAST_REGION_SIZE = 3;
export const BLOCK_BLAST_HAND_SIZE = 3;

export const BLOCK_BLAST_SCORE_PER_CELL = 1;
export const BLOCK_BLAST_SCORE_PER_LINE = 10;
export const BLOCK_BLAST_SCORE_PER_REGION = 18;
/** 同时消除多项时的额外加分（按总消除项数计：行+列+3×3区） */
export const BLOCK_BLAST_COMBO_BONUS_PER_EXTRA = 5;

export type BlockShapeTier = "filler" | "standard" | "bulky" | "awkward";

export type BlockShapeDef = {
  id: string;
  cells: BlockPoint[];
  color: string;
  tier: BlockShapeTier;
};

const TIER_KEYS: BlockShapeTier[] = ["filler", "standard", "bulky", "awkward"];

/** 常见多格方块形状；tier 只影响发牌难度，不改放置规则 */
export const BLOCK_SHAPES: BlockShapeDef[] = [
  { id: "mono", cells: [{ x: 0, y: 0 }], color: "#f59e0b", tier: "filler" },
  { id: "dom-h", cells: [{ x: 0, y: 0 }, { x: 1, y: 0 }], color: "#10b981", tier: "filler" },
  { id: "dom-v", cells: [{ x: 0, y: 0 }, { x: 0, y: 1 }], color: "#14b8a6", tier: "filler" },
  { id: "tri-h", cells: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }], color: "#3b82f6", tier: "standard" },
  { id: "tri-v", cells: [{ x: 0, y: 0 }, { x: 0, y: 1 }, { x: 0, y: 2 }], color: "#6366f1", tier: "standard" },
  { id: "tri-l", cells: [{ x: 0, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }], color: "#8b5cf6", tier: "standard" },
  { id: "sq2", cells: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }], color: "#ec4899", tier: "standard" },
  { id: "tet-i-h", cells: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }, { x: 3, y: 0 }], color: "#06b6d4", tier: "bulky" },
  { id: "tet-i-v", cells: [{ x: 0, y: 0 }, { x: 0, y: 1 }, { x: 0, y: 2 }, { x: 0, y: 3 }], color: "#0ea5e9", tier: "bulky" },
  { id: "tet-l", cells: [{ x: 0, y: 0 }, { x: 0, y: 1 }, { x: 0, y: 2 }, { x: 1, y: 2 }], color: "#f97316", tier: "bulky" },
  { id: "tet-j", cells: [{ x: 1, y: 0 }, { x: 1, y: 1 }, { x: 1, y: 2 }, { x: 0, y: 2 }], color: "#eab308", tier: "bulky" },
  { id: "tet-t", cells: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }, { x: 1, y: 1 }], color: "#a855f7", tier: "bulky" },
  { id: "tet-s", cells: [{ x: 1, y: 0 }, { x: 2, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }], color: "#22c55e", tier: "bulky" },
  { id: "tet-z", cells: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 2, y: 1 }], color: "#ef4444", tier: "bulky" },
  { id: "rect-2x3", cells: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }, { x: 0, y: 2 }, { x: 1, y: 2 }], color: "#84cc16", tier: "awkward" },
  { id: "rect-3x2", cells: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }, { x: 2, y: 1 }], color: "#65a30d", tier: "awkward" },
  { id: "pent-h", cells: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }, { x: 3, y: 0 }, { x: 4, y: 0 }], color: "#64748b", tier: "awkward" },
  { id: "pent-v", cells: [{ x: 0, y: 0 }, { x: 0, y: 1 }, { x: 0, y: 2 }, { x: 0, y: 3 }, { x: 0, y: 4 }], color: "#475569", tier: "awkward" },
  { id: "pent-l", cells: [{ x: 0, y: 0 }, { x: 0, y: 1 }, { x: 0, y: 2 }, { x: 0, y: 3 }, { x: 1, y: 3 }], color: "#fb7185", tier: "awkward" },
  { id: "pent-j", cells: [{ x: 1, y: 0 }, { x: 1, y: 1 }, { x: 1, y: 2 }, { x: 1, y: 3 }, { x: 0, y: 3 }], color: "#f43f5e", tier: "awkward" },
  { id: "pent-u", cells: [{ x: 0, y: 0 }, { x: 2, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }, { x: 2, y: 1 }], color: "#c026d3", tier: "awkward" },
  { id: "plus", cells: [{ x: 1, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }, { x: 2, y: 1 }, { x: 1, y: 2 }], color: "#d946ef", tier: "awkward" },
  { id: "sq3", cells: [
    { x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 },
    { x: 0, y: 1 }, { x: 1, y: 1 }, { x: 2, y: 1 },
    { x: 0, y: 2 }, { x: 1, y: 2 }, { x: 2, y: 2 },
  ], color: "#be123c", tier: "awkward" },
];

/** 待放区按最大块（竖 I / 横 I 五格）预留，避免发牌后托盘高度跳动 */
export const BLOCK_BLAST_MAX_PIECE_SPAN = BLOCK_SHAPES.reduce((max, shape) => {
  let span = 1;
  for (const cell of shape.cells) {
    span = Math.max(span, cell.x + 1, cell.y + 1);
  }
  return Math.max(max, span);
}, 1);

export type BlockBlastRng = () => number;

export type BlockBlastPiece = {
  uid: string;
  shapeId: string;
  cells: BlockPoint[];
  color: string;
};

/** 格子上存储的颜色；null 表示空 */
export type BlockBlastBoard = Array<Array<string | null>>;

export type BlockBlastDealOptions = {
  board?: BlockBlastBoard | null;
  rng?: BlockBlastRng;
};

export type BlockBlastRegion = { rx: number; ry: number };

export type BlockBlastPersistedStats = {
  highScore: number;
};

export type BlockBlastPlacementResult = {
  board: BlockBlastBoard;
  rowsCleared: number[];
  colsCleared: number[];
  regionsCleared: BlockBlastRegion[];
  scoreGain: number;
};

export type BlockBlastSnapResult = {
  anchorX: number;
  anchorY: number;
  valid: boolean;
};

let pieceUidCounter = 0;

export function defaultBlockBlastStats(): BlockBlastPersistedStats {
  return { highScore: 0 };
}

export function createEmptyBlockBlastBoard(size = BLOCK_BLAST_GRID_SIZE): BlockBlastBoard {
  return Array.from({ length: size }, () => Array.from({ length: size }, () => null));
}

export function isCellFilled(board: BlockBlastBoard, x: number, y: number) {
  return board[y]?.[x] != null;
}

const TIER_CURVE: Array<{ occ: number; w: Record<BlockShapeTier, number> }> = [
  { occ: 0, w: { filler: 10, standard: 48, bulky: 32, awkward: 10 } },
  { occ: 0.18, w: { filler: 4, standard: 36, bulky: 38, awkward: 22 } },
  { occ: 0.32, w: { filler: 0, standard: 22, bulky: 40, awkward: 38 } },
  { occ: 0.46, w: { filler: 0, standard: 12, bulky: 34, awkward: 54 } },
  { occ: 0.62, w: { filler: 0, standard: 5, bulky: 24, awkward: 71 } },
];

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

export function boardFilledRatio(board: BlockBlastBoard, size = BLOCK_BLAST_GRID_SIZE): number {
  let filled = 0;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (board[y]![x] != null) filled += 1;
    }
  }
  return filled / (size * size);
}

export function blockBlastTierWeights(occupancy: number): Record<BlockShapeTier, number> {
  const occ = Math.min(1, Math.max(0, occupancy));
  const first = TIER_CURVE[0]!;
  const last = TIER_CURVE[TIER_CURVE.length - 1]!;
  if (occ <= first.occ) return { ...first.w };
  if (occ >= last.occ) return { ...last.w };

  let hiIndex = 1;
  while (hiIndex < TIER_CURVE.length && TIER_CURVE[hiIndex]!.occ < occ) hiIndex += 1;
  const hi = TIER_CURVE[hiIndex]!;
  const lo = TIER_CURVE[hiIndex - 1]!;
  const t = (occ - lo.occ) / (hi.occ - lo.occ);
  const weights = {} as Record<BlockShapeTier, number>;
  for (const key of TIER_KEYS) {
    weights[key] = lerp(lo.w[key], hi.w[key], t);
  }
  return weights;
}

export function shapeTierById(shapeId: string): BlockShapeTier {
  return BLOCK_SHAPES.find((shape) => shape.id === shapeId)?.tier ?? "standard";
}

function shapesOfTier(tier: BlockShapeTier): BlockShapeDef[] {
  return BLOCK_SHAPES.filter((shape) => shape.tier === tier);
}

function pickWeightedTier(weights: Record<BlockShapeTier, number>, rng: BlockBlastRng): BlockShapeTier {
  const total = TIER_KEYS.reduce((sum, key) => sum + weights[key], 0);
  let roll = rng() * total;
  for (const key of TIER_KEYS) {
    roll -= weights[key];
    if (roll <= 0) return key;
  }
  return "standard";
}

function pickShape(occupancy: number, rng: BlockBlastRng): BlockShapeDef {
  const tier = pickWeightedTier(blockBlastTierWeights(occupancy), rng);
  const pool = shapesOfTier(tier);
  if (pool.length === 0) return BLOCK_SHAPES[0]!;
  return pool[Math.floor(rng() * pool.length)]!;
}

function pieceFromShape(shape: BlockShapeDef): BlockBlastPiece {
  pieceUidCounter += 1;
  return {
    uid: `p-${pieceUidCounter}`,
    shapeId: shape.id,
    cells: shape.cells.map((cell) => ({ ...cell })),
    color: shape.color,
  };
}

function shuffled<T>(items: T[], rng: BlockBlastRng): T[] {
  const next = [...items];
  for (let i = next.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const current = next[i]!;
    next[i] = next[j]!;
    next[j] = current;
  }
  return next;
}

export function countPiecePlacements(
  board: BlockBlastBoard,
  piece: BlockBlastPiece,
  size = BLOCK_BLAST_GRID_SIZE,
): number {
  let count = 0;
  for (const anchor of listCandidateAnchors(piece, size)) {
    if (canPlacePiece(board, piece, anchor.x, anchor.y, size)) count += 1;
  }
  return count;
}

function handChallengeScore(board: BlockBlastBoard, hand: Array<BlockBlastPiece | null>): number {
  let score = 0;
  let placeable = 0;
  for (const piece of hand) {
    if (!piece) continue;
    const placements = countPiecePlacements(board, piece);
    if (placements > 0) placeable += 1;
    score += placements === 0 ? 2.4 : 1 / placements;
    const tier = shapeTierById(piece.shapeId);
    if (tier === "awkward") score += 0.4;
    else if (tier === "bulky") score += 0.2;
    else if (tier === "filler") score -= 0.9;
  }
  if (placeable === 0) score += 10;
  else score += (hand.filter(Boolean).length - placeable) * 1.5;
  return score;
}

function rescueTiers(occupancy: number): BlockShapeTier[] {
  if (occupancy >= 0.38) return ["awkward", "bulky", "standard"];
  if (occupancy >= 0.2) return ["bulky", "awkward", "standard", "filler"];
  return ["standard", "bulky", "filler", "awkward"];
}

function forcePlaceablePiece(
  board: BlockBlastBoard,
  occupancy: number,
  rng: BlockBlastRng,
): BlockBlastPiece | null {
  for (const tier of rescueTiers(occupancy)) {
    for (const shape of shuffled(shapesOfTier(tier), rng)) {
      const piece = pieceFromShape(shape);
      if (hasValidPlacementForPiece(board, piece)) return piece;
    }
  }
  return null;
}

function candidateHandCount(occupancy: number): number {
  if (occupancy < 0.14) return 1;
  if (occupancy < 0.28) return 4;
  return 8;
}

export function createRandomPiece(options?: BlockBlastDealOptions): BlockBlastPiece {
  const rng = options?.rng ?? Math.random;
  const occupancy = options?.board ? boardFilledRatio(options.board) : 0;
  return pieceFromShape(pickShape(occupancy, rng));
}

export function dealHand(size = BLOCK_BLAST_HAND_SIZE, options?: BlockBlastDealOptions): BlockBlastPiece[] {
  const rng = options?.rng ?? Math.random;
  const board = options?.board ?? null;
  const occupancy = board ? boardFilledRatio(board) : 0;
  const make = () => Array.from({ length: size }, () => createRandomPiece({ board, rng }));

  if (!board) return make();

  const candidates = Array.from({ length: candidateHandCount(occupancy) }, make);
  const placeable = candidates.filter((hand) => hasAnyValidPlacement(board, hand));
  const pool = placeable.length > 0 ? placeable : candidates;
  const chosen = pool.reduce((best, hand) => (
    handChallengeScore(board, hand) > handChallengeScore(board, best) ? hand : best
  ));

  if (hasAnyValidPlacement(board, chosen)) return chosen;

  const rescued = forcePlaceablePiece(board, occupancy, rng);
  if (!rescued) return chosen;
  const next = [...chosen];
  next[0] = rescued;
  return next;
}

export function pieceBounds(cells: BlockPoint[]) {
  let maxX = 0;
  let maxY = 0;
  for (const cell of cells) {
    maxX = Math.max(maxX, cell.x);
    maxY = Math.max(maxY, cell.y);
  }
  return { width: maxX + 1, height: maxY + 1 };
}

export function absoluteCells(piece: BlockBlastPiece, anchorX: number, anchorY: number): BlockPoint[] {
  return piece.cells.map((c) => ({ x: anchorX + c.x, y: anchorY + c.y }));
}

export function pieceCenterGrid(piece: BlockBlastPiece, anchorX: number, anchorY: number) {
  const cells = absoluteCells(piece, anchorX, anchorY);
  const sum = cells.reduce((acc, p) => ({ x: acc.x + p.x, y: acc.y + p.y }), { x: 0, y: 0 });
  return {
    x: sum.x / cells.length + 0.5,
    y: sum.y / cells.length + 0.5,
  };
}

export function isInBounds(point: BlockPoint, size = BLOCK_BLAST_GRID_SIZE) {
  return point.x >= 0 && point.y >= 0 && point.x < size && point.y < size;
}

export function canPlacePiece(
  board: BlockBlastBoard,
  piece: BlockBlastPiece,
  anchorX: number,
  anchorY: number,
  size = BLOCK_BLAST_GRID_SIZE,
): boolean {
  for (const point of absoluteCells(piece, anchorX, anchorY)) {
    if (!isInBounds(point, size)) return false;
    if (isCellFilled(board, point.x, point.y)) return false;
  }
  return true;
}

export function placePieceOnBoard(
  board: BlockBlastBoard,
  piece: BlockBlastPiece,
  anchorX: number,
  anchorY: number,
): BlockBlastBoard {
  const next = board.map((row) => [...row]);
  for (const point of absoluteCells(piece, anchorX, anchorY)) {
    next[point.y]![point.x] = piece.color;
  }
  return next;
}

export function findFullLines(board: BlockBlastBoard, size = BLOCK_BLAST_GRID_SIZE) {
  const rows: number[] = [];
  const cols: number[] = [];

  for (let y = 0; y < size; y++) {
    if (board[y]!.every((c) => c != null)) rows.push(y);
  }
  for (let x = 0; x < size; x++) {
    let full = true;
    for (let y = 0; y < size; y++) {
      if (!isCellFilled(board, x, y)) {
        full = false;
        break;
      }
    }
    if (full) cols.push(x);
  }

  return { rows, cols };
}

export function findFullRegions(
  board: BlockBlastBoard,
  size = BLOCK_BLAST_GRID_SIZE,
  regionSize = BLOCK_BLAST_REGION_SIZE,
): BlockBlastRegion[] {
  const regions: BlockBlastRegion[] = [];
  for (let ry = 0; ry < size / regionSize; ry++) {
    for (let rx = 0; rx < size / regionSize; rx++) {
      let full = true;
      for (let dy = 0; dy < regionSize; dy++) {
        for (let dx = 0; dx < regionSize; dx++) {
          const x = rx * regionSize + dx;
          const y = ry * regionSize + dy;
          if (!isCellFilled(board, x, y)) {
            full = false;
            break;
          }
        }
        if (!full) break;
      }
      if (full) regions.push({ rx, ry });
    }
  }
  return regions;
}

export function clearBoardCells(
  board: BlockBlastBoard,
  rows: number[],
  cols: number[],
  regions: BlockBlastRegion[],
  size = BLOCK_BLAST_GRID_SIZE,
  regionSize = BLOCK_BLAST_REGION_SIZE,
): BlockBlastBoard {
  if (rows.length === 0 && cols.length === 0 && regions.length === 0) return board;

  const next = board.map((row) => [...row]);
  for (const y of rows) {
    for (let x = 0; x < size; x++) next[y]![x] = null;
  }
  for (const x of cols) {
    for (let y = 0; y < size; y++) next[y]![x] = null;
  }
  for (const { rx, ry } of regions) {
    for (let dy = 0; dy < regionSize; dy++) {
      for (let dx = 0; dx < regionSize; dx++) {
        next[ry * regionSize + dy]![rx * regionSize + dx] = null;
      }
    }
  }
  return next;
}

export function scoreClears(rowsCleared: number, colsCleared: number, regionsCleared: number) {
  const total = rowsCleared + colsCleared + regionsCleared;
  if (total === 0) return 0;
  const base =
    rowsCleared * BLOCK_BLAST_SCORE_PER_LINE
    + colsCleared * BLOCK_BLAST_SCORE_PER_LINE
    + regionsCleared * BLOCK_BLAST_SCORE_PER_REGION;
  const combo = total > 1 ? (total - 1) * BLOCK_BLAST_COMBO_BONUS_PER_EXTRA : 0;
  return base + combo;
}

export function applyPlacement(
  board: BlockBlastBoard,
  piece: BlockBlastPiece,
  anchorX: number,
  anchorY: number,
): BlockBlastPlacementResult {
  const placed = placePieceOnBoard(board, piece, anchorX, anchorY);
  const { rows, cols } = findFullLines(placed);
  const regions = findFullRegions(placed);
  const cleared = clearBoardCells(placed, rows, cols, regions);
  const cellScore = piece.cells.length * BLOCK_BLAST_SCORE_PER_CELL;
  const clearScore = scoreClears(rows.length, cols.length, regions.length);
  return {
    board: cleared,
    rowsCleared: rows,
    colsCleared: cols,
    regionsCleared: regions,
    scoreGain: cellScore + clearScore,
  };
}

export function listCandidateAnchors(piece: BlockBlastPiece, size = BLOCK_BLAST_GRID_SIZE) {
  const { width, height } = pieceBounds(piece.cells);
  const anchors: BlockPoint[] = [];
  for (let y = 0; y <= size - height; y++) {
    for (let x = 0; x <= size - width; x++) {
      anchors.push({ x, y });
    }
  }
  return anchors;
}

/** 指针在棋盘内的浮点格坐标，就近吸附到可放置锚点 */
export function findNearestPlacement(
  board: BlockBlastBoard,
  piece: BlockBlastPiece,
  pointerGridX: number,
  pointerGridY: number,
  size = BLOCK_BLAST_GRID_SIZE,
): BlockBlastSnapResult | null {
  const anchors = listCandidateAnchors(piece, size);
  if (anchors.length === 0) return null;

  let bestValid: BlockBlastSnapResult | null = null;
  let bestValidDist = Infinity;
  let bestAny: BlockBlastSnapResult | null = null;
  let bestAnyDist = Infinity;

  for (const anchor of anchors) {
    const center = pieceCenterGrid(piece, anchor.x, anchor.y);
    const dist = (center.x - pointerGridX) ** 2 + (center.y - pointerGridY) ** 2;
    const valid = canPlacePiece(board, piece, anchor.x, anchor.y, size);
    const snap = { anchorX: anchor.x, anchorY: anchor.y, valid };

    if (dist < bestAnyDist) {
      bestAnyDist = dist;
      bestAny = snap;
    }
    if (valid && dist < bestValidDist) {
      bestValidDist = dist;
      bestValid = snap;
    }
  }

  return bestValid ?? bestAny;
}

export function hasValidPlacementForPiece(
  board: BlockBlastBoard,
  piece: BlockBlastPiece,
  size = BLOCK_BLAST_GRID_SIZE,
) {
  return listCandidateAnchors(piece, size).some((a) => canPlacePiece(board, piece, a.x, a.y, size));
}

export function hasAnyValidPlacement(
  board: BlockBlastBoard,
  hand: Array<BlockBlastPiece | null>,
  size = BLOCK_BLAST_GRID_SIZE,
) {
  return hand.some((piece) => piece && hasValidPlacementForPiece(board, piece, size));
}

export function refillHandIfEmpty(
  hand: Array<BlockBlastPiece | null>,
  board?: BlockBlastBoard | null,
  rng?: BlockBlastRng,
) {
  if (hand.some(Boolean)) return hand;
  return dealHand(hand.length, { board, rng });
}

export function isRegionClearCell(x: number, y: number, regions: BlockBlastRegion[]) {
  const rx = Math.floor(x / BLOCK_BLAST_REGION_SIZE);
  const ry = Math.floor(y / BLOCK_BLAST_REGION_SIZE);
  return regions.some((r) => r.rx === rx && r.ry === ry);
}
