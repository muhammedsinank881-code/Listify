import { QueryClient } from '@tanstack/react-query'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (failureCount, error) =>
        !error.response || error.response.status >= 500
          ? failureCount < 2
          : false,
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: false,
    },
  },
})
