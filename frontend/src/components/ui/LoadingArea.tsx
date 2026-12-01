import type { ReactNode } from "react";

import { Spinner } from "./Spinner";

/** Keeps the last content in place while a request runs: it greys out, loader on top. */
export function LoadingArea({
  loading,
  children,
}: {
  loading: boolean;
  children: ReactNode;
}) {
  // Nothing shown yet: the loader takes the space of the content to come.
  if (!children) return loading ? <Spinner /> : null;
  return (
    <div className="relative">
      <div
        className={`transition-opacity ${
          loading ? "pointer-events-none opacity-30 grayscale" : ""
        }`}
      >
        {children}
      </div>
      {loading && (
        <div className="absolute inset-0 grid place-items-center">
          <Spinner />
        </div>
      )}
    </div>
  );
}
