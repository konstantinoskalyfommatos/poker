import { Link, NavLink } from "react-router-dom";

const LINKS = [
  { to: "/", label: "Dashboard" },
  { to: "/hands", label: "Hands" },
  { to: "/players", label: "Players" },
  { to: "/hero", label: "Hero" },
];

export function NavBar() {
  return (
    <nav className="sticky top-0 z-20 border-b border-white/[0.06] bg-[#060a09]/80 backdrop-blur-xl">
      <div className="mx-auto flex w-full max-w-6xl items-center gap-3 px-4 py-3 sm:gap-6 sm:px-6 lg:px-8">
        <Link to="/" className="flex shrink-0 items-center gap-2.5">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-emerald-400/10 text-base text-emerald-300 ring-1 ring-emerald-400/20">
            ♠
          </span>
          <span className="hidden font-serif text-xl tracking-tight text-slate-100 sm:inline">
            Poker<span className="text-emerald-400">.</span>
          </span>
        </Link>
        <div className="flex flex-1 items-center gap-0.5 text-[13px] sm:gap-1 sm:text-sm">
          {LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end
              className={({ isActive }) =>
                `rounded-full px-2.5 py-1.5 transition-colors sm:px-3 ${
                  isActive
                    ? "bg-white/[0.07] text-slate-100"
                    : "text-slate-400 hover:bg-white/[0.03] hover:text-slate-200"
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </div>
        <span className="hidden text-[10px] uppercase tracking-[0.22em] text-slate-600 sm:block">
          hand analysis
        </span>
      </div>
    </nav>
  );
}
