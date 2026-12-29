<script setup lang="ts">
import { CalendarPlus } from '@lucide/vue';
import { useMutation, useQuery } from '@tanstack/vue-query';
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute } from 'vue-router';

import { visitApi } from '@/api/visit';
import ClockFace from '@/components/shared/ClockFace.vue';
import LoadFailed from '@/components/shared/LoadFailed.vue';
import { AppButton, AppConfirm, AppEmpty, AppSpinner } from '@/components/ui';
import { useTitle } from '@/composables/useTitle';
import { useToast } from '@/composables/useToast';
import { toIcs } from '@/lib/calendar';

const { t, d } = useI18n();
const { toast } = useToast();
const token = String(useRoute().params.token);
const {
  data: ticket,
  isPending,
  isError,
  refetch,
} = useQuery({ queryKey: ['ticket', token], queryFn: () => visitApi.ticket(token) });
useTitle(() => t('ticket.title'));

const starts = computed(() => new Date(ticket.value?.startsAt ?? 0));
const isOver = computed(() => starts.value < new Date());
const heading = computed(() =>
  ticket.value?.isCancelled ? 'ticket.off' : isOver.value ? 'ticket.over' : 'ticket.booked',
);

const isAsking = ref(false);
const { mutateAsync: cancel, isPending: isCancelling } = useMutation({
  mutationFn: visitApi.cancel,
  onSuccess: () => refetch(),
});
const handleCancel = async () => {
  try {
    await cancel(token);
  } catch {
    toast(t('common.failed'), 'danger');
  }
  isAsking.value = false;
};
const handleSave = () => {
  if (!ticket.value) return;
  const { title, host } = ticket.value;
  const url = URL.createObjectURL(
    new Blob([toIcs({ ...ticket.value, title: `${title} · ${host}` }, token)], { type: 'text/calendar' }),
  );
  Object.assign(document.createElement('a'), { href: url, download: 'booking.ics' }).click();
  URL.revokeObjectURL(url);
};
</script>

<template>
  <main class="flex min-h-dvh items-center justify-center p-4">
    <AppSpinner v-if="isPending" class="size-6 text-accent" />
    <LoadFailed v-else-if="isError" @retry="refetch()" />
    <AppEmpty v-else-if="!ticket" :title="t('ticket.goneTitle')" :description="t('ticket.goneText')" />
    <article v-else class="w-full max-w-md overflow-hidden rounded-lg border border-border bg-surface">
      <div
        class="flex flex-col items-center gap-4 px-7 py-8 text-center"
        :class="ticket.isCancelled ? 'bg-surface-sunken text-fg' : 'bg-accent text-accent-fg'"
      >
        <ClockFace :hour="starts.getHours()" :minute="starts.getMinutes()" class="size-24" />
        <h1 class="text-xl font-bold text-balance">{{ t(heading, { name: ticket.host }) }}</h1>
      </div>
      <div class="flex flex-col gap-5 p-7">
        <dl class="flex flex-col gap-3">
          <div>
            <dt class="text-sm text-fg-muted">{{ t('ticket.when') }}</dt>
            <dd class="text-md font-semibold text-fg" :class="ticket.isCancelled && 'line-through'">
              {{
                d(starts, {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long',
                  hour: 'numeric',
                  minute: '2-digit',
                  timeZoneName: 'short',
                })
              }}
            </dd>
          </div>
          <div>
            <dt class="text-sm text-fg-muted">{{ t('ticket.what') }}</dt>
            <dd class="text-fg">
              <bdi>{{ ticket.title }}</bdi>
            </dd>
          </div>
          <div v-if="ticket.place">
            <dt class="text-sm text-fg-muted">{{ t('ticket.where') }}</dt>
            <dd class="text-fg">
              <bdi>{{ ticket.place }}</bdi>
            </dd>
          </div>
        </dl>
        <template v-if="!ticket.isCancelled && !isOver">
          <AppButton size="lg" @click="handleSave">
            <CalendarPlus aria-hidden="true" />
            {{ t('ticket.save') }}
          </AppButton>
          <p class="text-sm text-fg-muted">
            {{ t('ticket.keep') }}
            <button
              type="button"
              class="cursor-pointer rounded-sm text-danger underline underline-offset-4 focus-ring"
              @click="isAsking = true"
            >
              {{ t('ticket.cancel') }}
            </button>
          </p>
        </template>
      </div>
    </article>
    <AppConfirm
      v-model:open="isAsking"
      :title="t('ticket.ask')"
      :description="t('ticket.askText')"
      :confirm-label="t('ticket.cancel')"
      :is-loading="isCancelling"
      @confirm="handleCancel"
    />
  </main>
</template>
