<script setup lang="ts">
import { ArrowLeft } from '@lucide/vue';
import { useI18n } from 'vue-i18n';
import { z } from 'zod';

import { AppAlert, AppButton, AppField, AppInput, AppTextarea } from '@/components/ui';
import { useZodForm } from '@/composables/useZodForm';

type Props = { isSending: boolean; hasFailed: boolean };

const { isSending, hasFailed } = defineProps<Props>();
const emit = defineEmits<{ send: [guest: { name: string; email: string; note: string }]; back: [] }>();
const { t } = useI18n();

const { values, errors, submit } = useZodForm({
  schema: () =>
    z.object({
      name: z.string().trim().min(1, t('auth.noName')).max(60),
      email: z.email(t('auth.badEmail')).max(254),
      note: z.string().trim().max(500),
    }),
  initial: { name: '', email: '', note: '' },
  onSubmit: (guest) => emit('send', guest),
});
</script>

<template>
  <form novalidate class="flex max-w-md flex-col gap-4" @submit="submit">
    <button
      type="button"
      class="flex cursor-pointer items-center gap-1.5 self-start rounded-sm text-sm text-fg-muted focus-ring hover:text-fg"
      @click="emit('back')"
    >
      <ArrowLeft aria-hidden="true" class="size-4 rtl:-scale-x-100" />
      {{ t('book.change') }}
    </button>
    <h2 class="text-lg font-semibold text-fg"><slot /></h2>
    <AppAlert v-if="hasFailed" tone="danger">{{ t('common.failed') }}</AppAlert>
    <AppField v-slot="control" is-required :label="t('auth.name')" :error="errors.name">
      <AppInput v-model="values.name" v-bind="control" maxlength="60" autocomplete="name" />
    </AppField>
    <AppField v-slot="control" is-required :label="t('auth.email')" :error="errors.email">
      <AppInput v-model="values.email" v-bind="control" type="email" autocomplete="email" dir="ltr" />
    </AppField>
    <AppField v-slot="control" :label="t('book.note')">
      <AppTextarea v-model="values.note" v-bind="control" maxlength="500" />
    </AppField>
    <AppButton type="submit" size="lg" :is-loading="isSending">{{ t('book.confirm') }}</AppButton>
  </form>
</template>
