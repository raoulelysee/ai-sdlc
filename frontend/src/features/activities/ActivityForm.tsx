import { useSaveActivity } from "../../api/hooks";
import type { Activity } from "../../api/types";
import { localNow } from "../../lib/dates";
import { activitySchema } from "../../schemas";
import { Field, RecordForm } from "../forms/RecordForm";

export interface ActivityLinks {
  contact_id?: number | null;
  deal_id?: number | null;
}

const TYPE_NAMES: Record<string, string> = { note: "Note", call: "Call", email: "Email" };

/** Log or edit a note, call or email, with an optional follow-up date (R6.4). */
export function ActivityForm({
  record,
  links,
  onClose,
}: {
  record?: Activity;
  links?: ActivityLinks;
  onClose: () => void;
}) {
  const save = useSaveActivity();
  return (
    <RecordForm
      title={record ? "Edit activity" : "Log activity"}
      schema={activitySchema}
      editing={!!record}
      defaultValues={{
        type: record?.type ?? "note",
        description: record?.description ?? "",
        occurred_at: record?.occurred_at ?? localNow(),
        follow_up_date: record?.follow_up_date ?? "",
      }}
      save={(values) => save.mutateAsync({ id: record?.id, values: record ? values : { ...values, ...links } })}
      savedMessage={(v) => `${TYPE_NAMES[String(v.type)] ?? "Activity"} saved`}
      onClose={onClose}
    >
      {(form) => (
        <>
          <Field form={form} name="type" label="Type">
            {(p) => (
              <select className="input" {...p} {...form.register("type")}>
                <option value="note">Note</option>
                <option value="call">Call</option>
                <option value="email">Email</option>
              </select>
            )}
          </Field>
          <Field form={form} name="description" label="Description">
            {(p) => <textarea className="input" {...p} {...form.register("description")} />}
          </Field>
          <div className="field-row">
            <Field form={form} name="occurred_at" label="When">
              {(p) => <input className="input mono" type="datetime-local" {...p} {...form.register("occurred_at")} />}
            </Field>
            <Field form={form} name="follow_up_date" label="Follow-up date (optional)">
              {(p) => <input className="input mono" type="date" {...p} {...form.register("follow_up_date")} />}
            </Field>
          </div>
        </>
      )}
    </RecordForm>
  );
}
