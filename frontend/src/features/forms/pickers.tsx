import { useMemo } from "react";
import { Controller, type UseFormReturn } from "react-hook-form";
import { useContacts, useOrganizations } from "../../api/hooks";
import { Picker } from "../../components/ui/Picker";
import { Field, type FormValues } from "./RecordForm";

const asId = (v: unknown) => (v === "" || v === null || v === undefined ? null : Number(v));

export function OrganizationPicker({
  form,
  name = "organization_id",
  label = "Organization",
  allowNone = false,
}: {
  form: UseFormReturn<FormValues>;
  name?: string;
  label?: string;
  allowNone?: boolean;
}) {
  const { data = [] } = useOrganizations();
  const options = useMemo(() => data.map((o) => ({ id: o.id, label: o.name, hint: o.industry })), [data]);
  return (
    <Field form={form} name={name} label={label}>
      {(p) => (
        <Controller
          control={form.control}
          name={name}
          render={({ field }) => (
            <Picker
              id={p.id}
              invalid={!!p["aria-invalid"]}
              describedBy={p["aria-describedby"]}
              options={options}
              value={asId(field.value)}
              onChange={(v) => field.onChange(v === null ? "" : String(v))}
              onBlur={field.onBlur}
              placeholder="Select an organization"
              noun="organizations"
              allowNone={allowNone}
            />
          )}
        />
      )}
    </Field>
  );
}

export function ContactPicker({
  form,
  name = "contact_id",
  label = "Main contact",
}: {
  form: UseFormReturn<FormValues>;
  name?: string;
  label?: string;
}) {
  const { data = [] } = useContacts();
  const options = useMemo(() => data.map((c) => ({ id: c.id, label: c.name, hint: c.organization_name })), [data]);
  return (
    <Field form={form} name={name} label={label}>
      {(p) => (
        <Controller
          control={form.control}
          name={name}
          render={({ field }) => (
            <Picker
              id={p.id}
              invalid={!!p["aria-invalid"]}
              describedBy={p["aria-describedby"]}
              options={options}
              value={asId(field.value)}
              onChange={(v) => field.onChange(v === null ? "" : String(v))}
              onBlur={field.onBlur}
              placeholder="No main contact"
              noun="contacts"
              allowNone
            />
          )}
        />
      )}
    </Field>
  );
}
