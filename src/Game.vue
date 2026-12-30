<template>
  <PlayStageFrame slug="block-blast" :exit-guard="exitGuard">
    <template #info>
      <section class="pg-info-block">
        <h3 class="pg-info-title">{{ $t('blockBlast.sections.rules') }}</h3>
        <ol class="pg-rules-list list-decimal">
          <li v-for="rule in baseRules" :key="rule">{{ rule }}</li>
        </ol>
      </section>
      <section class="pg-info-block">
        <h3 class="pg-info-title">{{ $t('blockBlast.sections.tips') }}</h3>
        <ul class="pg-tips-list list-disc">
          <li v-for="tip in tipItems" :key="tip">{{ tip }}</li>
        </ul>
      </section>
    </template>
        <PlayGameHud :items="hudItems"></PlayGameHud>

        <div ref="playAreaRef" class="bb-play-area" :style="playAreaStyle">
          <div class="bb-board" :aria-label="$t('blockBlast.boardAriaLabel')" role="application">
            <div ref="boardRef" class="bb-grid" :class="{ 'is-over': phase === 'ended' }"
              :aria-hidden="phase === 'ended' ? 'true' : undefined">
              <div v-for="cell in cellViews" :key="cell.key" class="bb-cell"
                :class="{ 'is-alt': cell.regionAlt, 'is-invalid': cell.invalid }">
                <div v-if="cell.color" class="bb-tile bb-block" :class="{
                  'is-ghost': cell.ghost,
                  'is-will-clear': cell.willClear,
                  'is-clearing': cell.clearing,
                  'is-settle': cell.settle,
                }" :style="{ '--c': cell.color, '--i': cell.index, '--d': `${cell.clearDelay}ms` }">
                  <template v-if="cell.clearing">
                    <span v-for="n in 4" :key="n" class="bb-shard" :class="`bb-shard--${n}`" aria-hidden="true"></span>
                  </template>
                </div>
              </div>
            </div>

            <div class="bb-fx" aria-hidden="true">
              <span v-for="effect in effects" :key="effect.id" class="bb-fx__item" :class="`bb-fx__item--${effect.kind}`"
                :style="{ left: `${effect.x}%`, top: `${effect.y}%` }">{{ effect.text }}</span>
            </div>

            <Transition name="bb-fade">
              <div v-if="phase === 'ready'" class="bb-overlay">
                <button type="button" class="pg-start-btn bb-overlay__btn" @click="startGame">
                  <PlayIcon class="h-5 w-5" aria-hidden="true"></PlayIcon>
                  {{ $t('blockBlast.start') }}
                </button>
                <p class="bb-overlay__hint">{{ $t('blockBlast.hint.startDetail') }}</p>
              </div>
            </Transition>

            <PlayGameEndOverlay v-if="endOverlayVisible" title-id="bb-end-title" :title="$t('blockBlast.gameOver')"
              :subtitle="$t('blockBlast.finalScore', { score })" title-class="text-amber-700 dark:text-amber-300">
              <span v-if="isNewHighScore" class="pg-record-badge">
                <SparklesIcon class="h-3.5 w-3.5" aria-hidden="true"></SparklesIcon>
                {{ $t('blockBlast.newHighScore') }}
              </span>
              <dl class="pg-end-stats">
                <div class="pg-end-stat">
                  <dt class="pg-end-stat__label">{{ $t('playGames.hud.score') }}</dt>
                  <dd class="pg-end-stat__value">{{ score }}</dd>
                </div>
                <div class="pg-end-stat">
                  <dt class="pg-end-stat__label">{{ $t('playGames.hud.lines') }}</dt>
                  <dd class="pg-end-stat__value">{{ totalClears }}</dd>
                </div>
                <div class="pg-end-stat">
                  <dt class="pg-end-stat__label">{{ $t('playGames.hud.best') }}</dt>
                  <dd class="pg-end-stat__value">{{ shownBest }}</dd>
                </div>
              </dl>
              <button type="button" class="pg-end-replay" @click="startGame">
                <ArrowPathIcon class="h-5 w-5" aria-hidden="true"></ArrowPathIcon>
                {{ $t('blockBlast.playAgain') }}
              </button>
            </PlayGameEndOverlay>
          </div>

          <div class="bb-tray" :aria-label="$t('blockBlast.handAriaLabel')"
            :aria-hidden="phase !== 'playing' ? 'true' : undefined">
            <div v-for="(piece, index) in hand" :key="piece?.uid ?? `slot-${index}`" class="bb-tray__slot">
              <div v-if="piece" class="bb-piece" :class="{
                'is-dragging': draggingIndex === index,
                'is-idle': phase !== 'playing',
                'is-blocked': phase === 'playing' && !placeable[index],
                'is-returning': returningUid === piece.uid,
              }" :style="{ '--deal': index }" :aria-label="$t('blockBlast.pieceAriaLabel', { index: Number(index) + 1 })"
                @pointerdown="onPiecePointerDown(index, $event)">
                <div class="bb-piece__grid" :style="pieceGridStyle(piece)">
                  <span v-for="(cell, ci) in piece.cells" :key="`${piece.uid}-${ci}`" class="bb-tile"
                    :style="{ gridColumn: cell.x + 1, gridRow: cell.y + 1, '--c': piece.color }"></span>
                </div>
              </div>
            </div>
          </div>

          <div v-if="dragGhost" class="bb-ghost" :style="dragGhostStyle" aria-hidden="true">
            <div class="bb-ghost__grid" :style="pieceGridStyle(dragGhost.piece)">
              <span v-for="(cell, ci) in dragGhost.piece.cells" :key="`ghost-${ci}`" class="bb-tile"
                :style="{ gridColumn: cell.x + 1, gridRow: cell.y + 1, '--c': dragGhost.piece.color }"></span>
            </div>
          </div>
        </div>
  </PlayStageFrame>
</template>

<script setup lang="ts">
import { useI18n, useConfirm, useAuth, useRuntimeConfig } from "#imports";
import { ArrowPathIcon, PlayIcon, SparklesIcon } from "~/lib/game/solid";
import PlayStageFrame from "~/components/play-games/PlayStageFrame.vue";
import PlayGameEndOverlay from "~/components/play-games/PlayGameEndOverlay.vue";
import PlayGameHud from "~/components/play-games/PlayGameHud.vue";
import { usePlayGameStorage } from "~/composables/usePlayGameStorage";
import {
  BLOCK_BLAST_GRID_SIZE,
  BLOCK_BLAST_HAND_SIZE,
  BLOCK_BLAST_MAX_PIECE_SPAN,
  BLOCK_BLAST_REGION_SIZE,
  BLOCK_BLAST_SCORE_PER_CELL,
  absoluteCells,
  canPlacePiece,
  clearBoardCells,
  createEmptyBlockBlastBoard,
  dealHand,
  defaultBlockBlastStats,
  findFullLines,
  findFullRegions,
  hasAnyValidPlacement,
  hasValidPlacementForPiece,
  isRegionClearCell,
  pieceBounds,
  pieceCenterGrid,
  placePieceOnBoard,
  refillHandIfEmpty,
  scoreClears,
  type BlockBlastBoard,
  type BlockBlastPersistedStats,
  type BlockBlastPiece,
  type BlockBlastRegion,
} from "./utils/block-blast-game";
import { useJieqiSound } from "~/composables/useJieqiSound";
import { buildJieqiAssetUrls } from "./utils/jieqi-assets";
import { buildPlayGameWoodStyle, playGamePrefersReducedMotion, vibratePlayGame } from "~/utils/play-game-feedback";
import { recordPlayGamePlay } from "~/utils/record-play-game-play";
import { submitPlayGameScore } from "~/utils/play-game-record";
import { playGameLeaderboardStateKey, usePlayGameLeaderboardStore } from "~/composables/usePlayGameLeaderboard";
import { computed, onBeforeUnmount, onMounted, ref, watch } from "~/lib/game/vue";



type Phase = "ready" | "playing" | "ended";

const { t, tm } = useI18n();
const confirm = useConfirm();
const storage = usePlayGameStorage("block-blast");
const { status } = useAuth();
const runtimeConfig = useRuntimeConfig();
const woodStyle = buildPlayGameWoodStyle(runtimeConfig.public.r2Domain as string | undefined);
const { play: playPieceSound } = useJieqiSound(
  buildJieqiAssetUrls(runtimeConfig.public.r2Domain as string | undefined)?.soundBase ?? null,
  { names: ["select", "move"], storageKey: null },
);



const SIZE = BLOCK_BLAST_GRID_SIZE;
const CLEAR_ANIM_MS = 400;
const CLEAR_STAGGER_MS = 22;
const END_OVERLAY_DELAY_MS = 1000;
/** 触屏拖拽时方块抬到手指上方，避免被手指挡住 */
const TOUCH_LIFT_PX = 36;

const phase = ref<Phase>("ready");
const board = ref<BlockBlastBoard>(createEmptyBlockBlastBoard());
const hand = ref<Array<BlockBlastPiece | null>>(dealHand());
const score = ref(0);
const displayScore = ref(0);
const highScore = ref(0);
const serverBest = ref(0);
const leaderboardPayloads = usePlayGameLeaderboardStore();
const shownBest = computed(() => Math.max(highScore.value, serverBest.value, score.value));
const isNewHighScore = ref(false);
const totalClears = ref(0);
const endOverlayVisible = ref(false);

type PendingClear = {
  rows: number[];
  cols: number[];
  regions: BlockBlastRegion[];
  origin: { x: number; y: number };
};

const pendingClear = ref<PendingClear | null>(null);
const settleKeys = ref<Set<string>>(new Set());
const effects = ref<Array<{ id: number; kind: "score" | "praise"; text: string; x: number; y: number }>>([]);
const returningUid = ref<string | null>(null);

const playAreaRef = ref<HTMLElement | null>(null);
const boardRef = ref<HTMLElement | null>(null);

const draggingIndex = ref<number | null>(null);
const dragGhost = ref<{ piece: BlockBlastPiece; x: number; y: number; cell: number } | null>(null);
const previewAnchor = ref<{ x: number; y: number } | null>(null);
const previewValid = ref(false);

let activePointerId: number | null = null;
let dragLiftPx = 0;
let clearAnimTimer: ReturnType<typeof setTimeout> | null = null;
let settleTimer: ReturnType<typeof setTimeout> | null = null;
let returnTimer: ReturnType<typeof setTimeout> | null = null;
let endOverlayTimer: ReturnType<typeof setTimeout> | null = null;
let scoreRaf = 0;
let effectSeq = 0;

const baseRules = computed(() => {
  const rules = tm("blockBlast.rules.base") as string[];
  return Array.isArray(rules) ? rules : [];
});

const tipItems = computed(() => {
  const tips = tm("blockBlast.tips.items") as string[];
  return Array.isArray(tips) ? tips : [];
});

const hudItems = computed(() => [
  { key: "score", label: t("playGames.hud.score"), value: displayScore.value, accent: true },
  { key: "best", label: t("playGames.hud.best"), value: shownBest.value },
  { key: "lines", label: t("playGames.hud.lines"), value: totalClears.value },
]);

async function exitGuard() {
  if (phase.value !== "playing") return true;
  const confirmed = await confirm.show({
    title: t("playGames.stage.exitConfirmTitle"),
    message: t("playGames.stage.exitConfirmMessage"),
    confirmText: t("playGames.stage.exit"),
    cancelText: t("common.cancel"),
    type: "danger",
  });
  return confirmed;
}

/** 托盘槽位按最大 5 格块固定高度，避免发牌后整页跳动 */
const playAreaStyle = {
  "--bb-tray-max": String(BLOCK_BLAST_MAX_PIECE_SPAN),
  ...woodStyle,
};

const boardCells = Array.from({ length: SIZE * SIZE }, (_, index) => {
  const x = index % SIZE;
  const y = Math.floor(index / SIZE);
  const regionAlt = (Math.floor(x / BLOCK_BLAST_REGION_SIZE) + Math.floor(y / BLOCK_BLAST_REGION_SIZE)) % 2 === 1;
  return { key: `${x}-${y}`, x, y, index, regionAlt };
});

const draggingPiece = computed(() =>
  draggingIndex.value === null ? null : hand.value[draggingIndex.value] ?? null,
);

const placeable = computed(() =>
  hand.value.map((piece) => Boolean(piece && hasValidPlacementForPiece(board.value, piece))),
);

/** 预览落点后会被消除的格子：Block Blast 式把整行染成手中方块的颜色 */
const previewClearKeys = computed(() => {
  const piece = draggingPiece.value;
  const anchor = previewAnchor.value;
  if (!piece || !anchor || !previewValid.value) return new Set<string>();
  const placed = placePieceOnBoard(board.value, piece, anchor.x, anchor.y);
  const { rows, cols } = findFullLines(placed);
  const regions = findFullRegions(placed);
  const keys = new Set<string>();
  for (const cell of boardCells) {
    if (rows.includes(cell.y) || cols.includes(cell.x) || isRegionClearCell(cell.x, cell.y, regions)) {
      keys.add(cell.key);
    }
  }
  return keys;
});

const cellViews = computed(() => {
  const piece = draggingPiece.value;
  const anchor = previewAnchor.value;
  const valid = previewValid.value;
  const pieceKeys = new Set(
    piece && anchor ? absoluteCells(piece, anchor.x, anchor.y).map((point) => `${point.x}-${point.y}`) : [],
  );
  const clearKeys = previewClearKeys.value;
  const pending = pendingClear.value;

  return boardCells.map((cell) => {
    const filled = board.value[cell.y]?.[cell.x] ?? null;
    const inPiece = pieceKeys.has(cell.key);
    const willClear = valid && clearKeys.has(cell.key);
    const clearing = Boolean(pending) && (
      pending!.rows.includes(cell.y)
      || pending!.cols.includes(cell.x)
      || isRegionClearCell(cell.x, cell.y, pending!.regions)
    );
    let color = filled;
    let ghost = false;
    if (inPiece && valid && piece) {
      color = piece.color;
      ghost = true;
    } else if (filled && willClear && piece) {
      color = piece.color;
    }
    const clearDelay = clearing && pending
      ? Math.round(Math.hypot(cell.x - pending.origin.x, cell.y - pending.origin.y) * CLEAR_STAGGER_MS)
      : 0;
    return {
      key: cell.key,
      index: cell.index,
      regionAlt: cell.regionAlt,
      color,
      ghost,
      invalid: inPiece && !valid,
      willClear,
      clearing,
      clearDelay,
      settle: settleKeys.value.has(cell.key),
    };
  });
});

const dragGhostStyle = computed(() => {
  if (!dragGhost.value) return {};
  return {
    left: `${dragGhost.value.x}px`,
    top: `${dragGhost.value.y}px`,
    "--ghost-cell": `${dragGhost.value.cell}px`,
  };
});

function pieceGridStyle(piece: BlockBlastPiece) {
  const { width, height } = pieceBounds(piece.cells);
  return {
    "--w": String(width),
    "--h": String(height),
  };
}

function loadHighScore() {
  const stats = storage.get<BlockBlastPersistedStats>() ?? defaultBlockBlastStats();
  highScore.value = Math.max(0, Number(stats.highScore) || 0);
}

function persistHighScore() {
  const previous = Math.max(highScore.value, serverBest.value);
  if (score.value > highScore.value) {
    highScore.value = score.value;
    storage.set<BlockBlastPersistedStats>({ highScore: highScore.value });
  }
  if (score.value > previous) isNewHighScore.value = true;
}

function clearTimers() {
  for (const timer of [clearAnimTimer, settleTimer, returnTimer, endOverlayTimer]) {
    if (timer) clearTimeout(timer);
  }
  clearAnimTimer = null;
  settleTimer = null;
  returnTimer = null;
  endOverlayTimer = null;
}

function resetBoard() {
  clearTimers();
  board.value = createEmptyBlockBlastBoard();
  hand.value = dealHand(BLOCK_BLAST_HAND_SIZE, { board: board.value });
  score.value = 0;
  displayScore.value = 0;
  isNewHighScore.value = false;
  totalClears.value = 0;
  pendingClear.value = null;
  settleKeys.value = new Set();
  effects.value = [];
  returningUid.value = null;
  endOverlayVisible.value = false;
  cancelDrag();
}

function startGame() {
  resetBoard();
  phase.value = "playing";
  void recordPlayGamePlay("block-blast");
}

function endGame() {
  phase.value = "ended";
  cancelDrag();
  persistHighScore();
  if (score.value > 0) {
    void submitPlayGameScore("block-blast", Math.round(score.value)).then((result) => {
      if (result && result.value > serverBest.value) serverBest.value = result.value;
    });
  }
  vibratePlayGame(60);
  endOverlayTimer = setTimeout(() => {
    endOverlayVisible.value = true;
    endOverlayTimer = null;
  }, END_OVERLAY_DELAY_MS);
}

function cancelDrag() {
  draggingIndex.value = null;
  dragGhost.value = null;
  previewAnchor.value = null;
  previewValid.value = false;
  activePointerId = null;
}

function getLocalPointer(clientX: number, clientY: number) {
  const container = playAreaRef.value;
  if (!container) return { x: 0, y: 0 };
  const rect = container.getBoundingClientRect();
  return {
    x: clientX - rect.left,
    y: clientY - rect.top,
  };
}

function boardCellPx() {
  const rect = boardRef.value?.getBoundingClientRect();
  return rect ? rect.width / SIZE : 32;
}

/**
 * 用拖拽块左上角就近取整作为锚点；取整位置放不下时，在周围一格内找最近的可放位置。
 * 离棋盘超过一格则不显示预览。
 */
function computeSnap(piece: BlockBlastPiece, centerX: number, centerY: number) {
  const rect = boardRef.value?.getBoundingClientRect();
  if (!rect) return null;
  const cell = rect.width / SIZE;
  const { width, height } = pieceBounds(piece.cells);
  const fx = (centerX - rect.left) / cell - width / 2;
  const fy = (centerY - rect.top) / cell - height / 2;
  const ax = Math.round(fx);
  const ay = Math.round(fy);
  if (ax < -1 || ay < -1 || ax > SIZE - width + 1 || ay > SIZE - height + 1) return null;

  let best: { x: number; y: number } | null = null;
  let bestDist = Infinity;
  for (let dy = -1; dy <= 1; dy += 1) {
    for (let dx = -1; dx <= 1; dx += 1) {
      const x = ax + dx;
      const y = ay + dy;
      if (!canPlacePiece(board.value, piece, x, y)) continue;
      const dist = (x - fx) ** 2 + (y - fy) ** 2;
      if (dist < bestDist) {
        bestDist = dist;
        best = { x, y };
      }
    }
  }
  if (best) return { x: best.x, y: best.y, valid: true };
  return {
    x: Math.min(Math.max(ax, 0), SIZE - width),
    y: Math.min(Math.max(ay, 0), SIZE - height),
    valid: false,
  };
}

function updateDrag(clientX: number, clientY: number) {
  const ghost = dragGhost.value;
  if (!ghost) return;
  const centerY = clientY - dragLiftPx;
  const local = getLocalPointer(clientX, centerY);
  dragGhost.value = { ...ghost, x: local.x, y: local.y };

  const snap = computeSnap(ghost.piece, clientX, centerY);
  if (!snap) {
    previewAnchor.value = null;
    previewValid.value = false;
    return;
  }
  previewAnchor.value = { x: snap.x, y: snap.y };
  previewValid.value = snap.valid;
}

function onPiecePointerDown(index: number, event: PointerEvent) {
  if (phase.value !== "playing") return;
  if (event.pointerType === "mouse" && event.button !== 0) return;
  const piece = hand.value[index];
  if (!piece) return;

  playPieceSound("select", { variation: 0.06 });
  event.preventDefault();
  activePointerId = event.pointerId;
  draggingIndex.value = index;
  returningUid.value = null;

  const cell = boardCellPx();
  const { height } = pieceBounds(piece.cells);
  dragLiftPx = event.pointerType === "mouse" ? 0 : (height * cell) / 2 + TOUCH_LIFT_PX;
  dragGhost.value = { piece, x: 0, y: 0, cell };
  updateDrag(event.clientX, event.clientY);

  const target = event.currentTarget as HTMLElement;
  target.setPointerCapture(event.pointerId);
  target.addEventListener("pointermove", onPiecePointerMove);
  target.addEventListener("pointerup", onPiecePointerUp);
  target.addEventListener("pointercancel", onPiecePointerUp);
}

function onPiecePointerMove(event: PointerEvent) {
  if (event.pointerId !== activePointerId) return;
  updateDrag(event.clientX, event.clientY);
}

function onPiecePointerUp(event: PointerEvent) {
  const target = event.currentTarget as HTMLElement;
  target.removeEventListener("pointermove", onPiecePointerMove);
  target.removeEventListener("pointerup", onPiecePointerUp);
  target.removeEventListener("pointercancel", onPiecePointerUp);
  try {
    target.releasePointerCapture(event.pointerId);
  } catch {
    /* ignore */
  }

  if (event.pointerId !== activePointerId || draggingIndex.value === null) {
    cancelDrag();
    return;
  }

  const index = draggingIndex.value;
  const piece = hand.value[index];
  const anchor = previewAnchor.value;
  const valid = previewValid.value;
  cancelDrag();

  if (piece && anchor && valid && phase.value === "playing") {
    placePiece(index, piece, anchor.x, anchor.y);
    return;
  }
  if (piece) flashReturn(piece.uid);
}

function flashReturn(uid: string) {
  returningUid.value = uid;
  if (returnTimer) clearTimeout(returnTimer);
  returnTimer = setTimeout(() => {
    returningUid.value = null;
    returnTimer = null;
  }, 320);
}

function placePiece(index: number, piece: BlockBlastPiece, anchorX: number, anchorY: number) {
  playPieceSound("move", { variation: 0.05 });
  // 上一次消除动画还没播完就落子时，先把消除结算掉
  if (pendingClear.value) completeClearAnimation();

  const placed = placePieceOnBoard(board.value, piece, anchorX, anchorY);
  const { rows, cols } = findFullLines(placed);
  const regions = findFullRegions(placed);
  const clears = rows.length + cols.length + regions.length;
  const gain = piece.cells.length * BLOCK_BLAST_SCORE_PER_CELL + scoreClears(rows.length, cols.length, regions.length);

  board.value = placed;
  hand.value = hand.value.map((item, i) => (i === index ? null : item));
  score.value += gain;
  totalClears.value += clears;

  const center = pieceCenterGrid(piece, anchorX, anchorY);
  markSettled(absoluteCells(piece, anchorX, anchorY).map((point) => `${point.x}-${point.y}`));
  pushEffect("score", `+${gain}`, (center.x / SIZE) * 100, (center.y / SIZE) * 100);

  if (clears > 0) {
    const praise = praiseFor(clears);
    if (praise) pushEffect("praise", praise, 50, 42);
    vibratePlayGame(clears > 1 ? [14, 30, 14, 30, 20] : [12, 30, 12]);
    scheduleClearAnimation({ rows, cols, regions, origin: { x: center.x - 0.5, y: center.y - 0.5 } });
    return;
  }

  vibratePlayGame(8);
  finalizeAfterPlacement();
}

function praiseFor(clears: number) {
  if (clears >= 4) return t("blockBlast.praise.unbelievable");
  if (clears === 3) return t("blockBlast.praise.excellent");
  if (clears === 2) return t("blockBlast.praise.great");
  return t("blockBlast.praise.good");
}

function markSettled(keys: string[]) {
  settleKeys.value = new Set(keys);
  if (settleTimer) clearTimeout(settleTimer);
  settleTimer = setTimeout(() => {
    settleKeys.value = new Set();
    settleTimer = null;
  }, 320);
}

function pushEffect(kind: "score" | "praise", text: string, x: number, y: number) {
  effectSeq += 1;
  const id = effectSeq;
  effects.value = [...effects.value, { id, kind, text, x, y }];
  setTimeout(() => {
    effects.value = effects.value.filter((item) => item.id !== id);
  }, kind === "praise" ? 1100 : 850);
}

function scheduleClearAnimation(next: PendingClear) {
  if (clearAnimTimer) clearTimeout(clearAnimTimer);
  pendingClear.value = next;
  const maxDistance = Math.hypot(SIZE, SIZE);
  const duration = playGamePrefersReducedMotion()
    ? 240
    : CLEAR_ANIM_MS + Math.round(maxDistance * CLEAR_STAGGER_MS * 0.6);
  clearAnimTimer = setTimeout(completeClearAnimation, duration);
}

function completeClearAnimation() {
  if (clearAnimTimer) {
    clearTimeout(clearAnimTimer);
    clearAnimTimer = null;
  }
  const pending = pendingClear.value;
  if (!pending) return;
  board.value = clearBoardCells(board.value, pending.rows, pending.cols, pending.regions);
  pendingClear.value = null;
  finalizeAfterPlacement();
}

function finalizeAfterPlacement() {
  const filledHand = refillHandIfEmpty(hand.value, board.value);
  hand.value = filledHand;
  if (!hasAnyValidPlacement(board.value, filledHand)) {
    endGame();
  }
}

function tweenScore(target: number) {
  if (scoreRaf) cancelAnimationFrame(scoreRaf);
  const from = displayScore.value;
  if (target <= from || playGamePrefersReducedMotion()) {
    displayScore.value = target;
    return;
  }
  const start = performance.now();
  const duration = Math.min(600, 220 + (target - from) * 8);
  const step = (now: number) => {
    const progress = Math.min(1, (now - start) / duration);
    const eased = 1 - (1 - progress) ** 3;
    displayScore.value = Math.round(from + (target - from) * eased);
    if (progress < 1) scoreRaf = requestAnimationFrame(step);
    else scoreRaf = 0;
  };
  scoreRaf = requestAnimationFrame(step);
}

watch(score, tweenScore);

watch([leaderboardPayloads, status], () => {
  if (status.value !== "authenticated") {
    serverBest.value = 0;
    return;
  }
  const remote = leaderboardPayloads.value[playGameLeaderboardStateKey("block-blast")]?.self?.value ?? 0;
  if (remote > serverBest.value) serverBest.value = remote;
}, { immediate: true });

onMounted(() => {
  loadHighScore();
});

onBeforeUnmount(() => {
  clearTimers();
  if (scoreRaf) cancelAnimationFrame(scoreRaf);
  cancelDrag();
});
</script>

<style scoped>
.bb-play-area {
  --bb-tray-cell: 20px;
  --bb-tray-gap: 3px;
  --bb-tray-span: calc(var(--bb-tray-max) * var(--bb-tray-cell) + (var(--bb-tray-max) - 1) * var(--bb-tray-gap));
  --bb-tray-slot: calc(var(--bb-tray-span) + 1rem);
  position: relative;
  display: grid;
  width: min(100%, 500px);
  gap: 0.65rem;
  margin-inline: auto;
}

.play-stage .bb-play-area {
  flex: 1 1 0;
  width: 100%;
  max-width: none;
  min-height: 0;
  align-content: center;
  justify-items: center;
  container: bb-stage / size;
}

.play-stage .bb-board,
.play-stage .bb-tray {
  width: min(100cqw, calc((100cqh - var(--bb-tray-slot) - 0.65rem) / 1.05));
}

/* —— 棋盘：浅原木托盘，方块自己的颜色当主体 —— */
.bb-board {
  position: relative;
  border-radius: 1rem;
  padding: 2.4%;
  background:
    linear-gradient(160deg, rgb(255 248 230 / 0.35), rgb(120 72 28 / 0.22)),
    var(--pg-wood, none) center / cover,
    linear-gradient(165deg, #f6e2c2, #e4c08a 48%, #d7a86a);
  box-shadow:
    inset 0 1px 0 rgb(255 255 255 / 0.45),
    inset 0 -2px 0 rgb(92 52 18 / 0.28),
    inset 0 0 0 1px rgb(92 52 18 / 0.35),
    0 20px 40px -18px rgb(80 42 12 / 0.45);
}

.bb-grid {
  position: relative;
  display: grid;
  grid-template-columns: repeat(9, minmax(0, 1fr));
  grid-template-rows: repeat(9, minmax(0, 1fr));
  aspect-ratio: 1;
  border-radius: 0.55rem;
  background:
    radial-gradient(ellipse at 50% 38%, rgb(255 248 230 / 0.4), transparent 68%),
    var(--pg-wood, none) center / cover,
    linear-gradient(165deg, #f8e6c6, #efd0a0);
  box-shadow:
    inset 0 0 0 1px rgb(92 52 18 / 0.28),
    inset 0 2px 10px rgb(92 48 16 / 0.18);
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
}

.bb-cell {
  position: relative;
  min-width: 0;
  min-height: 0;
}

.bb-cell::before {
  position: absolute;
  inset: 1.5px;
  border-radius: 14%;
  background: rgb(120 72 28 / 0.16);
  box-shadow: inset 0 2px 3px rgb(92 48 16 / 0.22);
  content: "";
}

.bb-cell.is-alt::before {
  background: rgb(255 236 196 / 0.28);
}

.bb-cell.is-invalid::after {
  position: absolute;
  inset: 1.5px;
  border-radius: 14%;
  background: rgb(239 68 68 / 0.38);
  box-shadow: inset 0 0 0 2px rgb(248 113 113 / 0.85);
  content: "";
}

/* —— 方块：斜切高光的糖果质感 —— */
.bb-tile {
  display: block;
  border-radius: 16%;
  background:
    linear-gradient(145deg,
      color-mix(in srgb, var(--c) 62%, white) 0%,
      var(--c) 42%,
      color-mix(in srgb, var(--c) 72%, black) 100%);
  box-shadow:
    inset 0 2px 0 rgb(255 255 255 / 0.38),
    inset 0 -3px 0 rgb(0 0 0 / 0.24),
    inset 0 0 0 1px rgb(255 255 255 / 0.12),
    0 2px 3px rgb(0 0 0 / 0.3);
}

.bb-block {
  position: absolute;
  inset: 1.5px;
  z-index: 1;
  transition: background 120ms ease;
}

.bb-block.is-ghost {
  opacity: 0.58;
  box-shadow:
    inset 0 0 0 2px rgb(255 255 255 / 0.55),
    0 0 10px rgb(255 255 255 / 0.25);
}

.bb-block.is-will-clear {
  z-index: 2;
  opacity: 1;
  box-shadow:
    inset 0 2px 0 rgb(255 255 255 / 0.5),
    inset 0 -3px 0 rgb(0 0 0 / 0.2),
    0 0 12px 2px color-mix(in srgb, var(--c) 70%, white);
  animation: bb-shimmer 700ms ease-in-out infinite;
}

.bb-block.is-settle {
  animation: bb-settle 280ms cubic-bezier(0.34, 1.56, 0.64, 1);
}

.bb-block.is-clearing {
  z-index: 4;
  animation: bb-pop 400ms cubic-bezier(0.22, 1, 0.36, 1) var(--d) forwards;
  pointer-events: none;
}

.bb-grid.is-over .bb-block {
  animation: bb-gray 520ms ease-out calc(var(--i) * 7ms) forwards;
}

.bb-shard {
  position: absolute;
  width: 44%;
  height: 44%;
  border-radius: 20%;
  background: color-mix(in srgb, var(--c) 75%, white);
  opacity: 0;
  animation: bb-shard 460ms cubic-bezier(0.33, 1, 0.68, 1) var(--d) forwards;
}

.bb-shard--1 {
  top: 4%;
  left: 4%;
  --sx: -150%;
  --sy: -140%;
  --sr: -50deg;
}

.bb-shard--2 {
  top: 4%;
  right: 4%;
  --sx: 150%;
  --sy: -130%;
  --sr: 44deg;
}

.bb-shard--3 {
  bottom: 4%;
  left: 4%;
  --sx: -140%;
  --sy: 140%;
  --sr: 40deg;
}

.bb-shard--4 {
  right: 4%;
  bottom: 4%;
  --sx: 145%;
  --sy: 135%;
  --sr: -38deg;
}

/* —— 得分 / 夸奖飘字 —— */
.bb-fx {
  position: absolute;
  inset: 2.4%;
  z-index: 12;
  overflow: visible;
  pointer-events: none;
}

.bb-fx__item {
  position: absolute;
  color: #fff;
  font-weight: 900;
  white-space: nowrap;
  transform: translate(-50%, -50%);
}

.bb-fx__item--score {
  font-size: clamp(1rem, 4.5vw, 1.4rem);
  text-shadow:
    0 2px 0 rgb(72 36 8 / 0.55),
    0 0 10px rgb(255 196 80 / 0.8);
  animation: bb-score-float 850ms ease-out forwards;
}

.bb-fx__item--praise {
  background: linear-gradient(180deg, #fff7c2, #fbbf24 55%, #f97316);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  font-size: clamp(1.8rem, 9vw, 3rem);
  font-style: italic;
  letter-spacing: 0.02em;
  filter: drop-shadow(0 3px 0 rgb(124 45 18 / 0.9)) drop-shadow(0 0 14px rgb(251 191 36 / 0.7));
  animation: bb-praise 1100ms cubic-bezier(0.2, 1.3, 0.4, 1) forwards;
}

/* —— 开始层 —— */
.bb-overlay {
  position: absolute;
  inset: 2.4%;
  z-index: 15;
  display: grid;
  place-content: center;
  justify-items: center;
  gap: 0.75rem;
  border-radius: 0.55rem;
  background: rgb(72 40 12 / 0.42);
  backdrop-filter: blur(2px);
  text-align: center;
}

.bb-overlay__btn {
  min-width: 9rem;
  padding-block: 0.75rem;
  font-size: 1.05rem;
}

.bb-overlay__hint {
  max-width: 18rem;
  color: #fff6e4;
  font-size: 0.8125rem;
  font-weight: 600;
  text-shadow: 0 1px 3px rgb(72 36 8 / 0.55);
}

.bb-fade-enter-active,
.bb-fade-leave-active {
  transition: opacity 200ms ease;
}

.bb-fade-enter-from,
.bb-fade-leave-to {
  opacity: 0;
}

/* —— 待放区 —— */
.bb-tray {
  display: grid;
  height: var(--bb-tray-slot);
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.5rem;
  border-radius: 1rem;
  background:
    linear-gradient(180deg, rgb(255 248 230 / 0.35), rgb(120 72 28 / 0.16)),
    var(--pg-wood, none) center / cover,
    linear-gradient(180deg, #f6e2c2, #e4c08a);
  padding: 0.35rem;
  box-shadow: inset 0 0 0 1px rgb(92 52 18 / 0.28);
}

.bb-tray__slot {
  display: grid;
  min-width: 0;
  place-items: center;
  overflow: hidden;
}

.bb-piece {
  display: grid;
  place-items: center;
  padding: 0.25rem;
  cursor: grab;
  touch-action: none;
  user-select: none;
  animation: bb-deal 380ms cubic-bezier(0.34, 1.56, 0.64, 1) calc(var(--deal) * 70ms) both;
  transition:
    opacity 160ms ease,
    filter 200ms ease,
    transform 160ms ease;
}

@media (hover: hover) {
  .bb-piece:not(.is-idle):hover {
    transform: scale(1.06);
  }
}

.bb-piece.is-idle {
  cursor: default;
  pointer-events: none;
  opacity: 0.55;
}

.bb-piece.is-dragging {
  opacity: 0.18;
  transform: scale(0.9);
}

.bb-piece.is-blocked {
  filter: grayscale(0.9) brightness(0.85);
  opacity: 0.5;
}

.bb-piece.is-returning {
  animation: bb-return 320ms cubic-bezier(0.34, 1.56, 0.64, 1);
}

.bb-piece__grid,
.bb-ghost__grid {
  display: grid;
}

.bb-piece__grid {
  grid-template-columns: repeat(var(--w), var(--bb-tray-cell));
  grid-template-rows: repeat(var(--h), var(--bb-tray-cell));
  gap: var(--bb-tray-gap);
}

/* —— 拖拽中的方块：与棋盘格同尺寸 —— */
.bb-ghost {
  position: absolute;
  z-index: 60;
  pointer-events: none;
  transform: translate(-50%, -50%);
}

.bb-ghost__grid {
  grid-template-columns: repeat(var(--w), calc(var(--ghost-cell) - 3px));
  grid-template-rows: repeat(var(--h), calc(var(--ghost-cell) - 3px));
  gap: 3px;
  filter: drop-shadow(0 10px 14px rgb(80 42 12 / 0.35));
  animation: bb-lift 160ms ease-out both;
}

@media (max-width: 420px) {
  .bb-play-area {
    --bb-tray-cell: 17px;
    --bb-tray-gap: 2px;
  }
}

@keyframes bb-shimmer {

  0%,
  100% {
    filter: brightness(1.05);
  }

  50% {
    filter: brightness(1.35);
  }
}

@keyframes bb-settle {
  0% {
    transform: scale(1.18);
  }

  100% {
    transform: none;
  }
}

@keyframes bb-pop {
  0% {
    transform: scale(1);
    filter: brightness(1);
  }

  25% {
    transform: scale(1.18);
    filter: brightness(1.8);
  }

  100% {
    opacity: 0;
    transform: scale(0.2) rotate(18deg);
    filter: brightness(2) blur(4px);
  }
}

@keyframes bb-shard {
  0% {
    opacity: 0;
    transform: none;
  }

  20% {
    opacity: 1;
  }

  100% {
    opacity: 0;
    transform: translate(var(--sx), var(--sy)) rotate(var(--sr)) scale(0.4);
  }
}

@keyframes bb-gray {
  to {
    filter: grayscale(1) brightness(0.7);
  }
}

@keyframes bb-score-float {
  0% {
    opacity: 0;
    transform: translate(-50%, -30%) scale(0.7);
  }

  20% {
    opacity: 1;
    transform: translate(-50%, -60%) scale(1.1);
  }

  100% {
    opacity: 0;
    transform: translate(-50%, -190%) scale(1);
  }
}

@keyframes bb-praise {
  0% {
    opacity: 0;
    transform: translate(-50%, -50%) scale(0.3) rotate(-8deg);
  }

  25% {
    opacity: 1;
    transform: translate(-50%, -50%) scale(1.12) rotate(-4deg);
  }

  70% {
    opacity: 1;
    transform: translate(-50%, -55%) scale(1) rotate(-4deg);
  }

  100% {
    opacity: 0;
    transform: translate(-50%, -80%) scale(0.95) rotate(-4deg);
  }
}

@keyframes bb-deal {
  from {
    opacity: 0;
    transform: translateY(16px) scale(0.6);
  }

  to {
    opacity: 1;
    transform: none;
  }
}

@keyframes bb-return {
  0% {
    transform: scale(0.75);
  }

  100% {
    transform: none;
  }
}

@keyframes bb-lift {
  from {
    transform: scale(0.7);
  }

  to {
    transform: none;
  }
}

@media (prefers-reduced-motion: reduce) {

  .bb-block.is-will-clear,
  .bb-block.is-settle,
  .bb-piece,
  .bb-piece.is-returning,
  .bb-ghost__grid,
  .bb-fx__item--score,
  .bb-fx__item--praise {
    animation: none;
  }

  .bb-block.is-clearing {
    animation: bb-fade-out 240ms ease-out forwards;
  }

  .bb-shard {
    display: none;
  }

  @keyframes bb-fade-out {
    to {
      opacity: 0;
    }
  }
}
</style>
