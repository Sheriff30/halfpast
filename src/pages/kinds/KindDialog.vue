<script setup lang="ts">
import { ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { z } from 'zod';

import { hostApi, type Kind } from '@/api/host';
import { AppAlert, AppButton, AppDialog, AppField, AppInput, AppSelect, AppTextarea } from '@/components/ui';
import { useHostChange } from '@/composables/useHost';
import { useZodForm } from '@/composables/useZodForm';

type Props = { kind?: Kind };

const { kind } = defineProps<Props>();
const isOpen = defineModel<boolean>('open', { default: false });

const MINUTES = [15, 20, 30, 45, 60, 90, 120];
const GAPS = [0, 5, 10, 15, 30, 60];

const { t } = useI18n();
const hasFailed = ref(false);
const { mutateAsync: save } = useHostChange(hostApi.saveKind);
const initial = { title: '', about: '', minutes: '30', gap: '0', place: '' };

const { values, errors, isSubmitting, submit, reset } = useZodForm({
  schema: () =>
    z.object({
      title: z.string().trim().min(1, t('kinds.noTitle')).max(60),
      about: z.string().trim().max(300),
      minutes: z.string(),
      gap: z.string(),
      place: z.string().trim().max(120),
    }),
  initial,
  onSubmit: async ({ minutes, gap, ...entered }) => {
    hasFailed.value = false;
    try {
      await save({
        ...entered,
        minutes: Number(minutes),
        gap: Number(gap),
        id: kind?.id,
        isOpen: kind?.isOpen ?? true,
      });
      isOpen.value = false;
    } catch {
      hasFailed.value = true;
    }
  },
});
const lengths = (from: number[], none?: string) =>
  from.map((value) => ({ value: String(value), label: value || !none ? t('kinds.minutes', value) : none }));

watch(isOpen, (opened) => {
  if (!opened) return;
  reset();
  hasFailed.value = false;
  if (!kind) return;
  const { title, about, minutes, gap, place } = kind;
  Object.assign(values, { title, about, place, minutes: String(minutes), gap: String(gap) });
});
</script>

<template>
  <AppDialog v-model:open="isOpen" :title="t(kind ? 'kinds.edit' : 'kinds.add')">
    <form novalidate class="flex flex-col gap-4" @submit="submit">
      <AppAlert v-if="hasFailed" tone="danger">{{ t('common.failed') }}</AppAlert>
      <AppField v-slot="control" is-required :label="t('kinds.title')" :error="errors.title">
        <AppInput v-model="values.title" v-bind="control" maxlength="60" />
      </AppField>
      <AppField v-slot="control" :label="t('kinds.about')">
        <AppTextarea v-model="values.about" v-bind="control" maxlength="300" />
      </AppField>
      <div class="grid grid-cols-2 gap-4">
        <AppField v-slot="{ id }" :label="t('kinds.length')">
          <AppSelect :id="id" v-model="values.minutes" :options="lengths(MINUTES)" />
        </AppField>
        <AppField v-slot="{ id }" :label="t('kinds.gap')">
          <AppSelect :id="id" v-model="values.gap" :options="lengths(GAPS, t('kinds.noGap'))" />
        </AppField>
      </div>
      <AppField v-slot="control" :label="t('kinds.place')" :hint="t('kinds.placeHint')">
        <AppInput v-model="values.place" v-bind="control" maxlength="120" />
      </AppField>
      <AppButton type="submit" size="lg" :is-loading="isSubmitting">{{ t('common.save') }}</AppButton>
    </form>
  </AppDialog>
</template>
