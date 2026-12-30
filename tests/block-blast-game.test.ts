import assert from "node:assert/strict";
import test from "node:test";
import {
  BLOCK_BLAST_HAND_SIZE,
  BLOCK_BLAST_MAX_PIECE_SPAN,
  BLOCK_SHAPES,
  boardFilledRatio,
  blockBlastTierWeights,
  createEmptyBlockBlastBoard,
  dealHand,
  hasAnyValidPlacement,
  pieceBounds,
  shapeTierById,
  type BlockBlastBoard,
  type BlockBlastPiece,
} from "../src/utils/block-blast-game";

function mulberry32(seed: number) {
  let t = seed >>> 0;
  return () => {
    t += 0x6D2B79F5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function fillSolid(ratio: number): BlockBlastBoard {
  const board = createEmptyBlockBlastBoard();
  const total = 81;
  const filled = Math.round(total * ratio);
  let n = 0;
  for (let y = 0; y < 9; y++) {
    for (let x = 0; x < 9; x++) {
      if (n >= filled) return board;
      board[y]![x] = "#334155";
      n += 1;
    }
  }
  return board;
}

function isolatedHolesBoard(): BlockBlastBoard {
  const board = createEmptyBlockBlastBoard();
  for (let y = 0; y < 9; y++) {
    for (let x = 0; x < 9; x++) {
      board[y]![x] = "#334155";
    }
  }
  for (const [x, y] of [[0, 0], [2, 0], [0, 2], [8, 8], [6, 1], [1, 7], [4, 4], [8, 0]] as const) {
    board[y]![x] = null;
  }
  return board;
}

function countTiers(hands: BlockBlastPiece[][]) {
  const counts = { filler: 0, standard: 0, bulky: 0, awkward: 0, total: 0 };
  for (const hand of hands) {
    for (const piece of hand) {
      counts[shapeTierById(piece.shapeId)] += 1;
      counts.total += 1;
    }
  }
  return counts;
}

test("boardFilledRatio counts occupied cells", () => {
  const board = fillSolid(0.5);
  const ratio = boardFilledRatio(board);
  assert.ok(ratio > 0.49 && ratio < 0.52);
});

test("tier weights drop filler and raise awkward as the board fills", () => {
  const empty = blockBlastTierWeights(0);
  const tight = blockBlastTierWeights(0.62);
  assert.ok(empty.filler > 0);
  assert.equal(tight.filler, 0);
  assert.ok(tight.awkward > empty.awkward);
  assert.ok(tight.standard < empty.standard);
});

test("empty-board deals still include small pieces sometimes", () => {
  const rng = mulberry32(7);
  const hands = Array.from({ length: 80 }, () => dealHand(BLOCK_BLAST_HAND_SIZE, {
    board: createEmptyBlockBlastBoard(),
    rng,
  }));
  const counts = countTiers(hands);
  assert.ok(counts.filler > 0);
  assert.ok(counts.standard > counts.awkward);
});

test("half-filled boards almost never deal 1-2 cell fillers", () => {
  const rng = mulberry32(21);
  const board = fillSolid(0.5);
  const hands = Array.from({ length: 60 }, () => dealHand(BLOCK_BLAST_HAND_SIZE, { board, rng }));
  const counts = countTiers(hands);
  assert.equal(counts.filler, 0);
  assert.ok(counts.awkward > counts.standard);
});

test("max piece span covers every shape so the tray can reserve a stable height", () => {
  assert.equal(BLOCK_BLAST_MAX_PIECE_SPAN, 5);
  for (const shape of BLOCK_SHAPES) {
    const { width, height } = pieceBounds(shape.cells);
    assert.ok(Math.max(width, height) <= BLOCK_BLAST_MAX_PIECE_SPAN, shape.id);
  }
});

test("isolated holes do not get a 1-cell rescue; the hand can end the game", () => {
  const rng = mulberry32(99);
  const board = isolatedHolesBoard();
  const hand = dealHand(BLOCK_BLAST_HAND_SIZE, { board, rng });
  assert.equal(hand.some((piece) => shapeTierById(piece.shapeId) === "filler"), false);
  assert.equal(hasAnyValidPlacement(board, hand), false);
});
