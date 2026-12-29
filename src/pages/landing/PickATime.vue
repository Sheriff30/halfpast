<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';

import ClockFace from '@/components/shared/ClockFace.vue';

const TIMES = [
  [9, 0],
  [10, 30],
  [13, 0],
  [14, 30],
  [16, 0],
] as const;

const { t, d } = useI18n();
const chosen = ref(1);
const [hour, minute] = [computed(() => TIMES[chosen.value]?.[0] ?? 0), computed(() => TIMES[chosen.value]?.[1] ?? 0)];

let timer: ReturnType<typeof setInterval> | undefined;
/** It goes by itself until someone takes over. */
const stop = () => clearInterval(timer);
onMounted(() => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  timer = setInterval(() => (chosen.value = (chosen.value + 1) % TIMES.length), 2200);
});
onBeforeUnmount(stop);
const handleChoose = (index: number) => {
  stop();
  chosen.value = index;
};
</script>

<template>
  <div class="flex items-center gap-6 sm:gap-10">
    <ClockFace :hour="hour" :minute="minute" class="min-w-0 grow" />
    <fieldset class="flex shrink-0 flex-col gap-2">
      <legend class="mb-3 text-sm">{{ t('landing.pick') }}</legend>
      <button
        v-for="([h, m], index) in TIMES"
        :key="index"
        type="button"
        :aria-pressed="chosen === index"
        class="h-11 w-28 cursor-pointer rounded-full border-2 border-current font-semibold tabular-nums focus-ring transition-colors aria-pressed:bg-accent-fg aria-pressed:text-accent"
        @click="handleChoose(index)"
      >
        {{ d(new Date(2026, 0, 5, h, m), { hour: 'numeric', minute: '2-digit' }) }}
      </button>
    </fieldset>
  </div>
</template>
