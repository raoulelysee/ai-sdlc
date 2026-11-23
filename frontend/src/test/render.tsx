import { render } from "@testing-library/react";
import type { ReactElement } from "react";
import { MemoryRouter } from "react-router";
import { makeQueryClient, Providers } from "../App";

/** Render with the app's providers at a given URL. */
export function renderApp(ui: ReactElement, { route = "/" }: { route?: string } = {}) {
  const client = makeQueryClient();
  const result = render(
    <MemoryRouter initialEntries={[route]}>
      <Providers client={client}>{ui}</Providers>
    </MemoryRouter>,
  );
  return { ...result, client };
}
