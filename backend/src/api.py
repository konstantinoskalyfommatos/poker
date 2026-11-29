"""HTTP API for analysing hands, players and results."""

from collections.abc import AsyncGenerator, Iterator
from contextlib import asynccontextmanager
from typing import Annotated

import uvicorn
from fastapi import Depends, FastAPI, HTTPException, Query

from lib.models.api_models import (
    GraphPoint,
    HandSummary,
    Leaks,
    Matchup,
    PlayerHand,
    PlayerStats,
    PlayerSummary,
    PositionStats,
    PreflopGridCell,
    Results,
    Session,
    ShowdownHand,
    SiteSummary,
    StatsFilter,
    StreetStats,
    TimeseriesPoint,
)
from lib.config import SITE_TO_HERO_MAP
from lib.logger import Logger
from lib.models.parse_models import Hand
from lib.sqlite_helper import SQLiteHelper
from sync import main as sync_main

LOGGER = Logger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncGenerator[None]:
    """Create the tables and the analysis views before serving."""
    SQLiteHelper().conn.close()
    yield


app = FastAPI(title="Poker analysis API", lifespan=lifespan)


def get_database() -> Iterator[SQLiteHelper]:
    """Open a database connection for the length of one request."""
    database = SQLiteHelper(create_schema=False)
    try:
        yield database
    finally:
        database.conn.close()


Database = Annotated[SQLiteHelper, Depends(get_database)]
Filters = Annotated[StatsFilter, Query()]


def get_player_or_404(database: SQLiteHelper, player_id: int) -> PlayerSummary:
    """Return a player or stop with a 404."""
    player = database.get_player(player_id)
    if player is None:
        raise HTTPException(status_code=404, detail=f"No player {player_id}.")
    return player


def get_hero_or_404(database: SQLiteHelper, site: str) -> PlayerSummary:
    """Return the hero of a site, using the HERO_<SITE> environment variables."""
    hero_name = SITE_TO_HERO_MAP.get(site.lower())
    if hero_name is None:
        raise HTTPException(
            status_code=404,
            detail=f"No hero configured for '{site}'. Set HERO_{site.upper()}.",
        )
    player_id = database.find_player_id(site, hero_name)
    if player_id is None:
        raise HTTPException(
            status_code=404, detail=f"No hands found for '{hero_name}' on '{site}'."
        )
    return get_player_or_404(database, player_id)


# ----- META -----


@app.get("/health")
def get_health(database: Database) -> dict[str, int]:
    """Report how many hands the database holds."""
    return {"hands": database.count_hands()}


@app.post("/sync")
def run_sync() -> dict[str, str]:
    """Import new and changed hand history files."""
    LOGGER.info("Sync requested through the API.")
    sync_main()
    return {"status": "done"}


@app.get("/sites")
def get_sites(database: Database) -> list[SiteSummary]:
    """List the sites in the database."""
    return database.get_sites()


# ----- HANDS -----


@app.get("/hands")
def get_hands(
    database: Database,
    filters: Filters,
    limit: Annotated[int, Query(ge=1, le=500)] = 50,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> list[HandSummary]:
    """List hands, newest first."""
    return database.get_hands(filters, limit=limit, offset=offset)


@app.get("/hands/{site_name}/{game_number}")
def get_hand(database: Database, site_name: str, game_number: str) -> Hand:
    """Return one hand as an Open Hand History document."""
    hand = database.get_hand(site_name, game_number)
    if hand is None:
        raise HTTPException(status_code=404, detail="No such hand.")
    return hand


# ----- PLAYERS -----


@app.get("/players")
def get_players(
    database: Database,
    filters: Filters,
    search: str | None = None,
    min_hands: Annotated[int, Query(ge=1)] = 1,
    limit: Annotated[int, Query(ge=1, le=500)] = 50,
) -> list[PlayerSummary]:
    """Search players, most played first."""
    return database.get_players(
        filters, search=search, min_hands=min_hands, limit=limit
    )


@app.get("/players/{player_id}")
def get_player(database: Database, player_id: int) -> PlayerSummary:
    """Return one player and their overall result."""
    return get_player_or_404(database, player_id)


@app.get("/players/{player_id}/stats")
def get_player_stats(
    database: Database, player_id: int, filters: Filters
) -> PlayerStats:
    """Return the preflop, postflop and showdown stats of one player."""
    get_player_or_404(database, player_id)
    return database.get_player_stats(player_id, filters)


@app.get("/players/{player_id}/stats/position")
def get_position_stats(
    database: Database, player_id: int, filters: Filters
) -> list[PositionStats]:
    """Return one player's stats split by position."""
    get_player_or_404(database, player_id)
    return database.get_position_stats(player_id, filters)


@app.get("/players/{player_id}/stats/street")
def get_street_stats(
    database: Database, player_id: int, filters: Filters
) -> list[StreetStats]:
    """Return what one player did on each street."""
    get_player_or_404(database, player_id)
    return database.get_street_stats(player_id, filters)


@app.get("/players/{player_id}/stats/timeseries")
def get_timeseries(
    database: Database,
    player_id: int,
    filters: Filters,
    bucket: Annotated[str, Query(pattern="^(day|week|month)$")] = "day",
) -> list[TimeseriesPoint]:
    """Return a player's results per day, week or month."""
    get_player_or_404(database, player_id)
    return database.get_timeseries(player_id, filters, bucket=bucket)


@app.get("/players/{player_id}/hands")
def get_player_hands(
    database: Database,
    player_id: int,
    filters: Filters,
    result: Annotated[str | None, Query(pattern="^(won|lost)$")] = None,
    limit: Annotated[int, Query(ge=1, le=500)] = 50,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> list[PlayerHand]:
    """Return the hands a player played, with what they won in each."""
    get_player_or_404(database, player_id)
    return database.get_player_hands(
        player_id, filters, result=result, limit=limit, offset=offset
    )


@app.get("/players/{player_id}/showdowns")
def get_showdowns(
    database: Database,
    player_id: int,
    filters: Filters,
    limit: Annotated[int, Query(ge=1, le=500)] = 50,
) -> list[ShowdownHand]:
    """Return the hands a player reached showdown in, with their cards."""
    get_player_or_404(database, player_id)
    return database.get_showdowns(player_id, filters, limit=limit)


@app.get("/players/{player_id}/preflop-grid")
def get_preflop_grid(
    database: Database, player_id: int, filters: Filters
) -> list[PreflopGridCell]:
    """Return the 13x13 starting hand grid of a player."""
    get_player_or_404(database, player_id)
    return database.get_preflop_grid(player_id, filters)


@app.get("/players/{player_id}/vs/{villain_id}")
def get_matchup(
    database: Database, player_id: int, villain_id: int, filters: Filters
) -> Matchup:
    """Return how a villain plays in the hands a player also played."""
    get_player_or_404(database, player_id)
    get_player_or_404(database, villain_id)
    return database.get_matchup(player_id, villain_id, filters)


# ----- HERO -----


@app.get("/hero/{site}/results")
def get_hero_results(database: Database, site: str, filters: Filters) -> Results:
    """Return the hero's profit with the error bar of the sample."""
    hero = get_hero_or_404(database, site)
    return database.get_results(hero.player_id, filters)


@app.get("/hero/{site}/sessions")
def get_hero_sessions(
    database: Database,
    site: str,
    filters: Filters,
    gap_minutes: Annotated[int, Query(ge=1)] = 30,
) -> list[Session]:
    """Return the hero's results split into sittings."""
    hero = get_hero_or_404(database, site)
    return database.get_sessions(
        hero.player_id, filters, gap_minutes=gap_minutes
    )


@app.get("/hero/{site}/graph")
def get_hero_graph(
    database: Database,
    site: str,
    filters: Filters,
    limit: Annotated[int, Query(ge=1, le=100000)] = 5000,
) -> list[GraphPoint]:
    """Return the hero's cumulative profit curve."""
    hero = get_hero_or_404(database, site)
    return database.get_graph(hero.player_id, filters, limit=limit)


@app.get("/hero/{site}/leaks")
def get_hero_leaks(database: Database, site: str, filters: Filters) -> Leaks:
    """Return where the hero's money goes, by position and by stakes."""
    hero = get_hero_or_404(database, site)
    return database.get_leaks(hero.player_id, filters)


if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
