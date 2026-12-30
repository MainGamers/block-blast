import { computed,toValue } from "#imports";
export function playGameStorageKey(slug: string) {
  return `play-game:${slug}`;
}

export function usePlayGameStorage(slug: MaybeRefOrGetter<string>) {
  const key = computed(() => playGameStorageKey(toValue(slug)));

  function get<T>(): T | null {
    if (!import.meta.client) return null;
    try {
      const raw = localStorage.getItem(key.value);
      if (!raw) return null;
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  }

  function set<T>(data: T) {
    if (!import.meta.client) return;
    try { localStorage.setItem(key.value, JSON.stringify(data)); } catch { /* 跨站存储不可用时保持本局运行 */ }
  }

  function remove() {
    if (!import.meta.client) return;
    try { localStorage.removeItem(key.value); } catch {}
  }

  return { get, set, remove, key };
}
