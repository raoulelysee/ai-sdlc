import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import type { Activity, Contact, Deal, Organization } from "../../api/types";
import { ActivityForm, type ActivityLinks } from "../activities/ActivityForm";
import { ContactForm } from "../contacts/ContactForm";
import { DealForm, type DealInitial } from "../deals/DealForm";
import { OrganizationForm } from "../organizations/OrganizationForm";

/** Opens the side-panel forms from anywhere: the top bar, tables, record pages and the board. */
export interface FormsApi {
  openOrganization: (record?: Organization) => void;
  openContact: (record?: Contact, initial?: { organization_id?: number }) => void;
  openDeal: (record?: Deal, initial?: DealInitial) => void;
  openActivity: (record?: Activity, links?: ActivityLinks) => void;
}

type Open =
  | { kind: "organization"; record?: Organization }
  | { kind: "contact"; record?: Contact; initial?: { organization_id?: number } }
  | { kind: "deal"; record?: Deal; initial?: DealInitial }
  | { kind: "activity"; record?: Activity; links?: ActivityLinks }
  | null;

const FormsContext = createContext<FormsApi>({
  openOrganization: () => {},
  openContact: () => {},
  openDeal: () => {},
  openActivity: () => {},
});

export function FormHost({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState<Open>(null);
  const [key, setKey] = useState(0);
  const api = useMemo<FormsApi>(
    () => ({
      openOrganization: (record) => {
        setKey((k) => k + 1);
        setOpen({ kind: "organization", record });
      },
      openContact: (record, initial) => {
        setKey((k) => k + 1);
        setOpen({ kind: "contact", record, initial });
      },
      openDeal: (record, initial) => {
        setKey((k) => k + 1);
        setOpen({ kind: "deal", record, initial });
      },
      openActivity: (record, links) => {
        setKey((k) => k + 1);
        setOpen({ kind: "activity", record, links });
      },
    }),
    [],
  );
  const close = () => setOpen(null);

  return (
    <FormsContext.Provider value={api}>
      {children}
      {open?.kind === "organization" && <OrganizationForm key={key} record={open.record} onClose={close} />}
      {open?.kind === "contact" && (
        <ContactForm key={key} record={open.record} initial={open.initial} onClose={close} />
      )}
      {open?.kind === "deal" && <DealForm key={key} record={open.record} initial={open.initial} onClose={close} />}
      {open?.kind === "activity" && <ActivityForm key={key} record={open.record} links={open.links} onClose={close} />}
    </FormsContext.Provider>
  );
}

export function useForms() {
  return useContext(FormsContext);
}
