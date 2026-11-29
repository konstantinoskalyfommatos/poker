"""Constants to-be-imported within the project."""

import os
from zoneinfo import ZoneInfo


# Timezone used only for displaying log times; hand history timestamps have
# their own timezones (see each site parser's SERVER_TIMEZONE).
LOG_TIMEZONE = ZoneInfo(os.getenv("LOG_TIMEZONE", "UTC"))


# Logs live next to the hand histories, on the mounted /storage volume.
LOGS_FILEPATH: str = "/storage/logs/app.log"
SAVE_LOGS: bool = os.getenv("SAVE_LOGS", "0").strip() == "1"


# One hero nickname per site, set as HERO_<SITE> env vars, e.g. HERO_POKERSTARS
SITE_TO_HERO_MAP: dict[str, str] = {
    key.removeprefix("HERO_").lower(): value
    for key, value in os.environ.items()
    if key.startswith("HERO_") and value
}
