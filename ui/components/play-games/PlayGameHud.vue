<script setup lang="ts">
export interface PlayGameHudItem {
  key: string;
  label: string;
  value: string | number;
  accent?: boolean;
}

defineProps<{
  items: PlayGameHudItem[];
}>();
</script>

<template>
  <div class="pg-hud" aria-live="polite">
    <dl class="pg-hud__stats">
      <div v-for="item in items" :key="item.key" class="pg-hud__item" :class="{ 'is-accent': item.accent }">
        <dt class="pg-hud__label">{{ item.label }}</dt>
        <dd class="pg-hud__value">
          <span :key="String(item.value)" class="pg-hud__num">{{ item.value }}</span>
        </dd>
      </div>
    </dl>
    <div v-if="$slots.default" class="pg-hud__actions">
      <slot></slot>
    </div>
  </div>
</template>

<style scoped>
.pg-hud {
  display: flex;
  align-items: stretch;
  justify-content: space-between;
  gap: 0.5rem;
  min-width: 0;
  min-height: 2.75rem;
}

.pg-hud__stats {
  display: flex;
  min-width: 0;
  flex: 1 1 auto;
  flex-wrap: nowrap;
  gap: 0.4rem;
  margin: 0;
}

.pg-hud__item {
  display: grid;
  min-width: 0;
  flex: 1 1 0;
  gap: 0.05rem;
  border: 1px solid rgb(var(--mgs-border));
  border-radius: 0.7rem;
  background: rgb(var(--mgs-bg-elevated));
  padding: 0.3rem 0.55rem 0.35rem;
}

.pg-hud__item.is-accent {
  border-color: rgb(245 158 11 / 0.45);
  background:
    linear-gradient(135deg, rgb(254 243 199 / 0.85), rgb(255 251 235 / 0.4)),
    rgb(var(--mgs-bg-elevated));
}

html.dark .pg-hud__item.is-accent {
  border-color: rgb(245 158 11 / 0.4);
  background:
    linear-gradient(135deg, rgb(245 158 11 / 0.18), rgb(245 158 11 / 0.04)),
    rgb(var(--mgs-bg-elevated));
}

.pg-hud__label {
  overflow: hidden;
  color: rgb(var(--mgs-text-muted));
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  line-height: 1.2;
  text-overflow: ellipsis;
  text-transform: uppercase;
  white-space: nowrap;
}

.pg-hud__value {
  margin: 0;
  overflow: hidden;
  color: rgb(var(--mgs-text-primary));
  font-size: 1.15rem;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  line-height: 1.15;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.pg-hud__item.is-accent .pg-hud__value {
  color: rgb(180 83 9);
}

html.dark .pg-hud__item.is-accent .pg-hud__value {
  color: rgb(252 211 77);
}

.pg-hud__num {
  display: inline-block;
  animation: pg-hud-bump 280ms cubic-bezier(0.34, 1.56, 0.64, 1);
}

.pg-hud__actions {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 0.4rem;
}

@keyframes pg-hud-bump {
  0% {
    transform: scale(1.25);
  }

  100% {
    transform: none;
  }
}

@media (max-width: 420px) {
  .pg-hud__item {
    padding: 0.25rem 0.4rem 0.3rem;
  }

  .pg-hud__value {
    font-size: 1rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .pg-hud__num {
    animation: none;
  }
}
</style>
