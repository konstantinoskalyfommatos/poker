/** Canonical URL of a player: the site and name identify them. */
export function playerPath(site: string, name: string): string {
  return `/players/${encodeURIComponent(site)}/${encodeURIComponent(name)}`;
}
