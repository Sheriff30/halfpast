<script setup lang="ts">
import { ChevronRight } from '@lucide/vue';
import { useI18n } from 'vue-i18n';
import { RouterLink } from 'vue-router';

import type { PublicHost } from '@/api/visit';

type Props = { kinds: PublicHost['kinds'] };

const { kinds } = defineProps<Props>();
const { t } = useI18n();
</script>

<template>
  <ul class="flex flex-col gap-3">
    <li v-for="kind in kinds" :key="kind.id">
      <RouterLink
        :to="{ query: { kind: kind.id } }"
        class="flex items-center gap-4 rounded-lg border border-border p-4 focus-ring transition-colors hover:border-accent hover:bg-accent-subtle"
      >
        <span class="min-w-0 grow">
          <span class="block text-md font-semibold text-fg">
            <bdi>{{ kind.title }}</bdi>
          </span>
          <span class="block text-sm text-fg-muted">
            <bdi>{{ kind.about }}</bdi>
          </span>
        </span>
        <span class="shrink-0 text-sm text-fg-muted">{{ t('kinds.minutes', kind.minutes) }}</span>
        <ChevronRight aria-hidden="true" class="size-5 shrink-0 text-accent rtl:-scale-x-100" />
      </RouterLink>
    </li>
  </ul>
</template>
