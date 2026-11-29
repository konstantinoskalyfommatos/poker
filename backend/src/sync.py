"""Import every site's hand history files into the database."""

from pathlib import Path

from lib.config import SITE_TO_HERO_MAP
from lib.hand_parsers import SITE_TO_PARSER_MAP
from lib.hand_parsers.parent_hand_parser import ParentHandParser
from lib.logger import Logger
from lib.sqlite_helper import SQLiteHelper

STORAGE_ROOT = Path("/storage")

LOGGER = Logger(__name__)


def get_site_files(site: str) -> list[Path]:
    """Return every file under a site's storage folder."""
    return sorted(path for path in (STORAGE_ROOT / site).rglob("*") if path.is_file())


def sync_site(
    site: str,
    parser: ParentHandParser,
    db_helper: SQLiteHelper,
) -> None:
    """Import a site's new and changed files."""
    new_files = changed_files = unchanged_files = 0
    for filepath in get_site_files(site):
        state = db_helper.get_file_state(filepath.name, filepath.stat().st_size)
        if state == "unchanged":
            unchanged_files += 1
            continue

        parsed = parser.parse_file(filepath=filepath)
        db_helper.import_file(
            hand_histories=parsed.hand_histories,
            text=parsed.text,
            file_size=parsed.filesize,
            filename=parsed.filename,
        )
        if state == "new":
            new_files += 1
        else:
            changed_files += 1

    total_files = new_files + changed_files + unchanged_files
    LOGGER.info(
        f"{site}: {total_files} files found - "
        f"{new_files} new, {changed_files} changed, "
        f"{unchanged_files} unchanged (skipped)"
    )
    return


def main() -> None:
    """Sync every configured site into the database."""
    for site, hero in SITE_TO_HERO_MAP.items():
        sync_site(
            site=site, 
            parser=SITE_TO_PARSER_MAP[site](hero=hero), 
            db_helper=SQLiteHelper()
        )
    LOGGER.info("Sync done.")


if __name__ == "__main__":
    main()
