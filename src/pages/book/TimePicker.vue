<script setup lang="ts">
import { ChevronLeft, ChevronRight } from '@lucide/vue';
import { useQuery } from '@tanstack/vue-query';
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';

import { visitApi } from '@/api/visit';
import LoadFailed from '@/components/shared/LoadFailed.vue';
import { AppButton, AppSpinner } from '@/components/ui';
import { useLanguage } from '@/composables/useLanguage';
import { addDays, dayOf, firstWeekdayOf, weeksOf } from '@/lib/calendar';

type Props = { kind: string; timezone: string };

const { kind, timezone } = defineProps<Props>();
const emit = defineEmits<{ choose: [time: string] }>();

const MONTHS_AHEAD = 3;

const { t, d } = useI18n();
const { language } = useLanguage();
const today = dayOf(new Date());
const month = ref(today.slice(0, 7));
const day = ref<string>();

const weeks = computed(() => weeksOf(month.value, firstWeekdayOf(language.value)));
const { data, isFetching, isError, refetch } = useQuery({
  queryKey: ['times', () => kind, month],
  staleTime: 0,
  // A day more on each side: the host's calendar may be a day ahead or behind.
  queryFn: () => visitApi.times({ kind, first: addDays(`${month.value}-01`, -1), days: 34 }),
});
/** The free times of each day, by the clock of whoever is reading. */
const free = computed(() => Map.groupBy(data.value ?? [], (time) => dayOf(time)));
const times = computed(() => (day.value ? (free.value.get(day.value) ?? []) : []));

const move = (by: number) => {
  const [year = 0, number = 1] = month.value.split('-').map(Number);
  month.value = new Date(Date.UTC(year, number - 1 + by, 1)).toISOString().slice(0, 7);
};
const isFirst = computed(() => month.value <= today.slice(0, 7));
const isLast = computed(() => month.value >= addDays(today, MONTHS_AHEAD * 30).slice(0, 7));

// The first free day is shown without asking; a month with none left gives way to the next.
const showFirst = () => {
  if (!data.value) return;
  const days = [...free.value.keys()].filter((each) => each.startsWith(month.value)).sort();
  if (!days.length && isFirst.value) move(1);
  else if (!day.value?.startsWith(month.value) || !free.value.has(day.value)) day.value = days[0];
};
watch(data, showFirst, { immediate: true });

const mine = Intl.DateTimeFormat().resolvedOptions().timeZone;
const nameOf = (each: string, options: Intl.DateTimeFormatOptions) => d(new Date(`${each}T12:00`), options);
</script>

<template>
  <div class="flex flex-col gap-5">
    <LoadFailed v-if="isError" @retry="refetch()" />
    <div class="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_12rem]">
      <section :aria-label="t('book.day')">
        <div class="mb-3 flex items-center justify-between">
          <h2 aria-live="polite" class="flex items-center gap-3 text-md font-semibold text-fg">
            {{ nameOf(`${month}-01`, { month: 'long', year: 'numeric' }) }}
            <AppSpinner v-if="isFetching" class="text-accent" />
          </h2>
          <div class="flex">
            <AppButton
              variant="ghost"
              size="icon"
              :is-disabled="isFirst"
              :aria-label="t('book.previous')"
              @click="move(-1)"
            >
              <ChevronLeft aria-hidden="true" class="rtl:-scale-x-100" />
            </AppButton>
            <AppButton variant="ghost" size="icon" :is-disabled="isLast" :aria-label="t('book.next')" @click="move(1)">
              <ChevronRight aria-hidden="true" class="rtl:-scale-x-100" />
            </AppButton>
          </div>
        </div>
        <div class="grid grid-cols-7 gap-1 text-center">
          <span v-for="each in weeks[0]" :key="each" aria-hidden="true" class="pb-1 text-xs text-fg-muted">
            {{ nameOf(each, { weekday: 'narrow' }) }}
          </span>
          <template v-for="week in weeks" :key="week[0]">
            <span v-for="each in week" :key="each" class="aspect-square max-h-12 w-full">
              <button
                v-if="each.startsWith(month)"
                type="button"
                :disabled="!free.has(each)"
                :aria-pressed="day === each"
                :aria-label="nameOf(each, { weekday: 'long', day: 'numeric', month: 'long' })"
                class="size-full rounded-full text-md text-fg-muted tabular-nums focus-ring transition-colors enabled:cursor-pointer enabled:bg-accent-subtle enabled:font-semibold enabled:text-accent enabled:hover:bg-accent enabled:hover:text-accent-fg aria-pressed:bg-accent! aria-pressed:text-accent-fg!"
                @click="day = each"
              >
                {{ nameOf(each, { day: 'numeric' }) }}
              </button>
            </span>
          </template>
        </div>
      </section>
      <section :aria-label="t('book.time')" class="min-h-40">
        <h2 v-if="day" class="mb-3 flex h-8 items-center text-md font-semibold text-fg">
          {{ nameOf(day, { weekday: 'short', day: 'numeric', month: 'short' }) }}
        </h2>
        <ul
          v-if="times.length"
          :key="day"
          class="grid cascade grid-cols-3 gap-2 lg:max-h-80 lg:grid-cols-1 lg:overflow-y-auto lg:p-0.5"
        >
          <li v-for="time in times" :key="time">
            <button
              type="button"
              class="h-10 w-full cursor-pointer rounded-md border border-accent font-semibold text-accent tabular-nums focus-ring transition-colors hover:bg-accent hover:text-accent-fg"
              @click="emit('choose', time)"
            >
              {{ d(new Date(time), { hour: 'numeric', minute: '2-digit' }) }}
            </button>
          </li>
        </ul>
        <p v-else-if="!isFetching" class="text-sm text-fg-muted">{{ t('book.full') }}</p>
      </section>
    </div>
    <p class="text-sm text-fg-muted">
      {{ t('book.zone', { zone: mine }) }}
      <template v-if="mine !== timezone">{{ t('book.theirs', { zone: timezone }) }}</template>
    </p>
  </div>
</template>
