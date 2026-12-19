import { useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { AdminDashboardPage } from "@/pages/AdminDashboardPage";
import { InvoiceRegisterPage } from "@/pages/InvoiceRegisterPage";
import { OverviewPage } from "@/pages/OverviewPage";
import { SubmitInvoicePage } from "@/pages/SubmitInvoicePage";
import type { NavigationRoute } from "@/types/invoice";

export function App() {
  const [activeRoute, setActiveRoute] = useState<NavigationRoute>("overview");

  const renderPage = () => {
    switch (activeRoute) {
      case "overview":
        return <OverviewPage onNavigate={setActiveRoute} />;
      case "submit-invoice":
        return <SubmitInvoicePage onNavigate={setActiveRoute} />;
      case "invoice-register":
        return <InvoiceRegisterPage />;
      case "admin-dashboard":
        return <AdminDashboardPage />;
    }
  };

  return (
    <AppShell activeRoute={activeRoute} onNavigate={setActiveRoute}>
      {renderPage()}
    </AppShell>
  );
}

export default App;
