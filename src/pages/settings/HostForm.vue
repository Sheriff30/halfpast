<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { z } from 'zod';

import { type Host, hostApi, TakenError } from '@/api/host';
import { AppAlert, AppButton, AppCard, AppField, AppInput, FIELD } from '@/components/ui';
import { useHostChange } from '@/composables/useHost';
import { useToast } from '@/composables/useToast';
import { useZodForm } from '@/composables/useZodForm';
import { useSessionStore } from '@/stores/session';

type Props = { host: Host };

const { host } = defineProps<Props>();

const { t } = useI18n();
const { toast } = useToast();
const session = useSessionStore();
const hasFailed = ref(false);
const zones = computed(() => [...new Set([host.timezone, ...Intl.supportedValuesOf('timeZone')])].sort());
const { mutateAsync: save } = useHostChange((next: Host) => hostApi.save(session.user?.id ?? '', next));

const { values, errors, isSubmitting, submit, setError } = useZodForm({
  schema: () =>
    z.object({
      name: z.string().trim().min(1, t('auth.noName')).max(60),
      slug: z
        .string()
        .trim()
        .toLowerCase()
        .regex(/^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/, t('settings.badSlug')),
      timezone: z.string(),
    }),
  initial: { ...host },
  onSubmit: async (next) => {
    hasFailed.value = false;
    try {
      await save(next);
      toast(t('settings.saved'));
    } catch (error) {
      if (error instanceof TakenError) setError('slug', t('settings.takenSlug'));
      else hasFailed.value = true;
    }
  },
});
</script>

<template>
  <AppCard class="max-w-md">
    <form novalidate class="flex flex-col gap-5" @submit="submit">
      <AppAlert v-if="hasFailed" tone="danger">{{ t('common.failed') }}</AppAlert>
      <AppField
        v-slot="control"
        is-required
        :label="t('settings.name')"
        :hint="t('settings.nameHint')"
        :error="errors.name"
      >
        <AppInput v-model="values.name" v-bind="control" maxlength="60" autocomplete="name" />
      </AppField>
      <AppField
        v-slot="control"
        is-required
        :label="t('settings.slug')"
        :hint="t('settings.slugHint')"
        :error="errors.slug"
      >
        <AppInput v-model="values.slug" v-bind="control" maxlength="40" dir="ltr" autocomplete="off" />
      </AppField>
      <AppField v-slot="{ id }" :label="t('settings.timezone')">
        <select :id="id" v-model="values.timezone" dir="ltr" :class="FIELD">
          <option v-for="zone in zones" :key="zone">{{ zone }}</option>
        </select>
      </AppField>
      <AppButton type="submit" class="self-start" :is-loading="isSubmitting">{{ t('common.save') }}</AppButton>
    </form>
  </AppCard>
</template>
