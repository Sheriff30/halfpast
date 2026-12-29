import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query';
import { useI18n } from 'vue-i18n';

import { hostApi } from '@/api/host';
import { useSessionStore } from '@/stores/session';

const KEY = ['host'] as const;

/** Whose place this is, made with the browser's timezone the first time. */
export function useHost() {
  const { t } = useI18n();
  const session = useSessionStore();
  return useQuery({
    queryKey: [...KEY, 'me'],
    staleTime: Infinity,
    queryFn: () =>
      hostApi.open({
        name: session.user?.name || session.user?.email.split('@')[0] || t('account.guest'),
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        kind: t('kinds.first'),
      }),
  });
}

/** Something the host keeps. Everything waits for the host to be there. */
export function useHostQuery<T>(name: string, load: () => Promise<T>) {
  const { isSuccess } = useHost();
  return useQuery({ queryKey: [...KEY, name], queryFn: load, enabled: isSuccess });
}

/** A change to any of it. It is done once the page shows it. */
export function useHostChange<TInput>(change: (input: TInput) => Promise<void>) {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn: change, onSuccess: () => queryClient.invalidateQueries({ queryKey: KEY }) });
}
