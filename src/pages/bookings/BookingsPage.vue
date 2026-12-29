<script setup lang="ts">
import { CalendarCheck, Check, Copy, ExternalLink, MapPin } from '@lucide/vue';
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';

import { type Booking, hostApi } from '@/api/host';
import LoadFailed from '@/components/shared/LoadFailed.vue';
import PageHeader from '@/components/shared/PageHeader.vue';
import { AppButton, AppConfirm, AppEmpty, AppSkeleton } from '@/components/ui';
import { useCopy } from '@/composables/useCopy';
import { useHost, useHostChange, useHostQuery } from '@/composables/useHost';
import { useToast } from '@/composables/useToast';
import { dayOf } from '@/lib/calendar';

const { t, d } = useI18n();
const { toast } = useToast();
const { wasCopied, copy } = useCopy();
const { data: host } = useHost();
const link = computed(() => `${window.location.origin}/with/${host.value?.slug}`);
const { data: bookings, isError, refetch } = useHostQuery('bookings', hostApi.bookings);

const view = ref<'coming' | 'past'>('coming');
const days = computed(() => {
  const now = new Date().toISOString();
  const wanted = (bookings.value ?? []).filter(
    ({ endsAt }) => new Date(endsAt).toISOString() >= now === (view.value === 'coming'),
  );
  if (view.value === 'coming') wanted.reverse();
  return [...Map.groupBy(wanted, ({ startsAt }) => dayOf(startsAt, host.value?.timezone))];
});
const timeOf = (moment: string) =>
  d(new Date(moment), { hour: 'numeric', minute: '2-digit', timeZone: host.value?.timezone });

const leaving = ref<Booking>();
const isAsking = ref(false);
const { mutateAsync: cancel, isPending } = useHostChange(hostApi.cancel);
const handleAsk = (booking: Booking) => {
  leaving.value = booking;
  isAsking.value = true;
};
const handleCancel = async () => {
  if (!leaving.value) return;
  try {
    await cancel(leaving.value.id);
    toast(t('bookings.cancelled'));
  } catch {
    toast(t('common.failed'), 'danger');
  }
  isAsking.value = false;
};
</script>

<template>
  <div class="flex flex-col gap-8">
    <PageHeader :title="t('nav.bookings')" :description="host && t('bookings.zone', { zone: host.timezone })" />

    <section v-if="host" class="flex flex-wrap items-center gap-x-6 gap-y-4 rounded-lg bg-accent p-5 text-accent-fg">
      <div class="min-w-0 grow">
        <h2 class="text-sm">{{ t('bookings.link') }}</h2>
        <p dir="ltr" class="truncate text-lg font-semibold rtl:text-end">{{ link }}</p>
      </div>
      <div class="flex gap-2">
        <button
          type="button"
          class="flex h-10 cursor-pointer items-center gap-2 rounded-md bg-accent-fg px-4 font-medium text-accent focus-ring"
          @click="copy(link)"
        >
          <component :is="wasCopied ? Check : Copy" aria-hidden="true" class="size-4" />
          <span aria-live="polite">{{ t(wasCopied ? 'common.copied' : 'common.copy') }}</span>
        </button>
        <a
          :href="link"
          target="_blank"
          class="flex h-10 items-center gap-2 rounded-md border border-current px-4 font-medium focus-ring"
        >
          <ExternalLink aria-hidden="true" class="size-4" />
          {{ t('bookings.see') }}
        </a>
      </div>
    </section>

    <LoadFailed v-if="isError" @retry="refetch()" />
    <template v-else>
      <div class="flex gap-6 border-b border-border" role="group" :aria-label="t('bookings.show')">
        <button
          v-for="each in ['coming', 'past'] as const"
          :key="each"
          type="button"
          :aria-pressed="view === each"
          class="-mb-px cursor-pointer border-b-2 border-transparent pb-2 font-medium text-fg-muted focus-ring aria-pressed:border-accent aria-pressed:text-fg"
          @click="view = each"
        >
          {{ t(`bookings.${each}`) }}
        </button>
      </div>
      <div v-if="!bookings" class="flex flex-col gap-3"><AppSkeleton v-for="line in 4" :key="line" class="h-16" /></div>
      <AppEmpty
        v-else-if="days.length === 0"
        :icon="CalendarCheck"
        :title="t(`bookings.${view}None`)"
        :description="view === 'coming' ? t('bookings.empty') : undefined"
      />
      <section v-for="[day, items] in days" :key="day" class="grid gap-x-8 gap-y-3 md:grid-cols-[8rem_minmax(0,1fr)]">
        <h2 class="flex items-baseline gap-2 text-fg md:flex-col md:gap-0">
          <span class="text-3xl font-bold tabular-nums">{{ d(new Date(`${day}T12:00`), { day: 'numeric' }) }}</span>
          <span class="text-sm text-fg-muted"
            >{{ d(new Date(`${day}T12:00`), { month: 'long' }) }},
            {{ d(new Date(`${day}T12:00`), { weekday: 'short' }) }}</span
          >
        </h2>
        <ul class="flex flex-col gap-3">
          <li
            v-for="booking in items"
            :key="booking.id"
            class="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-lg border border-border bg-surface p-4"
            :class="booking.isCancelled && 'opacity-70'"
          >
            <p class="w-44 font-semibold text-fg tabular-nums" :class="booking.isCancelled && 'line-through'">
              {{ timeOf(booking.startsAt) }} – {{ timeOf(booking.endsAt) }}
            </p>
            <div class="min-w-48 grow">
              <p class="font-medium text-fg">
                <bdi>{{ booking.guest }}</bdi>
                <span class="font-normal text-fg-muted"> · {{ booking.title }}</span>
              </p>
              <p class="flex flex-wrap gap-x-4 text-sm text-fg-muted">
                <a :href="`mailto:${booking.email}`" class="rounded-sm underline underline-offset-4 focus-ring">
                  <bdi>{{ booking.email }}</bdi>
                </a>
                <span v-if="booking.place" class="flex items-center gap-1">
                  <MapPin aria-hidden="true" class="size-3.5" />
                  {{ booking.place }}
                </span>
              </p>
              <p v-if="booking.note" class="mt-2 inline-block rounded-md bg-surface-sunken px-3 py-1.5 text-sm text-fg">
                <bdi>{{ booking.note }}</bdi>
              </p>
            </div>
            <span v-if="booking.isCancelled" class="text-sm font-medium text-danger">{{ t('bookings.off') }}</span>
            <AppButton
              v-else-if="view === 'coming'"
              variant="outline"
              size="sm"
              :aria-label="t('bookings.cancelOf', { name: booking.guest })"
              @click="handleAsk(booking)"
            >
              {{ t('bookings.cancel') }}
            </AppButton>
          </li>
        </ul>
      </section>
    </template>

    <AppConfirm
      v-model:open="isAsking"
      :title="t('bookings.ask', { name: leaving?.guest ?? '' })"
      :description="t('bookings.askText')"
      :confirm-label="t('bookings.cancel')"
      :is-loading="isPending"
      @confirm="handleCancel"
    />
  </div>
</template>
