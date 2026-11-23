import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { BrowserRouter } from "react-router";
import { ToastHost } from "./components/ui/Toast";
import { FormHost } from "./features/forms/FormHost";
import { AppRoutes } from "./routes";

export function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { staleTime: 30_000, refetchOnWindowFocus: false, retry: false },
      mutations: { retry: false },
    },
  });
}

/** Everything the app needs around its routes; tests pass their own router and client. */
export function Providers({ client, children }: { client: QueryClient; children: ReactNode }) {
  return (
    <QueryClientProvider client={client}>
      <ToastHost>
        <FormHost>{children}</FormHost>
      </ToastHost>
    </QueryClientProvider>
  );
}

const queryClient = makeQueryClient();

export function App() {
  return (
    <BrowserRouter>
      <Providers client={queryClient}>
        <AppRoutes />
      </Providers>
    </BrowserRouter>
  );
}
