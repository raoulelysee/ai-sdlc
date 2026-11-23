/** A fake API (MSW) serving the mini book, counting every request it gets. */
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import * as mini from "./miniBook";

export const requests: Array<{ method: string; path: string; body?: unknown }> = [];

export const writes = () => requests.filter((r) => r.method !== "GET");

const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v));

async function record(request: Request) {
  const url = new URL(request.url);
  let body: unknown;
  if (request.method !== "GET" && request.method !== "DELETE") body = await request.clone().json().catch(() => undefined);
  requests.push({ method: request.method, path: url.pathname + url.search, body });
}

export const handlers = [
  http.all("*", async ({ request }) => {
    await record(request);
    // Fall through to the next matching handler.
    return undefined;
  }),
  http.get("/api/organizations", () => HttpResponse.json(clone(mini.organizations))),
  http.get("/api/contacts", ({ request }) => {
    const status = new URL(request.url).searchParams.get("status");
    return HttpResponse.json(clone(mini.contacts.filter((c) => !status || c.status === status)));
  }),
  http.get("/api/deals", () => HttpResponse.json(clone(mini.deals))),
  http.get("/api/dashboard", () => HttpResponse.json(clone(mini.dashboard))),
  http.get("/api/organizations/:id/delete-impact", () => HttpResponse.json({ contacts: 2, deals: 4, activities: 0 })),
  http.post("/api/:kind", async ({ request }) => HttpResponse.json({ id: 100, ...((await request.json()) as object) }, { status: 201 })),
  http.patch("/api/:kind/:id", async ({ request, params }) =>
    HttpResponse.json({ id: Number(params.id), ...((await request.json()) as object) }),
  ),
  http.delete("/api/:kind/:id", () => new HttpResponse(null, { status: 204 })),
];

export const server = setupServer(...handlers);
