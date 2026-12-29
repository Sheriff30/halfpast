<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { RouterLink } from 'vue-router';

import AppLogo from '@/components/shared/AppLogo.vue';
import LanguageToggle from '@/components/shared/LanguageToggle.vue';
import MadeBy from '@/components/shared/MadeBy.vue';
import ThemeToggle from '@/components/shared/ThemeToggle.vue';
import { AppButton } from '@/components/ui';
import { useTitle } from '@/composables/useTitle';

import PickATime from './PickATime.vue';
import WeekThatFills from './WeekThatFills.vue';

const { t } = useI18n();
useTitle(() => t('landing.title'));
</script>

<template>
  <main class="overflow-x-clip">
    <section class="bg-accent text-accent-fg">
      <header
        class="mx-auto flex max-w-6xl items-center justify-between gap-2 px-5 py-4 [&_button]:text-current! [&_span]:text-current!"
      >
        <AppLogo />
        <div class="flex items-center gap-1">
          <LanguageToggle />
          <ThemeToggle />
          <RouterLink
            :to="{ name: 'login' }"
            class="rounded-md px-3 py-1.5 text-sm font-medium focus-ring max-sm:hidden"
          >
            {{ t('auth.login.title') }}
          </RouterLink>
        </div>
      </header>
      <div
        class="mx-auto grid max-w-6xl items-center gap-x-16 gap-y-12 px-5 pt-10 pb-20 lg:grid-cols-[1fr_24rem] lg:pt-16 lg:pb-28"
      >
        <div class="flex flex-col items-start gap-6">
          <h1 class="text-5xl font-bold tracking-tight text-balance sm:text-7xl rtl:leading-tight rtl:tracking-normal">
            {{ t('landing.title') }}
          </h1>
          <p class="max-w-lg text-lg text-pretty">{{ t('landing.text') }}</p>
          <div class="flex flex-wrap items-center gap-x-6 gap-y-3">
            <RouterLink
              :to="{ name: 'demo' }"
              class="flex h-12 items-center rounded-md bg-accent-fg px-6 text-md font-semibold text-accent focus-ring"
            >
              {{ t('landing.try') }}
            </RouterLink>
            <RouterLink
              :to="{ name: 'sign-up' }"
              class="rounded-sm text-md font-medium underline underline-offset-4 focus-ring"
            >
              {{ t('auth.signUp.title') }}
            </RouterLink>
          </div>
        </div>
        <PickATime />
      </div>
    </section>
    <div>
      <section class="mx-auto grid max-w-6xl items-center gap-10 px-5 py-16 lg:grid-cols-[22rem_1fr] lg:py-24">
        <div class="flex flex-col gap-3">
          <h2 class="text-4xl font-bold tracking-tight text-balance text-fg rtl:tracking-normal">
            {{ t('landing.week.title') }}
          </h2>
          <p class="text-lg text-pretty text-fg-muted">{{ t('landing.week.text') }}</p>
        </div>
        <WeekThatFills />
      </section>
      <section class="mx-auto max-w-6xl px-5 pb-20">
        <dl class="divide-y divide-border border-y border-border">
          <div
            v-for="answer in ['zones', 'twice', 'gap', 'cancel']"
            :key="answer"
            class="grid gap-x-10 gap-y-1 py-6 md:grid-cols-[1fr_1.4fr]"
          >
            <dt class="text-xl font-semibold text-balance text-fg">{{ t(`landing.answers.${answer}.title`) }}</dt>
            <dd class="text-md text-pretty text-fg-muted">{{ t(`landing.answers.${answer}.text`) }}</dd>
          </div>
        </dl>
        <AppButton as-child size="lg" class="mt-10 h-12 px-6 text-md">
          <RouterLink :to="{ name: 'demo' }">{{ t('landing.try') }}</RouterLink>
        </AppButton>
      </section>
    </div>
    <MadeBy />
  </main>
</template>
