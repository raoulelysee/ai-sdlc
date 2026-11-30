import { act, renderHook, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router";
import { makeQueryClient, Providers } from "../../App";
import { keys } from "../../api/hooks";
import type { Deal } from "../../api/types";
import { columnTotals, openTotals } from "../../lib/pipeline";
import * as mini from "../../test/miniBook";
import { server } from "../../test/server";
import { useMoveDeal } from "./useMoveDeal";

function setup() {
  const client = makeQueryClient();
  client.setQueryData(keys.list("deals"), JSON.parse(JSON.stringify(mini.deals)));
  const wrapper = ({ children }: { children: ReactNode }) => (
    <MemoryRouter>
      <Providers client={client}>{children}</Providers>
    </MemoryRouter>
  );
  const hook = renderHook(() => useMoveDeal(), { wrapper });
  const cached = () => client.getQueryData<Deal[]>(keys.list("deals"))!;
  return { client, hook, cached };
}

const charlieToNegotiation = { id: 3, stage: "negotiation" as const, before_id: 4, after_id: null };

test("optimistic: the cache changes before the server answers", async () => {
  let release!: () => void;
  const held = new Promise<void>((r) => (release = r));
  server.use(
    http.post("/api/deals/:id/move", async () => {
      await held;
      return HttpResponse.json({
        ...mini.deals[2],
        stage: "negotiation",
        probability: 75,
        expected: 30000,
        position: 2,
      });
    }),
  );
  const { hook, cached } = setup();
  act(() => hook.result.current.mutate(charlieToNegotiation));

  await waitFor(() => expect(cached().find((d) => d.id === 3)!.stage).toBe("negotiation"));
  const totals = columnTotals(cached());
  expect(totals.proposal.value).toBe(0);
  expect(totals.negotiation).toEqual({ count: 2, value: 48000, expected: 36000 });
  expect(openTotals(cached()).expected).toBe(42000);
  expect(hook.result.current.isPending).toBe(true);

  release();
  await waitFor(() => expect(hook.result.current.isSuccess).toBe(true));
  expect(await screen.findByText("Charlie moved to Negotiation · probability now 75%")).toBeInTheDocument();
});

test("rollback: a 500 puts the cache back exactly and shows the error", async () => {
  server.use(http.post("/api/deals/:id/move", () => HttpResponse.json({ detail: "boom" }, { status: 500 })));
  const { hook, cached } = setup();
  const before = JSON.parse(JSON.stringify(cached()));
  act(() => hook.result.current.mutate(charlieToNegotiation));
  await waitFor(() => expect(hook.result.current.isError).toBe(true));
  expect(cached()).toEqual(before);
  expect(await screen.findByText("Couldn't save the move. Try again.")).toBeInTheDocument();
});

test("after the server renumbers a column, the cached list is marked stale and fetched again", async () => {
  // The server answers with a position other than the midpoint the browser computed: it renumbered the column.
  server.use(
    http.post("/api/deals/:id/move", () =>
      HttpResponse.json({ ...mini.deals[2], stage: "negotiation", probability: 75, expected: 30000, position: 4.5 }),
    ),
  );
  const { client, hook } = setup();
  act(() => hook.result.current.mutate(charlieToNegotiation));
  await waitFor(() => expect(hook.result.current.isSuccess).toBe(true));
  expect(client.getQueryState(keys.list("deals"))!.isInvalidated).toBe(true);
});

test("a move saved where the browser expected does not fetch the list again", async () => {
  let listFetches = 0;
  server.use(
    http.post("/api/deals/:id/move", () =>
      // Delta sits at 1, so a drop just below it lands at 2, as applyMove computed.
      HttpResponse.json({ ...mini.deals[2], stage: "negotiation", probability: 75, expected: 30000, position: 2 }),
    ),
    http.get("/api/deals", () => {
      listFetches += 1;
      return HttpResponse.json(mini.deals);
    }),
  );
  const { client, hook } = setup();
  act(() => hook.result.current.mutate(charlieToNegotiation));
  await waitFor(() => expect(hook.result.current.isSuccess).toBe(true));
  expect(client.getQueryState(keys.list("deals"))!.isInvalidated).toBe(false);
  expect(listFetches).toBe(0);
});
