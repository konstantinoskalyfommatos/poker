import { Route, Routes } from "react-router-dom";

import { Layout } from "./components/layout/Layout";
import { DashboardPage } from "./pages/DashboardPage";
import { HandsPage } from "./pages/HandsPage";
import { HeroPage } from "./pages/HeroPage";
import { PlayerPage } from "./pages/PlayerPage";
import { PlayersPage } from "./pages/PlayersPage";

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/hands" element={<HandsPage />} />
        <Route path="/players" element={<PlayersPage />} />
        <Route path="/players/:site/:name" element={<PlayerPage />} />
        <Route path="/hero" element={<HeroPage />} />
        <Route path="/hero/:site" element={<HeroPage />} />
        <Route
          path="*"
          element={
            <div className="py-20 text-center text-sm text-slate-500">
              Page not found.
            </div>
          }
        />
      </Route>
    </Routes>
  );
}
