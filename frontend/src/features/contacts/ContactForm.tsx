import { useSaveRecord } from "../../api/hooks";
import type { Contact } from "../../api/types";
import { contactSchema } from "../../schemas";
import { OrganizationPicker } from "../forms/pickers";
import { Field, RecordForm } from "../forms/RecordForm";

function contactDefaults(record: Contact | undefined, orgId: number | undefined) {
  return {
    name: record?.name ?? "",
    email: record?.email ?? "",
    phone: record?.phone ?? "",
    job_title: record?.job_title ?? "",
    organization_id: orgId ? String(orgId) : "",
    status: record?.status ?? "lead",
  };
}

export function ContactForm({
  record,
  initial,
  onClose,
}: {
  record?: Contact;
  initial?: { organization_id?: number };
  onClose: () => void;
}) {
  const save = useSaveRecord<Contact>("contacts");
  const orgId = record?.organization_id ?? initial?.organization_id;
  return (
    <RecordForm
      title={record ? "Edit contact" : "New contact"}
      schema={contactSchema}
      editing={!!record}
      defaultValues={contactDefaults(record, orgId)}
      save={(values) => save.mutateAsync({ id: record?.id, values })}
      savedMessage={(v) => `${v.name} saved`}
      onClose={onClose}
    >
      {(form) => (
        <>
          <Field form={form} name="name" label="Name">
            {(p) => <input className="input" {...p} {...form.register("name")} />}
          </Field>
          <Field form={form} name="status" label="Status">
            {(p) => (
              <select className="input" {...p} {...form.register("status")}>
                <option value="lead">Lead</option>
                <option value="qualified">Qualified</option>
                <option value="customer">Customer</option>
              </select>
            )}
          </Field>
          <OrganizationPicker form={form} allowNone label="Organization (optional)" />
          <Field form={form} name="job_title" label="Job title">
            {(p) => <input className="input" {...p} {...form.register("job_title")} />}
          </Field>
          <div className="field-row">
            <Field form={form} name="email" label="Email">
              {(p) => (
                <input
                  className="input"
                  type="email"
                  placeholder="dana@example.com"
                  {...p}
                  {...form.register("email")}
                />
              )}
            </Field>
            <Field form={form} name="phone" label="Phone">
              {(p) => <input className="input" type="tel" {...p} {...form.register("phone")} />}
            </Field>
          </div>
        </>
      )}
    </RecordForm>
  );
}
