<script setup lang="ts">
import { Clock, MapPin, Pencil, Plus, Trash2 } from '@lucide/vue';
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';

import { hostApi, type Kind } from '@/api/host';
import LoadFailed from '@/components/shared/LoadFailed.vue';
import PageHeader from '@/components/shared/PageHeader.vue';
import { AppButton, AppCard, AppConfirm, AppEmpty, AppSkeleton, AppSwitch } from '@/components/ui';
import { useHostChange, useHostQuery } from '@/composables/useHost';
import { useToast } from '@/composables/useToast';

import KindDialog from './KindDialog.vue';

const { t } = useI18n();
const { toast } = useToast();
const { data: kinds, isError, refetch } = useHostQuery('kinds', hostApi.kinds);
const { mutate: save } = useHostChange(hostApi.saveKind);
const { mutateAsync: remove, isPending } = useHostChange(hostApi.removeKind);

const isEditing = ref(false);
const edited = ref<Kind>();
const handleEdit = (kind?: Kind) => {
  edited.value = kind;
  isEditing.value = true;
};
const handleSwitch = (kind: Kind, isOpen: boolean) =>
  save({ ...kind, isOpen }, { onError: () => toast(t('common.failed'), 'danger') });

const leaving = ref<Kind>();
const isAsking = ref(false);
const handleAsk = (kind: Kind) => {
  leaving.value = kind;
  isAsking.value = true;
};
const handleRemove = async () => {
  try {
    if (leaving.value) await remove(leaving.value.id);
  } catch {
    toast(t('common.failed'), 'danger');
  }
  isAsking.value = false;
};
</script>

<template>
  <div class="flex flex-col gap-8">
    <PageHeader :title="t('nav.kinds')" :description="t('kinds.text')">
      <AppButton @click="handleEdit()">
        <Plus aria-hidden="true" />
        {{ t('kinds.add') }}
      </AppButton>
    </PageHeader>
    <LoadFailed v-if="isError" @retry="refetch()" />
    <div v-else-if="!kinds" class="grid gap-5 md:grid-cols-2">
      <AppSkeleton v-for="card in 2" :key="card" class="h-44" />
    </div>
    <AppEmpty
      v-else-if="kinds.length === 0"
      :icon="Clock"
      :title="t('kinds.emptyTitle')"
      :description="t('kinds.emptyText')"
    />
    <ul v-else class="grid gap-5 md:grid-cols-2">
      <li v-for="kind in kinds" :key="kind.id">
        <AppCard class="flex h-full flex-col gap-4">
          <div class="flex items-start gap-4">
            <p
              class="flex size-16 shrink-0 flex-col items-center justify-center rounded-lg bg-accent-subtle text-accent"
            >
              <span class="text-xl leading-none font-bold tabular-nums">{{ kind.minutes }}</span>
              <span class="text-2xs">{{ t('kinds.min') }}</span>
            </p>
            <div class="min-w-0 grow">
              <h2 class="text-lg font-semibold break-words text-fg">
                <bdi>{{ kind.title }}</bdi>
              </h2>
              <p class="text-sm text-fg-muted">
                <bdi>{{ kind.about }}</bdi>
              </p>
              <p v-if="kind.place" class="mt-1 flex items-center gap-1.5 text-sm text-fg-muted">
                <MapPin aria-hidden="true" class="size-3.5" />
                <bdi>{{ kind.place }}</bdi>
              </p>
            </div>
          </div>
          <div class="mt-auto flex items-center gap-1 border-t border-border pt-3">
            <label class="me-auto flex cursor-pointer items-center gap-2.5 text-sm text-fg">
              <AppSwitch
                :model-value="kind.isOpen"
                :aria-label="t('kinds.openOf', { title: kind.title })"
                @update:model-value="(isOpen) => handleSwitch(kind, isOpen)"
              />
              {{ t(kind.isOpen ? 'kinds.open' : 'kinds.closed') }}
            </label>
            <AppButton
              variant="ghost"
              size="icon"
              :aria-label="t('kinds.editOf', { title: kind.title })"
              @click="handleEdit(kind)"
            >
              <Pencil aria-hidden="true" />
            </AppButton>
            <AppButton
              variant="ghost"
              size="icon"
              :aria-label="t('kinds.removeOf', { title: kind.title })"
              @click="handleAsk(kind)"
            >
              <Trash2 aria-hidden="true" />
            </AppButton>
          </div>
        </AppCard>
      </li>
    </ul>
    <KindDialog v-model:open="isEditing" :kind="edited" />
    <AppConfirm
      v-model:open="isAsking"
      :title="t('kinds.ask', { title: leaving?.title ?? '' })"
      :description="t('kinds.askText')"
      :confirm-label="t('common.delete')"
      :is-loading="isPending"
      @confirm="handleRemove"
    />
  </div>
</template>
