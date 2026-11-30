import { Building2, DollarSign, SquareKanban, LayoutDashboard, Plus, Users } from "lucide-react";
import { NavLink } from "react-router";
import { useForms } from "../../features/forms/FormHost";
import { GlobalSearch } from "./GlobalSearch";

export const TABS = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/organizations", label: "Organizations", icon: Building2, end: false },
  { to: "/contacts", label: "Contacts", icon: Users, end: false },
  { to: "/deals", label: "Deals", icon: DollarSign, end: false },
  { to: "/pipeline", label: "Pipeline", icon: SquareKanban, end: false },
];

export function TopBar() {
  const forms = useForms();
  return (
    <header className="top panel">
      <div className="brand">
        <div className="mark" aria-hidden="true">
          A
        </div>
        Accountable
      </div>
      <nav className="tabs" aria-label="Sections">
        {TABS.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end}>
            <Icon className="ico" aria-hidden="true" />
            <span className="lbl">{label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="r">
        <GlobalSearch />
        <button className="btn btn-primary" onClick={() => forms.openDeal()}>
          <Plus className="ico" aria-hidden="true" />
          New deal
        </button>
      </div>
    </header>
  );
}
