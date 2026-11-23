/**
 * The mini book (docs/plan.md, section 4) as the API returns it. Today is 18 November 2026.
 * Counts and figures here are written by hand, not computed by the code under test.
 */
import type { Activity, Contact, Deal, Organization } from "../api/types";

export const TODAY = "2026-11-18";

export const organizations: Organization[] = [
  { id: 1, name: "Acme Corp", website: "acme.com", industry: "Manufacturing", notes: null, contacts_count: 2, open_deals_count: 2, open_value: 30000 },
  { id: 2, name: "Bluefin Travel", website: "bluefin.travel", industry: "Hospitality", notes: null, contacts_count: 1, open_deals_count: 2, open_value: 48000 },
  { id: 3, name: "Cobalt Labs", website: null, industry: "Software", notes: null, contacts_count: 0, open_deals_count: 0, open_value: 0 },
];

export const contacts: Contact[] = [
  { id: 1, name: "Dana Ruiz", email: "dana@acme.com", phone: "(555) 010-1001", job_title: "Head of Operations", organization_id: 1, organization_name: "Acme Corp", status: "customer" },
  { id: 3, name: "Priya Shah", email: "priya@bluefin.travel", phone: null, job_title: "Finance Director", organization_id: 2, organization_name: "Bluefin Travel", status: "lead" },
  { id: 4, name: "Sam Okoro", email: null, phone: null, job_title: null, organization_id: null, organization_name: null, status: "lead" },
  { id: 2, name: "Tom Becker", email: "tom@acme.com", phone: null, job_title: "IT Manager", organization_id: 1, organization_name: "Acme Corp", status: "qualified" },
];

const deal = (d: Partial<Deal> & Pick<Deal, "id" | "name" | "stage" | "value" | "probability" | "expected" | "close_date">): Deal => ({
  organization_id: null,
  organization_name: null,
  contact_id: null,
  contact_name: null,
  position: 1,
  late: false,
  ...d,
});

export const deals: Deal[] = [
  deal({ id: 1, name: "Alpha", organization_id: 1, organization_name: "Acme Corp", contact_id: 1, contact_name: "Dana Ruiz", stage: "new", value: 10000, probability: 10, expected: 1000, close_date: "2026-12-15" }),
  deal({ id: 2, name: "Bravo", organization_id: 1, organization_name: "Acme Corp", contact_id: 1, contact_name: "Dana Ruiz", stage: "qualified", value: 20000, probability: 25, expected: 5000, close_date: "2026-11-10", late: true }),
  deal({ id: 3, name: "Charlie", organization_id: 2, organization_name: "Bluefin Travel", contact_id: 3, contact_name: "Priya Shah", stage: "proposal", value: 40000, probability: 50, expected: 20000, close_date: "2026-11-30" }),
  deal({ id: 4, name: "Delta", organization_id: 2, organization_name: "Bluefin Travel", stage: "negotiation", value: 8000, probability: 75, expected: 6000, close_date: "2027-01-20" }),
  deal({ id: 5, name: "Echo", organization_id: 1, organization_name: "Acme Corp", contact_id: 1, contact_name: "Dana Ruiz", stage: "won", value: 30000, probability: 100, expected: 30000, close_date: "2026-11-05", position: 1 }),
  deal({ id: 6, name: "Foxtrot", organization_id: 2, organization_name: "Bluefin Travel", contact_id: 3, contact_name: "Priya Shah", stage: "won", value: 12000, probability: 100, expected: 12000, close_date: "2026-10-14", position: 2 }),
  deal({ id: 7, name: "Golf", organization_id: 1, organization_name: "Acme Corp", contact_id: 2, contact_name: "Tom Becker", stage: "lost", value: 25000, probability: 0, expected: 0, close_date: "2026-09-02" }),
  deal({ id: 8, name: "India", organization_id: 3, organization_name: "Cobalt Labs", stage: "won", value: 7000, probability: 100, expected: 7000, close_date: "2025-12-01", position: 3 }),
  deal({ id: 9, name: "Hotel", organization_id: 3, organization_name: "Cobalt Labs", stage: "won", value: 5000, probability: 100, expected: 5000, close_date: "2025-11-30", position: 4 }),
];

export const activities: Activity[] = [
  { id: 1, type: "call", contact_id: 1, contact_name: "Dana Ruiz", deal_id: null, deal_name: null, description: "Call Dana about seat count", occurred_at: "2026-11-10T10:00", follow_up_date: "2026-11-17", done: false },
  { id: 2, type: "email", contact_id: null, contact_name: null, deal_id: 3, deal_name: "Charlie", description: "Send Charlie proposal", occurred_at: "2026-11-12T11:00", follow_up_date: "2026-11-18", done: false },
  { id: 3, type: "note", contact_id: 3, contact_name: "Priya Shah", deal_id: 3, deal_name: "Charlie", description: "Priya wants a reference customer", occurred_at: "2026-11-14T09:30", follow_up_date: "2026-11-25", done: false },
  { id: 4, type: "call", contact_id: 2, contact_name: "Tom Becker", deal_id: null, deal_name: null, description: "Call Tom about the security review", occurred_at: "2026-11-16T09:00", follow_up_date: "2026-11-26", done: false },
  { id: 5, type: "email", contact_id: null, contact_name: null, deal_id: 2, deal_name: "Bravo", description: "Sent Bravo revised quote", occurred_at: "2026-10-30T15:00", follow_up_date: "2026-11-01", done: true },
  { id: 6, type: "note", contact_id: 4, contact_name: "Sam Okoro", deal_id: null, deal_name: null, description: "Met Sam at the trade fair", occurred_at: "2026-11-02T14:00", follow_up_date: null, done: false },
  { id: 7, type: "stage_change", contact_id: 1, contact_name: "Dana Ruiz", deal_id: 5, deal_name: "Echo", description: "Moved from Negotiation to Won", occurred_at: "2026-11-05T16:00", follow_up_date: null, done: false },
];

export const byName = <T extends { name: string }>(rows: T[], name: string): T => rows.find((r) => r.name === name)!;

const month = (m: string, revenue = 0, won = 0, lost = 0) => ({ month: m, revenue, won, lost });

/** GET /api/dashboard?today=2026-11-18 on the mini book, written out by hand. */
export const dashboard: import("../api/types").Dashboard = {
  today: TODAY,
  months: [
    month("2025-12", 7000, 1), month("2026-01"), month("2026-02"), month("2026-03"), month("2026-04"), month("2026-05"),
    month("2026-06"), month("2026-07"), month("2026-08"), month("2026-09", 0, 0, 1), month("2026-10", 12000, 1), month("2026-11", 30000, 1),
  ],
  revenue_12m: 49000,
  won_12m: 3,
  lost_12m: 1,
  win_rate: 75,
  this_month: 30000,
  last_month: 12000,
  open: {
    stages: [
      { stage: "new", count: 1, value: 10000, expected: 1000, share: 13 },
      { stage: "qualified", count: 1, value: 20000, expected: 5000, share: 26 },
      { stage: "proposal", count: 1, value: 40000, expected: 20000, share: 51 },
      { stage: "negotiation", count: 1, value: 8000, expected: 6000, share: 10 },
    ],
    count: 4,
    value: 78000,
    expected: 32000,
    late: 1,
  },
  follow_ups: { overdue: [activities[0]], upcoming: [activities[1], activities[2]] },
  recent: [3, 2, 1, 0, 6, 5, 4].map((i) => activities[i]),
};
