import { useRef } from "react";
import { useSaveRecord } from "../../api/hooks";
import type { Deal, StageKey } from "../../api/types";
import { STAGES, stage as stageOf } from "../../lib/stages";
import { dealSchema } from "../../schemas";
import { ContactPicker, OrganizationPicker } from "../forms/pickers";
import { Field, RecordForm } from "../forms/RecordForm";

export interface DealInitial {
  organization_id?: number;
  contact_id?: number;
  stage?: StageKey;
}

export function DealForm({ record, initial, onClose }: { record?: Deal; initial?: DealInitial; onClose: () => void }) {
  const save = useSaveRecord<Deal>("deals");
  const typedProbability = useRef(false);
  const startStage = record?.stage ?? initial?.stage ?? "new";
  const orgId = record?.organization_id ?? initial?.organization_id;
  const contactId = record?.contact_id ?? initial?.contact_id;

  return (
    <RecordForm
      title={record ? "Edit deal" : "New deal"}
      schema={dealSchema}
      editing={!!record}
      defaultValues={{
        name: record?.name ?? "",
        organization_id: orgId ? String(orgId) : "",
        contact_id: contactId ? String(contactId) : "",
        stage: startStage,
        value: record ? String(record.value) : "",
        probability: String(record?.probability ?? stageOf(startStage).probability),
        close_date: record?.close_date ?? "",
      }}
      save={(values) => save.mutateAsync({ id: record?.id, values })}
      savedMessage={(v) => `${v.name} saved`}
      onClose={onClose}
    >
      {(form) => {
        const stageField = form.register("stage");
        const probabilityField = form.register("probability");
        return (
          <>
            <Field form={form} name="name" label="Name">
              {(p) => <input className="input" {...p} {...form.register("name")} />}
            </Field>
            <OrganizationPicker form={form} />
            <ContactPicker form={form} />
            <div className="field-row">
              <Field form={form} name="stage" label="Stage">
                {(p) => (
                  <select
                    className="input"
                    {...p}
                    {...stageField}
                    onChange={(e) => {
                      stageField.onChange(e);
                      // R2.1/R2.2: the stage's probability, until the user types their own.
                      if (!typedProbability.current) {
                        const next = stageOf(e.target.value as StageKey).probability;
                        form.setValue("probability", String(next), { shouldDirty: true, shouldValidate: true });
                      }
                    }}
                  >
                    {STAGES.map((s) => (
                      <option key={s.key} value={s.key}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                )}
              </Field>
              <Field form={form} name="probability" label="Probability, %">
                {(p) => (
                  <input
                    className="input mono"
                    inputMode="numeric"
                    {...p}
                    {...probabilityField}
                    onChange={(e) => {
                      typedProbability.current = true;
                      probabilityField.onChange(e);
                    }}
                  />
                )}
              </Field>
            </div>
            <div className="field-row">
              <Field form={form} name="value" label="Value, USD">
                {(p) => <input className="input mono" inputMode="decimal" placeholder="0" {...p} {...form.register("value")} />}
              </Field>
              <Field form={form} name="close_date" label="Close date">
                {(p) => <input className="input mono" type="date" {...p} {...form.register("close_date")} />}
              </Field>
            </div>
          </>
        );
      }}
    </RecordForm>
  );
}
