<script setup lang="ts">
import { useI18n } from 'vue-i18n';

import { hostApi } from '@/api/host';
import LoadFailed from '@/components/shared/LoadFailed.vue';
import PageHeader from '@/components/shared/PageHeader.vue';
import { AppSkeleton } from '@/components/ui';
import { useHost, useHostQuery } from '@/composables/useHost';

import DaysOff from './DaysOff.vue';
import WeekEditor from './WeekEditor.vue';

const { t } = useI18n();
const { data: host } = useHost();
const { data: hours, isError, refetch } = useHostQuery('hours', hostApi.hours);
</script>

<template>
  <div class="flex flex-col gap-8">
    <PageHeader :title="t('nav.hours')" :description="host && t('hours.text', { zone: host.timezone })" />
    <LoadFailed v-if="isError" @retry="refetch()" />
    <AppSkeleton v-else-if="!hours" class="h-96" />
    <div v-else class="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <WeekEditor :hours="hours" />
      <DaysOff />
    </div>
  </div>
</template>
