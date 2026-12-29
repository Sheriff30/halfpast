<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';

// [day, row, rows long]: what gets booked, in this order.
const BLOCKS = [
  [1, 2, 1],
  [3, 5, 3],
  [0, 4, 2],
  [2, 1, 3],
  [4, 3, 1],
  [1, 6, 2],
  [3, 1, 1],
] as const;

const { d } = useI18n();
const booked = ref<number>(BLOCKS.length);
let timer: ReturnType<typeof setInterval> | undefined;
onMounted(() => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  booked.value = 0;
  timer = setInterval(() => (booked.value = (booked.value + 1) % (BLOCKS.length + 4)), 700);
});
onBeforeUnmount(() => clearInterval(timer));
</script>

<template>
  <div aria-hidden="true" class="grid grid-cols-5 gap-2 sm:gap-3">
    <div v-for="day in 5" :key="day" class="flex flex-col gap-2">
      <span class="text-center text-sm text-fg-muted">{{ d(new Date(2026, 0, 4 + day), { weekday: 'short' }) }}</span>
      <div class="relative h-80 overflow-hidden rounded-md border border-border bg-surface week-column">
        <template v-for="([on, row, long], index) in BLOCKS" :key="index">
          <span
            v-if="on === day - 1"
            class="absolute inset-x-1 rounded-sm bg-accent transition-[transform,opacity] duration-500 ease-spring"
            :class="index < booked ? '' : 'translate-y-3 scale-90 opacity-0'"
            :style="{ top: `calc(${row * 12.5 - 12.5}% + 3px)`, height: `calc(${long * 12.5}% - 6px)` }"
          />
        </template>
      </div>
    </div>
  </div>
</template>
