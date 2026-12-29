<script setup lang="ts">
import { Plus, X } from '@lucide/vue';
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';

import { hostApi, OverlapError, type Stretch } from '@/api/host';
import { AppAlert, AppButton, AppCard, AppSwitch } from '@/components/ui';
import { useHostChange } from '@/composables/useHost';
import { useLanguage } from '@/composables/useLanguage';
import { useToast } from '@/composables/useToast';
import { firstWeekdayOf } from '@/lib/calendar';

type Props = { hours: readonly Stretch[] };

const { hours } = defineProps<Props>();

const { t, d } = useI18n();
const { language } = useLanguage();
const { toast } = useToast();
const draft = ref(hours.map((stretch) => ({ ...stretch })));
const problem = ref<'backwards' | 'overlap' | 'failed'>();
const { mutateAsync: save, isPending } = useHostChange(hostApi.saveHours);

const week = computed(() =>
  Array.from({ length: 7 }, (_, place) => {
    const weekday = (firstWeekdayOf(language.value) + place) % 7;
    // 4 January 2026 was a Sunday.
    return {
      weekday,
      name: d(new Date(2026, 0, 4 + weekday), { weekday: 'long' }),
      stretches: draft.value.filter((stretch) => stretch.weekday === weekday),
    };
  }),
);
/** Where a time falls on the day's bar, which runs from six in the morning to ten at night. */
const placeOf = (time: string) => {
  const [hour = 0, minute = 0] = time.split(':').map(Number);
  return Math.min(100, Math.max(0, ((hour + minute / 60 - 6) / 16) * 100));
};
const barOf = ({ starts, ends }: Stretch) => ({
  insetInlineStart: `${placeOf(starts)}%`,
  width: `${Math.max(0, placeOf(ends) - placeOf(starts))}%`,
});

const handleSwitch = (weekday: number, isOn: boolean) => {
  draft.value = draft.value.filter((stretch) => stretch.weekday !== weekday);
  if (isOn) draft.value.push({ weekday, starts: '09:00', ends: '17:00' });
};
const handleRemove = (stretch: Stretch) => {
  draft.value = draft.value.filter((each) => each !== stretch);
};
/** Another stretch: an hour after the last one ends, and two hours long. */
const handleAdd = (weekday: number, last: string) => {
  const hour = Math.min(21, Number(last.slice(0, 2)) + 1);
  const clock = (value: number) => `${String(value).padStart(2, '0')}:00`;
  draft.value.push({ weekday, starts: clock(hour), ends: clock(Math.min(23, hour + 2)) });
};
const handleSave = async () => {
  problem.value = draft.value.some(({ starts, ends }) => !starts || !ends || ends <= starts) ? 'backwards' : undefined;
  if (problem.value) return;
  try {
    await save(draft.value);
    toast(t('hours.saved'));
  } catch (error) {
    problem.value = error instanceof OverlapError ? 'overlap' : 'failed';
  }
};
</script>

<template>
  <AppCard>
    <form class="flex flex-col" @submit.prevent="handleSave">
      <AppAlert v-if="problem" tone="danger" class="mb-4">
        {{ t(problem === 'failed' ? 'common.failed' : `hours.${problem}`) }}
      </AppAlert>
      <fieldset
        v-for="{ weekday, name, stretches } in week"
        :key="weekday"
        class="grid gap-x-6 gap-y-3 border-b border-border py-4 first:pt-0 sm:grid-cols-[9rem_minmax(0,1fr)]"
      >
        <legend class="sr-only">{{ name }}</legend>
        <label class="flex h-8 cursor-pointer items-center gap-3 font-medium text-fg">
          <AppSwitch :model-value="stretches.length > 0" @update:model-value="(isOn) => handleSwitch(weekday, isOn)" />
          {{ name }}
        </label>
        <p v-if="stretches.length === 0" class="flex h-8 items-center text-sm text-fg-muted">{{ t('hours.closed') }}</p>
        <div v-else class="flex flex-col gap-2">
          <div aria-hidden="true" class="relative h-2 overflow-hidden rounded-full bg-surface-sunken">
            <span
              v-for="(stretch, index) in stretches"
              :key="index"
              class="absolute inset-y-0 rounded-full bg-accent transition-all"
              :style="barOf(stretch)"
            />
          </div>
          <div v-for="(stretch, index) in stretches" :key="index" class="flex items-center gap-2">
            <input
              v-for="edge in ['starts', 'ends'] as const"
              :key="edge"
              v-model="stretch[edge]"
              type="time"
              required
              class="h-8 rounded-md border focus-ring-input border-border-strong bg-surface px-2 text-sm text-fg"
              :aria-label="t(`hours.${edge}`, { day: name })"
            />
            <button
              v-if="stretches.length > 1"
              type="button"
              class="cursor-pointer rounded-md p-1.5 text-fg-muted focus-ring hover:text-danger"
              :aria-label="t('hours.remove', { day: name, time: stretch.starts })"
              @click="handleRemove(stretch)"
            >
              <X aria-hidden="true" class="size-4" />
            </button>
            <button
              v-if="index === stretches.length - 1 && stretches.length < 4"
              type="button"
              class="cursor-pointer rounded-md p-1.5 text-fg-muted focus-ring hover:text-accent"
              :aria-label="t('hours.add', { day: name })"
              @click="handleAdd(weekday, stretch.ends)"
            >
              <Plus aria-hidden="true" class="size-4" />
            </button>
          </div>
        </div>
      </fieldset>
      <AppButton type="submit" class="mt-5 self-start" :is-loading="isPending">{{ t('hours.save') }}</AppButton>
    </form>
  </AppCard>
</template>
