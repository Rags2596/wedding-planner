import { Route, Routes } from "react-router-dom";
import { TopNav } from "./components/TopNav";
import { TweaksPanel } from "./components/TweaksPanel";
import { useWedding } from "./hooks/useWedding";
import { OnboardingPage } from "./pages/OnboardingPage";
import { OverviewPage } from "./pages/OverviewPage";
import { VenuesPage } from "./pages/VenuesPage";
import { BudgetPage } from "./pages/BudgetPage";
import { VendorsPage } from "./pages/VendorsPage";
import { TodosPage } from "./pages/TodosPage";
import { InspirationPage } from "./pages/InspirationPage";
import { SeatingPage } from "./pages/SeatingPage";
import { GuestsPage } from "./pages/GuestsPage";
import { MenuPage } from "./pages/MenuPage";
import { PlaylistPage } from "./pages/PlaylistPage";
import { GiftsPage } from "./pages/GiftsPage";
import { SettingsPage } from "./pages/SettingsPage";

export function App() {
  const { onboarded } = useWedding();

  if (!onboarded) {
    return <OnboardingPage />;
  }

  return (
    <div className="app">
      <TopNav />
      <main className="main">
        <Routes>
          <Route path="/" element={<OverviewPage />} />
          <Route path="/venues" element={<VenuesPage />} />
          <Route path="/budget" element={<BudgetPage />} />
          <Route path="/vendors" element={<VendorsPage />} />
          <Route path="/todos" element={<TodosPage />} />
          <Route path="/inspiration" element={<InspirationPage />} />
          <Route path="/seating" element={<SeatingPage />} />
          <Route path="/guests" element={<GuestsPage />} />
          <Route path="/menu" element={<MenuPage />} />
          <Route path="/playlist" element={<PlaylistPage />} />
          <Route path="/gifts" element={<GiftsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<OverviewPage />} />
        </Routes>
      </main>
      <TweaksPanel />
    </div>
  );
}
