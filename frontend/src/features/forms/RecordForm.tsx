import { zodResolver } from "@hookform/resolvers/zod";
import { useState, type ReactNode } from "react";
import { useForm, type Resolver, type UseFormReturn } from "react-hook-form";
import type { ZodTypeAny } from "zod";
import { FieldErrors } from "../../api/client";
import { SidePanel } from "../../components/ui/SidePanel";
import { useToast } from "../../components/ui/Toast";
import { forApi } from "../../schemas";

export type FormValues = Record<string, unknown>;

/**
 * Side-panel form shared by every record (R5.1, R5.2): checked as you leave each field and on save,
 * server errors shown under their fields, and only changed fields sent when editing.
 */
export function RecordForm({
  title,
  schema,
  defaultValues,
  editing,
  save,
  savedMessage,
  onClose,
  children,
}: {
  title: string;
  schema: ZodTypeAny;
  defaultValues: FormValues;
  editing: boolean;
  save: (values: Record<string, unknown>) => Promise<unknown>;
  savedMessage: (values: FormValues) => string;
  onClose: () => void;
  children: (form: UseFormReturn<FormValues>) => ReactNode;
}) {
  const toast = useToast();
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<FormValues>({
    resolver: zodResolver(schema) as Resolver<FormValues>,
    defaultValues,
    mode: "onTouched",
  });

  const onValid = async (values: FormValues) => {
    setFormError(null);
    const changed = editing ? Object.keys(form.formState.dirtyFields) : undefined;
    if (changed && changed.length === 0) {
      onClose();
      return;
    }
    try {
      await save(forApi(values, changed));
      toast(savedMessage(values));
      onClose();
    } catch (err) {
      if (err instanceof FieldErrors) {
        for (const [field, message] of Object.entries(err.errors)) {
          if (field in defaultValues) form.setError(field, { type: "server", message }, { shouldFocus: true });
          else setFormError(message);
        }
      } else {
        setFormError(err instanceof Error ? err.message : "Couldn't save. Try again.");
      }
    }
  };

  return (
    <SidePanel
      open
      title={title}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-quiet" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="record-form" className="btn btn-primary" disabled={form.formState.isSubmitting}>
            Save
          </button>
        </>
      }
    >
      <form id="record-form" noValidate onSubmit={form.handleSubmit(onValid)}>
        {formError && (
          <p className="form-error" role="alert">
            {formError}
          </p>
        )}
        {children(form)}
      </form>
    </SidePanel>
  );
}

/** A labelled field with its error message linked by aria-describedby. */
export function Field({
  form,
  name,
  label,
  children,
}: {
  form: UseFormReturn<FormValues>;
  name: string;
  label: string;
  children: (props: { id: string; "aria-invalid"?: true; "aria-describedby"?: string }) => ReactNode;
}) {
  const id = `field-${name}`;
  const error = form.formState.errors[name]?.message as string | undefined;
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children({
        id,
        "aria-invalid": error ? true : undefined,
        "aria-describedby": error ? `${id}-error` : undefined,
      })}
      {error && (
        <span className="field-error" id={`${id}-error`}>
          {error}
        </span>
      )}
    </div>
  );
}
