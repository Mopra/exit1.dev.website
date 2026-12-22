import type { MonitorIndexEntry } from "@/lib/publicMonitors";
import { packRow } from "./directoryRows";
import { StatusDirectoryClient } from "./StatusDirectoryClient";

/**
 * The searchable grid of monitors. Every card is in the server HTML as a plain
 * link. With `live`, it leads with the current counts and outages and keeps
 * them, and the cards, up to date from the runners' feed.
 */
export function StatusDirectory({
  monitors,
  showControls = true,
  live = false,
}: {
  monitors: (MonitorIndexEntry & { statusChangedAt?: number | null })[];
  showControls?: boolean;
  live?: boolean;
}) {
  return <StatusDirectoryClient packed={monitors.map(packRow)} showControls={showControls} live={live} />;
}
