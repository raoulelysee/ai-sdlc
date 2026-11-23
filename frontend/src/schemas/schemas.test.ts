import cases from "../../../shared/validation-cases.json";
import { schemas } from "./index";

type Case = {
  record: keyof typeof schemas;
  field: string;
  value?: unknown;
  omit?: boolean;
  error?: string;
  becomes?: unknown;
};

const label = (c: Case) => `${c.record}.${c.field}=${c.omit ? "<missing>" : JSON.stringify(c.value)}`;

describe("every case in shared/validation-cases.json gives the backend's result", () => {
  it.each((cases.cases as Case[]).map((c) => [label(c), c] as const))("%s", (_label, c) => {
    const body: Record<string, unknown> = { ...(cases.bases as Record<string, Record<string, unknown>>)[c.record] };
    if (c.omit) delete body[c.field];
    else body[c.field] = c.value;

    const result = schemas[c.record].safeParse(body);
    if (c.error) {
      expect(result.success).toBe(false);
      const issue = result.error!.issues.find((i) => i.path[0] === c.field);
      expect(issue?.message).toBe(c.error);
    } else {
      expect(result.success, JSON.stringify(result.error?.issues)).toBe(true);
      if (c.becomes !== undefined) expect((result.data as Record<string, unknown>)[c.field]).toBe(c.becomes);
    }
  });
});
