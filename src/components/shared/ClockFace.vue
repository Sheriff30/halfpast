<script setup lang="ts">
import { computed, ref, watch } from 'vue';

type Props = { hour: number; minute: number };

const { hour, minute } = defineProps<Props>();

// The hands only ever go forward: turning back from half past ten to nine would be a clock losing time.
const turns = ref(hour * 60 + minute);
watch(
  () => hour * 60 + minute,
  (next) => {
    const day = 12 * 60;
    turns.value += (((next - turns.value) % day) + day) % day;
  },
);
const hands = computed(() => ({ hour: `rotate(${turns.value / 2}deg)`, minute: `rotate(${turns.value * 6}deg)` }));
</script>

<template>
  <svg aria-hidden="true" viewBox="0 0 200 200" fill="none" stroke="currentColor" stroke-linecap="round">
    <circle cx="100" cy="100" r="94" stroke-width="6" />
    <path
      v-for="tick in 12"
      :key="tick"
      d="M100 16v10"
      :stroke-width="tick % 3 ? 3 : 7"
      :transform="`rotate(${tick * 30} 100 100)`"
    />
    <path d="M100 100V56" stroke-width="10" class="clock-hand" :style="{ transform: hands.hour }" />
    <path d="M100 100V34" stroke-width="6" class="clock-hand" :style="{ transform: hands.minute }" />
    <circle cx="100" cy="100" r="7" fill="currentColor" stroke="none" />
  </svg>
</template>
