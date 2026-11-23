import { Route, Routes } from "react-router";
import { PageTitle } from "./components/layout/PageTitle";
import { TopBar } from "./components/layout/TopBar";
import { ContactsPage } from "./features/contacts/ContactsPage";
import { DashboardPage } from "./features/dashboard/DashboardPage";
import { DealsPage } from "./features/deals/DealsPage";
import { OrganizationsPage } from "./features/organizations/OrganizationsPage";
import { PipelinePage } from "./features/pipeline/PipelinePage";
import { ContactPage } from "./features/records/ContactPage";
import { DealPage } from "./features/records/DealPage";
import { OrganizationPage } from "./features/records/OrganizationPage";

function Placeholder({ title }: { title: string }) {
  return <PageTitle title={title} />;
}

export function AppRoutes() {
  return (
    <div className="wrap">
      <TopBar />
      <main>
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/organizations" element={<OrganizationsPage />} />
          <Route path="/organizations/:id" element={<OrganizationPage />} />
          <Route path="/contacts" element={<ContactsPage />} />
          <Route path="/contacts/:id" element={<ContactPage />} />
          <Route path="/deals" element={<DealsPage />} />
          <Route path="/deals/:id" element={<DealPage />} />
          <Route path="/pipeline" element={<PipelinePage />} />
          <Route path="*" element={<Placeholder title="Page not found" />} />
        </Routes>
      </main>
    </div>
  );
}
