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
  if (request.method !== "GET" && request.method !== "DELETE")
    body = await request
      .clone()
      .json()
      .catch(() => undefined);
  requests.push({ method: request.method, path: url.pathname + url.search, body });
}

const notFound = () => HttpResponse.json({ detail: "Not found" }, { status: 404 });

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
  http.get("/api/organizations/:id", ({ params }) => {
    const org = mini.organizations.find((o) => o.id === Number(params.id));
    if (!org) return notFound();
    const contacts = mini.contacts.filter((c) => c.organization_id === org.id);
    const deals = mini.deals.filter((d) => d.organization_id === org.id);
    return HttpResponse.json(clone({ ...org, contacts, deals, timeline: [] }));
  }),
  http.get("/api/contacts/:id", ({ params }) => {
    const contact = mini.contacts.find((c) => c.id === Number(params.id));
    if (!contact) return notFound();
    const organization = mini.organizations.find((o) => o.id === contact.organization_id) ?? null;
    const deals = mini.deals.filter((d) => d.contact_id === contact.id);
    const timeline = mini.activities.filter((a) => a.contact_id === contact.id);
    return HttpResponse.json(clone({ ...contact, organization, deals, timeline }));
  }),
  http.get("/api/deals/:id", ({ params }) => {
    const deal = mini.deals.find((d) => d.id === Number(params.id));
    if (!deal) return notFound();
    const organization = mini.organizations.find((o) => o.id === deal.organization_id) ?? null;
    const contact = mini.contacts.find((c) => c.id === deal.contact_id) ?? null;
    const timeline = mini.activities.filter((a) => a.deal_id === deal.id);
    return HttpResponse.json(clone({ ...deal, organization, contact, timeline }));
  }),
  http.get("/api/dashboard", () => HttpResponse.json(clone(mini.dashboard))),
  http.get("/api/:kind/:id/delete-impact", () => HttpResponse.json({ contacts: 2, deals: 4, activities: 0 })),
  http.post("/api/:kind", async ({ request }) =>
    HttpResponse.json({ id: 100, ...((await request.json()) as object) }, { status: 201 }),
  ),
  http.patch("/api/:kind/:id", async ({ request, params }) =>
    HttpResponse.json({ id: Number(params.id), ...((await request.json()) as object) }),
  ),
  http.delete("/api/:kind/:id", () => new HttpResponse(null, { status: 204 })),
];

export const server = setupServer(...handlers);
