<script setup lang="ts">
import { useMutation, useQuery } from '@tanstack/vue-query';
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { RouterLink, useRoute, useRouter } from 'vue-router';

import { GoneError, visitApi } from '@/api/visit';
import AppLogo from '@/components/shared/AppLogo.vue';
import LanguageToggle from '@/components/shared/LanguageToggle.vue';
import LoadFailed from '@/components/shared/LoadFailed.vue';
import ThemeToggle from '@/components/shared/ThemeToggle.vue';
import { AppEmpty, AppSkeleton } from '@/components/ui';
import { useTitle } from '@/composables/useTitle';
import { useToast } from '@/composables/useToast';

import GuestForm from './GuestForm.vue';
import KindList from './KindList.vue';
import TimePicker from './TimePicker.vue';

const { t, d } = useI18n();
const { toast } = useToast();
const route = useRoute();
const router = useRouter();
const slug = computed(() => String(route.params.slug));
const {
  data: host,
  isPending,
  isError,
  refetch,
} = useQuery({ queryKey: ['visit', slug], queryFn: () => visitApi.host(slug.value) });
const kind = computed(() => {
  const kinds = host.value?.kinds ?? [];
  // With one kind there is nothing to choose.
  return kinds.length === 1 ? kinds[0] : kinds.find(({ id }) => id === route.query.kind);
});
const time = ref<string>();
watch(kind, () => (time.value = undefined));
useTitle(() => (host.value ? t('book.with', { name: host.value.name }) : t('book.title')));

const {
  mutate: book,
  isPending: isBooking,
  isError: hasFailed,
} = useMutation({
  mutationFn: visitApi.book,
  onSuccess: (token) => router.push({ name: 'booking', params: { token } }),
  onError: (error) => {
    if (!(error instanceof GoneError)) return;
    toast(t('book.gone'), 'danger');
    time.value = undefined;
  },
});
const handleBook = (guest: { name: string; email: string; note: string }) => {
  if (kind.value && time.value) book({ kind: kind.value.id, startsAt: time.value, ...guest });
};
</script>

<template>
  <div class="flex min-h-dvh flex-col">
    <header class="mx-auto flex w-full max-w-5xl items-center justify-between px-4 py-4">
      <RouterLink :to="{ name: 'landing' }" class="rounded-md focus-ring"><AppLogo /></RouterLink>
      <div class="flex items-center gap-1">
        <LanguageToggle />
        <ThemeToggle />
      </div>
    </header>
    <main class="mx-auto w-full max-w-5xl grow px-4 py-6 md:py-12">
      <LoadFailed v-if="isError" @retry="refetch()" />
      <AppSkeleton v-else-if="isPending" class="h-96 rounded-lg" />
      <AppEmpty v-else-if="!host" :title="t('book.nobodyTitle')" :description="t('book.nobodyText')" />
      <div
        v-else
        class="grid overflow-hidden rounded-lg border border-border bg-surface md:grid-cols-[18rem_minmax(0,1fr)]"
      >
        <div class="flex flex-col gap-4 bg-accent p-7 text-accent-fg">
          <h1 class="text-2xl font-bold text-balance">
            <bdi>{{ host.name }}</bdi>
          </h1>
          <template v-if="kind">
            <div>
              <p class="text-lg font-semibold">
                <bdi>{{ kind.title }}</bdi>
              </p>
              <p>{{ t('kinds.minutes', kind.minutes) }}</p>
              <p v-if="kind.place">
                <bdi>{{ kind.place }}</bdi>
              </p>
            </div>
            <p v-if="kind.about" class="text-pretty">
              <bdi>{{ kind.about }}</bdi>
            </p>
            <RouterLink
              v-if="host.kinds.length > 1"
              :to="{ query: {} }"
              class="self-start rounded-sm text-sm underline underline-offset-4 focus-ring md:mt-auto"
            >
              {{ t('book.other') }}
            </RouterLink>
          </template>
          <p v-else>{{ t('book.choose') }}</p>
        </div>
        <div class="p-5 sm:p-7">
          <AppEmpty v-if="host.kinds.length === 0" :title="t('book.closedTitle')" :description="t('book.closedText')" />
          <KindList v-else-if="!kind" :kinds="host.kinds" />
          <TimePicker
            v-else-if="!time"
            :key="kind.id"
            :kind="kind.id"
            :timezone="host.timezone"
            @choose="(chosen) => (time = chosen)"
          />
          <GuestForm v-else :is-sending="isBooking" :has-failed="hasFailed" @send="handleBook" @back="time = undefined">
            {{
              d(new Date(time), { weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' })
            }}
          </GuestForm>
        </div>
      </div>
    </main>
  </div>
</template>
