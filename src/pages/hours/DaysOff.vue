<script setup lang="ts">
import { X } from '@lucide/vue';
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';

import { hostApi } from '@/api/host';
import { AppButton, AppCard, AppInput } from '@/components/ui';
import { useHostChange, useHostQuery } from '@/composables/useHost';
import { useToast } from '@/composables/useToast';
import { dayOf } from '@/lib/calendar';
import { useSessionStore } from '@/stores/session';

const { t, d } = useI18n();
const { toast } = useToast();
const session = useSessionStore();
const { data: days } = useHostQuery('days-off', hostApi.daysOff);
const { mutateAsync: add, isPending } = useHostChange(hostApi.addDayOff);
const { mutate: remove } = useHostChange(hostApi.removeDayOff);
const today = dayOf(new Date());
const day = ref('');

const handleAdd = async () => {
  try {
    await add({ me: session.user?.id ?? '', day: day.value });
    day.value = '';
  } catch {
    toast(t('common.failed'), 'danger');
  }
};
const nameOf = (each: string) => d(new Date(`${each}T12:00`), { weekday: 'short', day: 'numeric', month: 'long' });
</script>

<template>
  <AppCard class="flex flex-col gap-4">
    <div>
      <h2 class="text-md font-semibold text-fg">{{ t('off.title') }}</h2>
      <p class="text-sm text-fg-muted">{{ t('off.text') }}</p>
    </div>
    <form class="flex gap-2" @submit.prevent="handleAdd">
      <AppInput v-model="day" type="date" required :min="today" :aria-label="t('off.day')" />
      <AppButton type="submit" variant="outline" :is-loading="isPending">{{ t('off.add') }}</AppButton>
    </form>
    <ul v-if="days?.length" class="flex flex-col">
      <li
        v-for="each in days"
        :key="each"
        class="flex h-10 items-center justify-between border-t border-border-subtle text-sm text-fg"
      >
        {{ nameOf(each) }}
        <button
          type="button"
          class="cursor-pointer rounded-md p-1.5 text-fg-muted focus-ring hover:text-danger"
          :aria-label="t('off.remove', { day: nameOf(each) })"
          @click="remove(each)"
        >
          <X aria-hidden="true" class="size-4" />
        </button>
      </li>
    </ul>
  </AppCard>
</template>
