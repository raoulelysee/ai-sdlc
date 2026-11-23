import { useSaveRecord } from "../../api/hooks";
import type { Organization } from "../../api/types";
import { organizationSchema } from "../../schemas";
import { Field, RecordForm } from "../forms/RecordForm";

export function OrganizationForm({ record, onClose }: { record?: Organization; onClose: () => void }) {
  const save = useSaveRecord<Organization>("organizations");
  return (
    <RecordForm
      title={record ? "Edit organization" : "New organization"}
      schema={organizationSchema}
      editing={!!record}
      defaultValues={{
        name: record?.name ?? "",
        website: record?.website ?? "",
        industry: record?.industry ?? "",
        notes: record?.notes ?? "",
      }}
      save={(values) => save.mutateAsync({ id: record?.id, values })}
      savedMessage={(v) => `${v.name} saved`}
      onClose={onClose}
    >
      {(form) => (
        <>
          <Field form={form} name="name" label="Name">
            {(p) => <input className="input" {...p} {...form.register("name")} />}
          </Field>
          <Field form={form} name="website" label="Website">
            {(p) => <input className="input" placeholder="acme.com" {...p} {...form.register("website")} />}
          </Field>
          <Field form={form} name="industry" label="Industry">
            {(p) => <input className="input" {...p} {...form.register("industry")} />}
          </Field>
          <Field form={form} name="notes" label="Notes">
            {(p) => <textarea className="input" {...p} {...form.register("notes")} />}
          </Field>
        </>
      )}
    </RecordForm>
  );
}
