import { QueryClient } from '@tanstack/react-query';

// Client React Query partage par toute l'application.
// retry: 1 -> on retente une fois en cas d'echec reseau ponctuel.
// staleTime: 30s -> pendant 30 secondes, les donnees sont considerees "fraiches".
export const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 30000 } },
});