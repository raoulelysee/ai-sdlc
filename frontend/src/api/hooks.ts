import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./client";
import type {
  Activity,
  Contact,
  ContactImpact,
  ContactPage,
  Dashboard,
  Deal,
  DealImpact,
  DealPage,
  Organization,
  OrganizationImpact,
  OrganizationPage,
} from "./types";

export type RecordKind = "organizations" | "contacts" | "deals";

export const keys = {
  list: (kind: RecordKind) => [kind] as const,
  one: (kind: RecordKind, id: number) => [kind, id] as const,
  impact: (kind: RecordKind, id: number) => ["impact", kind, id] as const,
};

export const useOrganizations = () =>
  useQuery({ queryKey: keys.list("organizations"), queryFn: () => api<Organization[]>("GET", "/organizations") });
export const useContacts = () =>
  useQuery({ queryKey: keys.list("contacts"), queryFn: () => api<Contact[]>("GET", "/contacts") });
export const useDeals = () => useQuery({ queryKey: keys.list("deals"), queryFn: () => api<Deal[]>("GET", "/deals") });

export const dashboardKey = (today: string) => ["dashboard", today] as const;
export const useDashboard = (today: string) =>
  useQuery({ queryKey: dashboardKey(today), queryFn: () => api<Dashboard>("GET", `/dashboard?today=${today}`) });

export const useOrganization = (id: number) =>
  useQuery({
    queryKey: keys.one("organizations", id),
    queryFn: () => api<OrganizationPage>("GET", `/organizations/${id}`),
  });
export const useContact = (id: number) =>
  useQuery({ queryKey: keys.one("contacts", id), queryFn: () => api<ContactPage>("GET", `/contacts/${id}`) });
export const useDeal = (id: number) =>
  useQuery({ queryKey: keys.one("deals", id), queryFn: () => api<DealPage>("GET", `/deals/${id}`) });

type Impact = { organizations: OrganizationImpact; contacts: ContactImpact; deals: DealImpact };

export function useDeleteImpact<K extends RecordKind>(kind: K, id: number | null) {
  return useQuery({
    queryKey: keys.impact(kind, id ?? 0),
    queryFn: () => api<Impact[K]>("GET", `/${kind}/${id}/delete-impact`),
    enabled: id !== null,
    staleTime: 0,
    gcTime: 0,
  });
}

/** Every write can change counts, totals, timelines and the dashboard, so refresh everything after it. */
export function useRefreshAll() {
  const client = useQueryClient();
  return () => client.invalidateQueries();
}

export function useSaveRecord<T>(kind: RecordKind) {
  const refresh = useRefreshAll();
  return useMutation({
    mutationFn: ({ id, values }: { id?: number; values: Record<string, unknown> }) =>
      id ? api<T>("PATCH", `/${kind}/${id}`, values) : api<T>("POST", `/${kind}`, values),
    onSuccess: () => refresh(),
  });
}

export function useDeleteRecord(kind: RecordKind | "activities") {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api<void>("DELETE", `/${kind}/${id}`),
    onSuccess: (_data, id) => {
      // The record is gone: drop its own queries rather than refetch them (they would 404).
      const isGone = (key: readonly unknown[]) =>
        (key[0] === kind && key[1] === id) || (key[0] === "impact" && key[1] === kind && key[2] === id);
      client.removeQueries({ predicate: (q) => isGone(q.queryKey) });
      return client.invalidateQueries({ predicate: (q) => !isGone(q.queryKey) });
    },
  });
}

export function useSaveActivity() {
  const refresh = useRefreshAll();
  return useMutation({
    mutationFn: ({ id, values }: { id?: number; values: Record<string, unknown> }) =>
      id ? api<Activity>("PATCH", `/activities/${id}`, values) : api<Activity>("POST", "/activities", values),
    onSuccess: () => refresh(),
  });
}
