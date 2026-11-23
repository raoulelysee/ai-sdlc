export type StageKey = "new" | "qualified" | "proposal" | "negotiation" | "won" | "lost";
export type Status = "lead" | "qualified" | "customer";
export type ActivityType = "note" | "call" | "email" | "stage_change";

export interface Organization {
  id: number;
  name: string;
  website: string | null;
  industry: string | null;
  notes: string | null;
  contacts_count: number;
  open_deals_count: number;
  open_value: number;
}

export interface Contact {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  job_title: string | null;
  organization_id: number | null;
  organization_name: string | null;
  status: Status;
}

export interface Deal {
  id: number;
  name: string;
  organization_id: number | null;
  organization_name: string | null;
  contact_id: number | null;
  contact_name: string | null;
  stage: StageKey;
  value: number;
  probability: number;
  expected: number;
  close_date: string | null;
  position: number;
  late: boolean;
}

export interface Activity {
  id: number;
  type: ActivityType;
  contact_id: number | null;
  contact_name: string | null;
  deal_id: number | null;
  deal_name: string | null;
  description: string;
  occurred_at: string;
  follow_up_date: string | null;
  done: boolean;
}

export interface OrganizationPage extends Organization {
  contacts: Contact[];
  deals: Deal[];
  timeline: Activity[];
}

export interface ContactPage extends Contact {
  organization: Organization | null;
  deals: Deal[];
  timeline: Activity[];
}

export interface DealPage extends Deal {
  organization: Organization | null;
  contact: Contact | null;
  timeline: Activity[];
}

export interface OrganizationImpact {
  contacts: number;
  deals: number;
  activities: number;
}
export interface ContactImpact {
  deals: number;
  activities: number;
  kept_activities: number;
}
export interface DealImpact {
  activities: number;
  kept_activities: number;
}

export interface MonthFigures {
  month: string; // "2026-11"
  revenue: number;
  won: number;
  lost: number;
}

export interface StageFigures {
  stage: StageKey;
  count: number;
  value: number;
  expected: number;
  share: number;
}

export interface Dashboard {
  today: string;
  months: MonthFigures[];
  revenue_12m: number;
  won_12m: number;
  lost_12m: number;
  win_rate: number | null;
  this_month: number;
  last_month: number;
  open: { stages: StageFigures[]; count: number; value: number; expected: number; late: number };
  follow_ups: { overdue: Activity[]; upcoming: Activity[] };
  recent: Activity[];
}
