import { Outlet } from "react-router-dom";

import { NavBar } from "./NavBar";

/** The only place with page colours: children inherit them. */
export function Layout() {
  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#060a09] font-sans text-slate-200 antialiased">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-[radial-gradient(60%_100%_at_50%_0%,rgba(16,185,129,0.13),transparent_70%)]" />
      <div className="relative flex min-h-screen flex-col">
        <NavBar />
        <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
          <Outlet />
        </main>
        <footer className="mx-auto w-full max-w-6xl px-4 pb-6 text-[10px] uppercase tracking-[0.22em] text-slate-700 sm:px-6 lg:px-8">
          Poker analysis · local data
        </footer>
      </div>
    </div>
  );
}
