import { QueryClient } from '@tanstack/react-query';
import { registerCacheClearer } from '@/utils/sessionCache';

export const queryClientConfig = {
  defaultOptions: {
    queries: {
      staleTime: 60 * 1000, // 1 minute
      gcTime: 5 * 60 * 1000, // 5 minutes cache retention
      retry: 1,
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: 0,
    },
  },
};

let clientInstance = null;

registerCacheClearer(() => {
  clientInstance?.clear();
});

export function getQueryClient() {
  if (typeof window === 'undefined') {
    // Server: always create a fresh QueryClient
    return new QueryClient(queryClientConfig);
  }
  // Browser: keep a single shared instance
  if (!clientInstance) {
    clientInstance = new QueryClient(queryClientConfig);
  }
  return clientInstance;
}
