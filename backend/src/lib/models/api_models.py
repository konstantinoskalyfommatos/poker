"""Request and response models of the HTTP API."""

from datetime import datetime

from pydantic import BaseModel


class StatsFilter(BaseModel):
    """Narrow down which hands a query looks at."""

    site: str | None = None
    date_from: datetime | None = None
    date_to: datetime | None = None
    big_blind: float | None = None
    table_size: int | None = None
    game_type: str | None = None


class StatValue(BaseModel):
    """A percentage stat and how many chances the player had to perform it."""

    value: float | None
    opportunities: int


class PlayerStats(BaseModel):
    """Preflop, postflop and showdown numbers of one player."""

    hands: int
    vpip: StatValue
    pfr: StatValue
    three_bet: StatValue
    fold_to_three_bet: StatValue
    steal: StatValue
    limp: StatValue
    cbet_flop: StatValue
    fold_to_cbet_flop: StatValue
    went_to_showdown: StatValue
    won_at_showdown: StatValue
    aggression_factor: float | None
    average_bet_bb: float | None


class PositionStats(BaseModel):
    """A player's numbers from one seat position."""

    position: str
    hands: int
    net_bb: float
    vpip: StatValue
    pfr: StatValue
    three_bet: StatValue


class StreetStats(BaseModel):
    """What a player did on one street."""

    street: str
    hands: int
    bets: int
    raises: int
    calls: int
    folds: int
    checks: int
    average_bet_bb: float | None


class TimeseriesPoint(BaseModel):
    """One period of a player's history."""

    period: str
    hands: int
    net: float
    net_bb_per_100: float


class SiteSummary(BaseModel):
    """A site found in the database."""

    site_name: str
    hands: int
    players: int
    first_hand: datetime
    last_hand: datetime


class PlayerSummary(BaseModel):
    """A player and their overall result."""

    player_id: int
    site_name: str
    name: str
    hands: int
    first_hand: datetime
    last_hand: datetime
    net: float
    net_bb: float
    net_bb_per_100: float


class HandSummary(BaseModel):
    """A hand as it appears in a list."""

    site_name: str
    game_number: str
    start_date_utc: datetime
    table_name: str
    table_size: int
    game_type: str
    small_blind_amount: float
    big_blind_amount: float
    tournament: bool
    players: int
    pot: float


class PlayerHand(HandSummary):
    """A hand together with what one player did and won in it."""

    position: str
    net: float
    net_bb: float


class ShowdownHand(BaseModel):
    """A hand where the player's cards were revealed."""

    game_number: str
    start_date_utc: datetime
    position: str
    cards: str
    net_bb: float
    won: bool


class PreflopGridCell(BaseModel):
    """One cell of the 13x13 starting hand grid."""

    cell: str
    hands: int
    net_bb: float
    net_bb_per_100: float


class Results(BaseModel):
    """Overall profit of a player, with the error bar of the sample."""

    hands: int
    net: float
    net_bb: float
    net_bb_per_100: float
    confidence_low: float | None
    confidence_high: float | None


class Session(BaseModel):
    """Hands played in one sitting."""

    start_date_utc: datetime
    end_date_utc: datetime
    hands: int
    net: float
    net_bb_per_100: float


class GraphPoint(BaseModel):
    """A point of the cumulative profit curve."""

    start_date_utc: datetime
    net: float
    cumulative_net: float


class LeakRow(BaseModel):
    """One group of hands that made or lost money."""

    label: str
    hands: int
    net: float
    net_bb: float
    net_bb_per_100: float


class Leaks(BaseModel):
    """Where a player's money goes, grouped two ways."""

    by_position: list[LeakRow]
    by_stakes: list[LeakRow]


class Matchup(BaseModel):
    """How one player plays when another one is at the table."""

    hands: int
    hero_net: float
    hero_net_bb: float
    villain: PlayerStats
