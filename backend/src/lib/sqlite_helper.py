"""SQLite storage for parsed hand histories, and the reads behind the API."""

import json
import math
from dataclasses import dataclass
from datetime import datetime
from typing import Literal

import pysqlite3 as sqlite3

from lib.models.api_models import (
    GraphPoint,
    HandSummary,
    LeakRow,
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
    StatValue,
    StatsFilter,
    StreetStats,
    TimeseriesPoint,
)
from lib.models.parse_models import (
    Action,
    BetLimit,
    Card,
    Hand,
    HandHistory,
    Player,
    PlayerWin,
    Pot,
    Round,
)


class SQLiteHelper:
    """Own the poker database connection and its schema."""

    # ----- SCHEMA -----

    DB_PATH = "/storage/poker.sqlite"

    SCHEMA = """
        CREATE TABLE IF NOT EXISTS players (
            id         INTEGER PRIMARY KEY,
            site_name  TEXT NOT NULL,
            name       TEXT NOT NULL,
            updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            UNIQUE (site_name, name)
        );

        CREATE TABLE IF NOT EXISTS hands (
            id                 INTEGER PRIMARY KEY,
            site_name          TEXT NOT NULL,
            network_name       TEXT NOT NULL,
            internal_version   TEXT NOT NULL,
            game_number        TEXT NOT NULL,
            start_date_utc     TEXT NOT NULL,
            table_name         TEXT NOT NULL,
            table_size         INTEGER NOT NULL,
            game_type          TEXT NOT NULL,
            bet_type           TEXT NOT NULL,
            bet_cap            REAL NOT NULL DEFAULT 0,
            currency           TEXT NOT NULL,
            dealer_seat        INTEGER NOT NULL,
            small_blind_amount REAL NOT NULL,
            big_blind_amount   REAL NOT NULL,
            ante_amount        REAL NOT NULL DEFAULT 0,
            tournament         INTEGER NOT NULL DEFAULT 0,
            spec_version       TEXT NOT NULL,
            hero_player_id     INTEGER,
            flags              TEXT NOT NULL DEFAULT '[]',
            updated_at         TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            UNIQUE (site_name, game_number)
        );

        CREATE TABLE IF NOT EXISTS hand_players (
            id             INTEGER PRIMARY KEY,
            hand_id        INTEGER NOT NULL REFERENCES hands(id) ON DELETE CASCADE,
            ohh_player_id  INTEGER NOT NULL,
            player_id      INTEGER NOT NULL REFERENCES players(id),
            seat           INTEGER NOT NULL,
            starting_stack REAL NOT NULL,
            display        TEXT,
            player_bounty  REAL NOT NULL DEFAULT 0,
            is_sitting_out INTEGER NOT NULL DEFAULT 0,
            updated_at     TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            UNIQUE (hand_id, ohh_player_id)
        );

        CREATE TABLE IF NOT EXISTS rounds (
            id           INTEGER PRIMARY KEY,
            hand_id      INTEGER NOT NULL REFERENCES hands(id) ON DELETE CASCADE,
            ohh_round_id INTEGER NOT NULL,
            street       TEXT NOT NULL,
            cards        TEXT NOT NULL DEFAULT '',
            updated_at   TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            UNIQUE (hand_id, ohh_round_id)
        );

        CREATE TABLE IF NOT EXISTS actions (
            id             INTEGER PRIMARY KEY,
            round_id       INTEGER NOT NULL REFERENCES rounds(id) ON DELETE CASCADE,
            action_number  INTEGER NOT NULL,
            hand_player_id INTEGER NOT NULL
                REFERENCES hand_players(id) ON DELETE CASCADE,
            action         TEXT NOT NULL,
            amount         REAL NOT NULL DEFAULT 0,
            is_allin       INTEGER NOT NULL DEFAULT 0,
            description    TEXT,
            cards          TEXT NOT NULL DEFAULT '',
            updated_at     TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            UNIQUE (round_id, action_number)
        );

        CREATE TABLE IF NOT EXISTS pots (
            id         INTEGER PRIMARY KEY,
            hand_id    INTEGER NOT NULL REFERENCES hands(id) ON DELETE CASCADE,
            number     INTEGER NOT NULL,
            amount     REAL NOT NULL,
            rake       REAL NOT NULL DEFAULT 0,
            jackpot    REAL NOT NULL DEFAULT 0,
            updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            UNIQUE (hand_id, number)
        );

        CREATE TABLE IF NOT EXISTS player_wins (
            id               INTEGER PRIMARY KEY,
            pot_id           INTEGER NOT NULL REFERENCES pots(id) ON DELETE CASCADE,
            hand_player_id   INTEGER NOT NULL
                REFERENCES hand_players(id) ON DELETE CASCADE,
            win_amount       REAL NOT NULL,
            cashout_amount   REAL,
            cashout_fee      REAL,
            bonus_amount     REAL,
            contributed_rake REAL,
            updated_at       TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            UNIQUE (pot_id, hand_player_id)
        );

        CREATE TABLE IF NOT EXISTS source_files (
            filename   TEXT PRIMARY KEY,
            bytes      INTEGER NOT NULL,
            text       TEXT,
            updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        );

        CREATE INDEX IF NOT EXISTS idx_hands_start_date    ON hands(start_date_utc);
        CREATE INDEX IF NOT EXISTS idx_hand_players_player ON hand_players(player_id);
        CREATE INDEX IF NOT EXISTS idx_actions_player      ON actions(hand_player_id);
        CREATE INDEX IF NOT EXISTS idx_actions_action      ON actions(action);
        CREATE INDEX IF NOT EXISTS idx_player_wins_player
            ON player_wins(hand_player_id);
    """

    STREETS_VIEW = """
    DROP VIEW IF EXISTS hand_player_streets;
    CREATE VIEW hand_player_streets AS
    WITH action_flags AS (
        SELECT
            r.hand_id,
            r.ohh_round_id AS street_no,
            r.street,
            a.hand_player_id,
            a.action_number,
            a.action,
            a.amount,
            MAX(CASE WHEN a.action = 'Raise' THEN a.action_number END)
                OVER (PARTITION BY a.hand_player_id, r.ohh_round_id) AS last_raise_no,
            MAX(CASE WHEN a.action = 'Raise' THEN a.amount END)
                OVER (PARTITION BY a.hand_player_id, r.ohh_round_id) AS last_raise_amount
        FROM actions a
        JOIN rounds r ON r.id = a.round_id
    ),
    -- A raise records the total it raises to, so it replaces what was paid before
    -- it on the same street instead of adding to it.
    street_totals AS (
        SELECT
            hand_id,
            street_no,
            hand_player_id,
            COALESCE(MAX(last_raise_amount), 0) + COALESCE(SUM(
                CASE WHEN (action LIKE 'Post%' OR action IN ('Bet', 'Call'))
                       AND (last_raise_no IS NULL OR action_number > last_raise_no)
                     THEN amount ELSE 0 END), 0) AS total
        FROM action_flags
        GROUP BY hand_id, street_no, hand_player_id
    ),
    ranked AS (
        SELECT
            hand_id,
            street_no,
            hand_player_id,
            total,
            ROW_NUMBER() OVER (
                PARTITION BY hand_id, street_no ORDER BY total DESC
            ) AS rank
        FROM street_totals
    ),
    matched AS (
        SELECT hand_id, street_no, total FROM ranked WHERE rank = 2
    ),
    -- Whatever the biggest contributor put in above the second biggest came back
    -- to them as an uncalled bet, so it never joined the pot.
    capped AS (
        SELECT
            r.hand_id,
            r.street_no,
            r.hand_player_id,
            MIN(r.total, COALESCE(m.total, 0.0)) AS invested
        FROM ranked r
        LEFT JOIN matched m
            ON m.hand_id = r.hand_id AND m.street_no = r.street_no
    )
    SELECT
        f.hand_id,
        f.street_no,
        f.street,
        f.hand_player_id,
        SUM(CASE WHEN f.action = 'Bet' THEN 1 ELSE 0 END) AS bets,
        SUM(CASE WHEN f.action = 'Raise' THEN 1 ELSE 0 END) AS raises,
        SUM(CASE WHEN f.action = 'Call' THEN 1 ELSE 0 END) AS calls,
        SUM(CASE WHEN f.action = 'Fold' THEN 1 ELSE 0 END) AS folds,
        SUM(CASE WHEN f.action = 'Check' THEN 1 ELSE 0 END) AS checks,
        SUM(CASE WHEN f.action = 'Bet' THEN f.amount ELSE 0 END) AS bet_amount,
        SUM(CASE WHEN f.action = 'Shows Cards' THEN 1 ELSE 0 END) AS shows,
        COALESCE(MAX(k.invested), 0) AS invested
    FROM action_flags f
    LEFT JOIN capped k
        ON k.hand_id = f.hand_id
       AND k.street_no = f.street_no
       AND k.hand_player_id = f.hand_player_id
    GROUP BY f.hand_id, f.street_no, f.street, f.hand_player_id;
    """

    PLAYER_STATS_VIEW = """
    DROP VIEW IF EXISTS hand_player_stats;
    CREATE VIEW hand_player_stats AS
    WITH seated AS (
        SELECT
            hp.id AS hand_player_id,
            hp.hand_id,
            hp.player_id,
            hp.ohh_player_id,
            hp.seat,
            h.dealer_seat,
            h.hero_player_id,
            h.site_name,
            h.start_date_utc,
            h.big_blind_amount,
            h.table_size,
            h.game_type,
            h.tournament
        FROM hand_players hp
        JOIN hands h ON h.id = hp.hand_id
        WHERE hp.is_sitting_out = 0
    ),
    active AS (
        SELECT hand_id, COUNT(*) AS player_count FROM seated GROUP BY hand_id
    ),
    -- A position is a seat's distance from the button, not its seat number.
    positioned AS (
        SELECT
            s.*,
            a.player_count,
            ROW_NUMBER() OVER (
                PARTITION BY s.hand_id
                ORDER BY (s.seat - s.dealer_seat + 100) % 100
            ) AS seat_rank
        FROM seated s
        JOIN active a ON a.hand_id = s.hand_id
    ),
    with_position AS (
        SELECT
            p.*,
            CASE
                WHEN p.player_count = 2 AND p.seat_rank = 1 THEN 'BTN'
                WHEN p.player_count = 2 THEN 'BB'
                WHEN p.seat_rank = 1 THEN 'SB'
                WHEN p.seat_rank = 2 THEN 'BB'
                WHEN p.seat_rank = p.player_count THEN 'BTN'
                WHEN p.seat_rank = p.player_count - 1 THEN 'CO'
                WHEN p.seat_rank = p.player_count - 2 THEN 'HJ'
                WHEN p.player_count >= 7 AND p.seat_rank = p.player_count - 3 THEN 'MP'
                WHEN p.seat_rank = 3 THEN 'UTG'
                ELSE 'UTG+' || (p.seat_rank - 3)
            END AS position
        FROM positioned p
    ),
    -- Running counts of what happened earlier on the street, for the
    -- "first in", "facing a raise" and "facing a bet" style stats.
    preflop AS (
        SELECT
            r.hand_id,
            a.hand_player_id,
            a.action,
            SUM(CASE WHEN a.action = 'Raise' THEN 1 ELSE 0 END) OVER w AS raises_before,
            SUM(CASE WHEN a.action IN ('Bet', 'Call', 'Raise') THEN 1 ELSE 0 END) OVER w
                AS voluntary_before
        FROM actions a
        JOIN rounds r ON r.id = a.round_id
        WHERE r.ohh_round_id = 0
        WINDOW w AS (
            PARTITION BY r.hand_id ORDER BY a.action_number
            ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING
        )
    ),
    preflop_flags AS (
        SELECT
            hand_id,
            hand_player_id,
            MAX(CASE WHEN action IN ('Bet', 'Call', 'Raise') THEN 1 ELSE 0 END) AS vpip,
            MAX(CASE WHEN action = 'Raise' THEN 1 ELSE 0 END) AS pfr,
            MAX(CASE WHEN action = 'Raise' AND raises_before >= 1 THEN 1 ELSE 0 END)
                AS three_bet,
            MAX(CASE WHEN raises_before >= 1 THEN 1 ELSE 0 END) AS three_bet_opportunity,
            MAX(CASE WHEN action = 'Fold' AND raises_before >= 2 THEN 1 ELSE 0 END)
                AS fold_to_three_bet,
            MAX(CASE WHEN raises_before >= 2 THEN 1 ELSE 0 END)
                AS fold_to_three_bet_opportunity,
            MAX(CASE WHEN action = 'Raise' AND voluntary_before = 0 THEN 1 ELSE 0 END)
                AS raise_first_in,
            MAX(CASE WHEN voluntary_before = 0 THEN 1 ELSE 0 END)
                AS raise_first_in_opportunity,
            MAX(CASE WHEN action = 'Call' AND raises_before = 0 THEN 1 ELSE 0 END) AS limp
        FROM preflop
        GROUP BY hand_id, hand_player_id
    ),
    flop AS (
        SELECT
            r.hand_id,
            a.hand_player_id,
            a.action,
            SUM(CASE WHEN a.action = 'Bet' THEN 1 ELSE 0 END) OVER w AS bets_before
        FROM actions a
        JOIN rounds r ON r.id = a.round_id
        WHERE r.ohh_round_id = 1
        WINDOW w AS (
            PARTITION BY r.hand_id ORDER BY a.action_number
            ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING
        )
    ),
    flop_flags AS (
        SELECT
            hand_id,
            hand_player_id,
            MAX(CASE WHEN action = 'Fold' AND bets_before >= 1 THEN 1 ELSE 0 END)
                AS fold_to_cbet,
            MAX(CASE WHEN bets_before >= 1 THEN 1 ELSE 0 END) AS faced_cbet
        FROM flop
        GROUP BY hand_id, hand_player_id
    ),
    -- The last player to raise before the flop is the one who can continuation bet.
    last_preflop_raiser AS (
        SELECT hand_id, hand_player_id FROM (
            SELECT
                r.hand_id,
                a.hand_player_id,
                ROW_NUMBER() OVER (
                    PARTITION BY r.hand_id ORDER BY a.action_number DESC
                ) AS rank
            FROM actions a
            JOIN rounds r ON r.id = a.round_id
            WHERE r.ohh_round_id = 0 AND a.action = 'Raise'
        )
        WHERE rank = 1
    ),
    streets AS (
        SELECT
            hand_id,
            hand_player_id,
            SUM(invested) AS invested,
            SUM(CASE WHEN street_no >= 1 THEN bets ELSE 0 END) AS postflop_bets,
            SUM(CASE WHEN street_no >= 1 THEN raises ELSE 0 END) AS postflop_raises,
            SUM(CASE WHEN street_no >= 1 THEN calls ELSE 0 END) AS postflop_calls,
            SUM(CASE WHEN street_no >= 1 THEN bet_amount ELSE 0 END) AS postflop_bet_amount,
            SUM(CASE WHEN street_no = 1 THEN bets ELSE 0 END) AS flop_bets,
            MAX(CASE WHEN street_no >= 1 THEN 1 ELSE 0 END) AS saw_flop,
            MAX(CASE WHEN street = 'Showdown' THEN 1 ELSE 0 END) AS went_to_showdown
        FROM hand_player_streets
        GROUP BY hand_id, hand_player_id
    ),
    winnings AS (
        SELECT hand_player_id, SUM(win_amount) AS won
        FROM player_wins
        GROUP BY hand_player_id
    )
    SELECT
        p.hand_id,
        p.hand_player_id,
        p.player_id,
        p.site_name,
        p.start_date_utc,
        p.big_blind_amount,
        p.table_size,
        p.game_type,
        p.tournament,
        p.position,
        CASE WHEN p.ohh_player_id = p.hero_player_id THEN 1 ELSE 0 END AS is_hero,
        COALESCE(s.invested, 0) AS invested,
        COALESCE(w.won, 0) AS won,
        COALESCE(w.won, 0) - COALESCE(s.invested, 0) AS net,
        (COALESCE(w.won, 0) - COALESCE(s.invested, 0)) / p.big_blind_amount AS net_bb,
        COALESCE(f.vpip, 0) AS vpip,
        COALESCE(f.pfr, 0) AS pfr,
        COALESCE(f.three_bet, 0) AS three_bet,
        COALESCE(f.three_bet_opportunity, 0) AS three_bet_opportunity,
        COALESCE(f.fold_to_three_bet, 0) AS fold_to_three_bet,
        COALESCE(f.fold_to_three_bet_opportunity, 0) AS fold_to_three_bet_opportunity,
        CASE WHEN p.position IN ('CO', 'BTN', 'SB') THEN COALESCE(f.raise_first_in, 0)
             ELSE 0 END AS steal,
        CASE WHEN p.position IN ('CO', 'BTN', 'SB')
             THEN COALESCE(f.raise_first_in_opportunity, 0) ELSE 0 END AS steal_opportunity,
        COALESCE(f.limp, 0) AS limp,
        COALESCE(s.saw_flop, 0) AS saw_flop,
        CASE WHEN r.hand_player_id IS NOT NULL AND COALESCE(s.flop_bets, 0) > 0 THEN 1
             ELSE 0 END AS cbet_flop,
        CASE WHEN r.hand_player_id IS NOT NULL AND COALESCE(s.saw_flop, 0) = 1 THEN 1
             ELSE 0 END AS cbet_flop_opportunity,
        COALESCE(ff.fold_to_cbet, 0) AS fold_to_cbet_flop,
        COALESCE(ff.faced_cbet, 0) AS fold_to_cbet_flop_opportunity,
        COALESCE(s.went_to_showdown, 0) AS went_to_showdown,
        CASE WHEN COALESCE(s.went_to_showdown, 0) = 1 AND COALESCE(w.won, 0) > 0 THEN 1
             ELSE 0 END AS won_at_showdown,
        COALESCE(s.postflop_bets, 0) AS bets,
        COALESCE(s.postflop_raises, 0) AS raises,
        COALESCE(s.postflop_calls, 0) AS calls,
        COALESCE(s.postflop_bet_amount, 0) / p.big_blind_amount AS bet_amount_bb
    FROM with_position p
    LEFT JOIN preflop_flags f
        ON f.hand_id = p.hand_id AND f.hand_player_id = p.hand_player_id
    LEFT JOIN flop_flags ff
        ON ff.hand_id = p.hand_id AND ff.hand_player_id = p.hand_player_id
    LEFT JOIN streets s
        ON s.hand_id = p.hand_id AND s.hand_player_id = p.hand_player_id
    LEFT JOIN winnings w ON w.hand_player_id = p.hand_player_id
    LEFT JOIN last_preflop_raiser r
        ON r.hand_id = p.hand_id AND r.hand_player_id = p.hand_player_id;
    """


    # ----- READ QUERIES -----

    FILTER_COLUMNS = {
        "site": "site_name = :site",
        "date_from": "start_date_utc >= :date_from",
        "date_to": "start_date_utc < :date_to",
        "big_blind": "big_blind_amount = :big_blind",
        "table_size": "table_size = :table_size",
        "game_type": "game_type = :game_type",
    }

    TIME_BUCKETS = {
        "day": "substr(start_date_utc, 1, 10)",
        "week": "strftime('%Y-W%W', start_date_utc)",
        "month": "substr(start_date_utc, 1, 7)",
    }

    STATS_SQL = """
    SELECT
        COUNT(*) AS hands,
        COALESCE(SUM(vpip), 0) AS vpip,
        COALESCE(SUM(pfr), 0) AS pfr,
        COALESCE(SUM(three_bet), 0) AS three_bet,
        COALESCE(SUM(three_bet_opportunity), 0) AS three_bet_opportunity,
        COALESCE(SUM(fold_to_three_bet), 0) AS fold_to_three_bet,
        COALESCE(SUM(fold_to_three_bet_opportunity), 0)
            AS fold_to_three_bet_opportunity,
        COALESCE(SUM(steal), 0) AS steal,
        COALESCE(SUM(steal_opportunity), 0) AS steal_opportunity,
        COALESCE(SUM(limp), 0) AS limp,
        COALESCE(SUM(saw_flop), 0) AS saw_flop,
        COALESCE(SUM(cbet_flop), 0) AS cbet_flop,
        COALESCE(SUM(cbet_flop_opportunity), 0) AS cbet_flop_opportunity,
        COALESCE(SUM(fold_to_cbet_flop), 0) AS fold_to_cbet_flop,
        COALESCE(SUM(fold_to_cbet_flop_opportunity), 0)
            AS fold_to_cbet_flop_opportunity,
        COALESCE(SUM(went_to_showdown), 0) AS went_to_showdown,
        COALESCE(SUM(won_at_showdown), 0) AS won_at_showdown,
        COALESCE(SUM(bets), 0) AS bets,
        COALESCE(SUM(bets + raises), 0) AS aggressive_actions,
        COALESCE(SUM(calls), 0) AS calls,
        COALESCE(SUM(bet_amount_bb), 0) AS bet_amount_bb
    FROM hand_player_stats
    {where}
    """

    RESULT_SQL = """
    SELECT
        COUNT(*) AS hands,
        COALESCE(SUM(net), 0) AS net,
        COALESCE(SUM(net_bb), 0) AS net_bb,
        COALESCE(SUM(net_bb * net_bb), 0) AS net_bb_squared
    FROM hand_player_stats
    {where}
    """

    PLAYER_SQL = """
    SELECT
        p.id AS player_id,
        p.site_name,
        p.name,
        COUNT(*) AS hands,
        MIN(v.start_date_utc) AS first_hand,
        MAX(v.start_date_utc) AS last_hand,
        COALESCE(SUM(v.net), 0) AS net,
        COALESCE(SUM(v.net_bb), 0) AS net_bb
    FROM hand_player_stats v
    JOIN players p ON p.id = v.player_id
    {where}
    GROUP BY p.id
    """

    HAND_COLUMNS = """
        h.site_name,
        h.game_number,
        h.start_date_utc,
        h.table_name,
        h.table_size,
        h.game_type,
        h.small_blind_amount,
        h.big_blind_amount,
        h.tournament,
        (SELECT COUNT(*) FROM hand_players hp WHERE hp.hand_id = h.id) AS players,
        (SELECT pot.amount FROM pots pot WHERE pot.hand_id = h.id) AS pot
    """

    def __init__(self, create_schema: bool = True) -> None:
        """Open the database and create the tables and views if missing."""
        self.conn = self._connect()
        if create_schema:
            self.conn.executescript(self.SCHEMA)
            self.conn.executescript(self.STREETS_VIEW)
            self.conn.executescript(self.PLAYER_STATS_VIEW)

    def import_file(
        self,
        hand_histories: list[HandHistory],
        text: str,
        file_size: int,
        filename: str,
    ) -> None:
        """Import data from the file to the relational db."""
        if self.get_file_state(filename, file_size) == "unchanged":
            return
        for hand_history in hand_histories:
            self._save_hand(hand_history)
        self._save_file(filename=filename, file_size=file_size, text=text)
        self.conn.commit()

    def _save_file(self, filename: str, file_size: int, text: str) -> None:
        """Record a file as reported, refreshing when its size changes."""
        self.conn.execute(
            """
            INSERT INTO source_files (filename, bytes, text) VALUES (?, ?, ?)
            ON CONFLICT (filename) DO UPDATE SET
                bytes = excluded.bytes,
                text = excluded.text,
                updated_at = CURRENT_TIMESTAMP
            """,
            (filename, file_size, text)
        )

    def _save_hand(self, hand_history: HandHistory) -> None:
        """Save the hand and replace if existing."""
        self.conn.execute(
            "DELETE FROM hands WHERE site_name = ? AND game_number = ?",
            (hand_history.ohh.site_name, hand_history.ohh.game_number)
        )

        hand_id = self._insert_hand(hand=hand_history.ohh)
        player_ids = self._save_hand_players(hand_id=hand_id, hand=hand_history.ohh)
        for round in hand_history.ohh.rounds:
            self._save_round(hand_id=hand_id, round=round, player_ids=player_ids)
        for pot in hand_history.ohh.pots:
            self._save_pot(hand_id=hand_id, pot=pot, player_ids=player_ids)

    def _save_hand_players(
        self,
        hand_id: int,
        hand: Hand
    ) -> dict[int, int]:
        """Insert the hand's players and map OHH player id to hand_players id."""
        player_ids: dict[int, int] = {}
        for player in hand.players:
            player_id = self._get_or_create_player(hand.site_name, player.name)
            cursor = self.conn.execute(
                """
                INSERT INTO hand_players (
                    hand_id, ohh_player_id, player_id, seat, starting_stack,
                    display, player_bounty, is_sitting_out
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    hand_id,
                    player.id,
                    player_id,
                    player.seat,
                    player.starting_stack,
                    player.display,
                    player.player_bounty,
                    int(player.is_sitting_out),
                ),
            )
            player_ids[player.id] = cursor.lastrowid
        return player_ids

    def _save_round(
        self,
        hand_id: int,
        round: Round,
        player_ids: dict[int, int],
    ) -> None:
        """Insert a round and its actions."""
        cursor = self.conn.execute(
            "INSERT INTO rounds (hand_id, ohh_round_id, street, cards) "
            "VALUES (?, ?, ?, ?)",
            (
                hand_id,
                round.id,
                round.street,
                self._serialize_cards(round.cards),
            ),
        )
        round_id = cursor.lastrowid
        for action in round.actions:
            self.conn.execute(
                """
                INSERT INTO actions (
                    round_id, action_number, hand_player_id, action,
                    amount, is_allin, description, cards
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    round_id,
                    action.action_number,
                    player_ids[action.player_id],
                    action.action,
                    action.amount,
                    int(action.is_allin),
                    action.description,
                    self._serialize_cards(action.cards),
                ),
            )

    def _save_pot(
        self,
        hand_id: int,
        pot: Pot,
        player_ids: dict[int, int],
    ) -> None:
        """Insert a pot and its player wins."""
        cursor = self.conn.execute(
            "INSERT INTO pots (hand_id, number, amount, rake, jackpot) "
            "VALUES (?, ?, ?, ?, ?)",
            (hand_id, pot.number, pot.amount, pot.rake, pot.jackpot),
        )
        pot_id = cursor.lastrowid
        for player_win in pot.player_wins:
            self.conn.execute(
                """
                INSERT INTO player_wins (
                    pot_id, hand_player_id, win_amount, cashout_amount,
                    cashout_fee, bonus_amount, contributed_rake
                ) VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    pot_id,
                    player_ids[player_win.player_id],
                    player_win.win_amount,
                    player_win.cashout_amount,
                    player_win.cashout_fee,
                    player_win.bonus_amount,
                    player_win.contributed_rake,
                ),
            )

    def _connect(self) -> sqlite3.Connection:
        """Open the connection, enforce foreign keys and return named columns."""
        # FastAPI may open the dependency and run the route in different threads.
        conn = sqlite3.connect(self.DB_PATH, check_same_thread=False)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA foreign_keys = ON")
        return conn

    def get_file_state(
        self, filename: str, file_size: int
    ) -> Literal["new", "changed", "unchanged"]:
        """Compare a file against the database: new, changed or unchanged."""
        row = self.conn.execute(
            "SELECT bytes FROM source_files WHERE filename = ?", (filename,)
        ).fetchone()
        if row is None:
            return "new"
        return "unchanged" if row[0] == file_size else "changed"

    def _insert_hand(self, hand: Hand) -> int:
        """Insert the hand row and return its id."""
        cursor = self.conn.execute(
            """
            INSERT INTO hands (
                site_name, network_name, internal_version, game_number,
                start_date_utc, table_name, table_size, game_type, bet_type,
                bet_cap, currency, dealer_seat, small_blind_amount,
                big_blind_amount, ante_amount, tournament, spec_version,
                hero_player_id, flags
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                hand.site_name,
                hand.network_name,
                hand.internal_version,
                hand.game_number,
                hand.start_date_utc.isoformat(),
                hand.table_name,
                hand.table_size,
                hand.game_type,
                hand.bet_limit.bet_type,
                hand.bet_limit.bet_cap,
                hand.currency,
                hand.dealer_seat,
                hand.small_blind_amount,
                hand.big_blind_amount,
                hand.ante_amount,
                int(hand.tournament),
                hand.spec_version,
                hand.hero_player_id,
                json.dumps(hand.flags),
            ),
        )
        return cursor.lastrowid

    def _get_or_create_player(
        self,
        site_name: str,
        name: str
    ) -> int:
        """Return the stable player id, creating the player when missing."""
        self.conn.execute(
            "INSERT INTO players (site_name, name) VALUES (?, ?) "
            "ON CONFLICT (site_name, name) DO UPDATE "
            "SET updated_at = CURRENT_TIMESTAMP",
            (site_name, name),
        )
        row = self.conn.execute(
            "SELECT id FROM players WHERE site_name = ? AND name = ?",
            (site_name, name),
        ).fetchone()
        return row[0]

    @staticmethod
    def _serialize_cards(cards: list[Card]) -> str:
        """Join cards into the two-character form used by the schema."""
        return "".join(str(card) for card in cards)

    @dataclass
    class _SessionTotals:
        """Running total of one sitting at the tables."""

        start: datetime
        end: datetime
        hands: int = 0
        net: float = 0.0
        net_bb: float = 0.0

    # ----- SQL HELPERS -----

    @staticmethod
    def _build_where(
        filters: StatsFilter,
        player_param: str | None = None,
        player_id: int | None = None,
        prefix: str = "",
    ) -> tuple[str, dict[str, object]]:
        """Turn the filters into a WHERE clause and its named parameters."""
        conditions: list[str] = []
        params: dict[str, object] = {}
        if player_param is not None:
            conditions.append(f"{prefix}player_id = :{player_param}")
            params[player_param] = player_id
        for field, condition in SQLiteHelper.FILTER_COLUMNS.items():
            value = getattr(filters, field)
            if value is None:
                continue
            conditions.append(prefix + condition)
            params[field] = value.isoformat() if isinstance(value, datetime) else value
        if not conditions:
            return "", params
        return f"WHERE {' AND '.join(conditions)}", params

    @staticmethod
    def _add_condition(where: str, condition: str) -> str:
        """Add one more condition to a WHERE clause that may still be empty."""
        return f"{where} AND {condition}" if where else f"WHERE {condition}"

    @staticmethod
    def _to_percent(part: float, opportunities: float) -> StatValue:
        """Return a percentage together with the sample size behind it."""
        if not opportunities:
            return StatValue(value=None, opportunities=0)
        return StatValue(
            value=round(100 * part / opportunities, 1),
            opportunities=int(opportunities),
        )

    @staticmethod
    def _build_player_stats(row: sqlite3.Row) -> PlayerStats:
        """Turn one aggregated row of STATS_SQL into the stats model."""
        percent = SQLiteHelper._to_percent
        return PlayerStats(
            hands=row["hands"],
            vpip=percent(row["vpip"], row["hands"]),
            pfr=percent(row["pfr"], row["hands"]),
            three_bet=percent(row["three_bet"], row["three_bet_opportunity"]),
            fold_to_three_bet=percent(
                row["fold_to_three_bet"], row["fold_to_three_bet_opportunity"]
            ),
            steal=percent(row["steal"], row["steal_opportunity"]),
            limp=percent(row["limp"], row["hands"]),
            cbet_flop=percent(row["cbet_flop"], row["cbet_flop_opportunity"]),
            fold_to_cbet_flop=percent(
                row["fold_to_cbet_flop"], row["fold_to_cbet_flop_opportunity"]
            ),
            went_to_showdown=percent(row["went_to_showdown"], row["saw_flop"]),
            won_at_showdown=percent(row["won_at_showdown"], row["went_to_showdown"]),
            aggression_factor=(
                round(row["aggressive_actions"] / row["calls"], 2)
                if row["calls"]
                else None
            ),
            average_bet_bb=(
                round(row["bet_amount_bb"] / row["bets"], 2) if row["bets"] else None
            ),
        )

    @staticmethod
    def _build_player_summary(row: sqlite3.Row) -> PlayerSummary:
        """Turn one row of PLAYER_SQL into the player model."""
        return PlayerSummary(
            player_id=row["player_id"],
            site_name=row["site_name"],
            name=row["name"],
            hands=row["hands"],
            first_hand=datetime.fromisoformat(row["first_hand"]),
            last_hand=datetime.fromisoformat(row["last_hand"]),
            net=round(row["net"], 2),
            net_bb=round(row["net_bb"], 2),
            net_bb_per_100=round(100 * row["net_bb"] / row["hands"], 1),
        )

    @staticmethod
    def _build_hand_summary(row: sqlite3.Row) -> HandSummary:
        """Turn one row of HAND_COLUMNS into the hand list model."""
        return HandSummary(
            site_name=row["site_name"],
            game_number=row["game_number"],
            start_date_utc=datetime.fromisoformat(row["start_date_utc"]),
            table_name=row["table_name"],
            table_size=row["table_size"],
            game_type=row["game_type"],
            small_blind_amount=row["small_blind_amount"],
            big_blind_amount=row["big_blind_amount"],
            tournament=bool(row["tournament"]),
            players=row["players"],
            pot=row["pot"] or 0.0,
        )

    @staticmethod
    def _get_preflop_cell(cards: str) -> str | None:
        """Turn two hole cards such as "8s3s" into a grid cell such as "83s"."""
        if len(cards) != 4:
            return None
        first, second = cards[:2], cards[2:]
        high, low = sorted(
            (first[0], second[0]), key="23456789TJQKA".index, reverse=True
        )
        if high == low:
            return high * 2
        return f"{high}{low}{'s' if first[1] == second[1] else 'o'}"

    @staticmethod
    def _parse_cards(text: str) -> list[Card]:
        """Split stored cards such as "8s3s" into card models."""
        return [
            Card.model_validate(text[index : index + 2])
            for index in range(0, len(text), 2)
        ]

    # ----- API -----

    def get_sites(self) -> list[SiteSummary]:
        """Return every site with how much it holds."""
        rows = self.conn.execute(
            """
            SELECT
                site_name,
                COUNT(*) AS hands,
                MIN(start_date_utc) AS first_hand,
                MAX(start_date_utc) AS last_hand,
                (SELECT COUNT(DISTINCT hp.player_id)
                 FROM hand_players hp JOIN hands other ON other.id = hp.hand_id
                 WHERE other.site_name = hands.site_name) AS players
            FROM hands
            GROUP BY site_name
            ORDER BY site_name
            """
        ).fetchall()
        return [
            SiteSummary(
                site_name=row["site_name"],
                hands=row["hands"],
                players=row["players"],
                first_hand=datetime.fromisoformat(row["first_hand"]),
                last_hand=datetime.fromisoformat(row["last_hand"]),
            )
            for row in rows
        ]

    def get_players(
        self,
        filters: StatsFilter,
        search: str | None = None,
        min_hands: int = 1,
        limit: int = 50,
    ) -> list[PlayerSummary]:
        """Search players by name, most played first."""
        # Both joined tables have site_name, so every filter must say which one.
        where, params = self._build_where(filters, prefix="v.")
        if search:
            where = self._add_condition(where, "p.name LIKE :search")
            params["search"] = f"%{search}%"
        rows = self.conn.execute(
            self.PLAYER_SQL.format(where=where)
            + " HAVING COUNT(*) >= :min_hands ORDER BY hands DESC LIMIT :limit",
            {**params, "min_hands": min_hands, "limit": limit},
        ).fetchall()
        return [self._build_player_summary(row) for row in rows]

    def get_player(self, player_id: int) -> PlayerSummary | None:
        """Return one player, or None when the id is unknown."""
        row = self.conn.execute(
            self.PLAYER_SQL.format(where="WHERE v.player_id = :player_id"),
            {"player_id": player_id},
        ).fetchone()
        return self._build_player_summary(row) if row else None

    def find_player_id(
        self, site_name: str, name: str
    ) -> int | None:
        """Return the id of the player with this site and name."""
        row = self.conn.execute(
            "SELECT id FROM players WHERE lower(site_name) = lower(?) AND name = ?",
            (site_name, name),
        ).fetchone()
        return row["id"] if row else None

    def count_hands(self) -> int:
        """Return how many hands the database holds."""
        row = self.conn.execute("SELECT COUNT(*) AS hands FROM hands").fetchone()
        return row["hands"]

    def get_player_stats(
        self, player_id: int, filters: StatsFilter
    ) -> PlayerStats:
        """Return every stat of one player."""
        where, params = self._build_where(filters, "player_id", player_id)
        row = self.conn.execute(self.STATS_SQL.format(where=where), params).fetchone()
        return self._build_player_stats(row)

    def get_position_stats(
        self, player_id: int, filters: StatsFilter
    ) -> list[PositionStats]:
        """Return one player's numbers split by position."""
        where, params = self._build_where(filters, "player_id", player_id)
        rows = self.conn.execute(
            f"""
            SELECT
                position,
                COUNT(*) AS hands,
                COALESCE(SUM(net_bb), 0) AS net_bb,
                COALESCE(SUM(vpip), 0) AS vpip,
                COALESCE(SUM(pfr), 0) AS pfr,
                COALESCE(SUM(three_bet), 0) AS three_bet,
                COALESCE(SUM(three_bet_opportunity), 0) AS three_bet_opportunity
            FROM hand_player_stats
            {where}
            GROUP BY position
            ORDER BY net_bb
            """,
            params,
        ).fetchall()
        return [
            PositionStats(
                position=row["position"],
                hands=row["hands"],
                net_bb=round(row["net_bb"], 2),
                vpip=self._to_percent(row["vpip"], row["hands"]),
                pfr=self._to_percent(row["pfr"], row["hands"]),
                three_bet=self._to_percent(
                    row["three_bet"], row["three_bet_opportunity"]
                ),
            )
            for row in rows
        ]

    def get_street_stats(
        self, player_id: int, filters: StatsFilter
    ) -> list[StreetStats]:
        """Return what one player did on each street."""
        where, params = self._build_where(filters, "player_id", player_id, prefix="v.")
        rows = self.conn.execute(
            f"""
            SELECT
                s.street,
                COUNT(DISTINCT s.hand_id) AS hands,
                SUM(s.bets) AS bets,
                SUM(s.raises) AS raises,
                SUM(s.calls) AS calls,
                SUM(s.folds) AS folds,
                SUM(s.checks) AS checks,
                SUM(s.bet_amount) AS bet_amount
            FROM hand_player_streets s
            JOIN hand_player_stats v ON v.hand_player_id = s.hand_player_id
            {where}
            GROUP BY s.street
            ORDER BY MIN(s.street_no)
            """,
            params,
        ).fetchall()
        return [
            StreetStats(
                street=row["street"],
                hands=row["hands"],
                bets=row["bets"],
                raises=row["raises"],
                calls=row["calls"],
                folds=row["folds"],
                checks=row["checks"],
                average_bet_bb=(
                    round(row["bet_amount"] / row["bets"], 2) if row["bets"] else None
                ),
            )
            for row in rows
        ]

    def get_timeseries(
        self,
        player_id: int,
        filters: StatsFilter,
        bucket: str = "day",
    ) -> list[TimeseriesPoint]:
        """Return a player's results per day, week or month."""
        where, params = self._build_where(filters, "player_id", player_id)
        rows = self.conn.execute(
            f"""
            SELECT
                {self.TIME_BUCKETS[bucket]} AS period,
                COUNT(*) AS hands,
                COALESCE(SUM(net), 0) AS net,
                COALESCE(SUM(net_bb), 0) AS net_bb
            FROM hand_player_stats
            {where}
            GROUP BY period
            ORDER BY period
            """,
            params,
        ).fetchall()
        return [
            TimeseriesPoint(
                period=row["period"],
                hands=row["hands"],
                net=round(row["net"], 2),
                net_bb_per_100=round(100 * row["net_bb"] / row["hands"], 1),
            )
            for row in rows
        ]

    def get_results(
        self, player_id: int, filters: StatsFilter
    ) -> Results:
        """Return a player's profit with the confidence interval of the sample."""
        where, params = self._build_where(filters, "player_id", player_id)
        row = self.conn.execute(self.RESULT_SQL.format(where=where), params).fetchone()
        hands = row["hands"]
        if hands < 2:
            return Results(
                hands=hands,
                net=round(row["net"], 2),
                net_bb=round(row["net_bb"], 2),
                net_bb_per_100=round(100 * row["net_bb"] / hands, 1) if hands else 0.0,
                confidence_low=None,
                confidence_high=None,
            )
        mean = row["net_bb"] / hands
        variance = (row["net_bb_squared"] - hands * mean**2) / (hands - 1)
        error = 1.96 * math.sqrt(max(variance, 0.0) / hands)
        return Results(
            hands=hands,
            net=round(row["net"], 2),
            net_bb=round(row["net_bb"], 2),
            net_bb_per_100=round(100 * mean, 1),
            confidence_low=round(100 * (mean - error), 1),
            confidence_high=round(100 * (mean + error), 1),
        )

    def get_sessions(
        self,
        player_id: int,
        filters: StatsFilter,
        gap_minutes: int = 30,
    ) -> list[Session]:
        """Return the player's results split into sittings."""
        where, params = self._build_where(filters, "player_id", player_id)
        rows = self.conn.execute(
            f"""
            SELECT start_date_utc, net, net_bb
            FROM hand_player_stats
            {where}
            ORDER BY start_date_utc
            """,
            params,
        ).fetchall()
        sessions: list[SQLiteHelper._SessionTotals] = []
        for row in rows:
            started = datetime.fromisoformat(row["start_date_utc"])
            gap = (started - sessions[-1].end).total_seconds() if sessions else None
            if gap is None or gap > gap_minutes * 60:
                sessions.append(self._SessionTotals(start=started, end=started))
            session = sessions[-1]
            session.end = started
            session.hands += 1
            session.net += row["net"]
            session.net_bb += row["net_bb"]
        return [
            Session(
                start_date_utc=session.start,
                end_date_utc=session.end,
                hands=session.hands,
                net=round(session.net, 2),
                net_bb_per_100=round(100 * session.net_bb / session.hands, 1),
            )
            for session in sessions
        ]

    def get_graph(
        self, player_id: int, filters: StatsFilter, limit: int = 5000
    ) -> list[GraphPoint]:
        """Return the cumulative profit curve, oldest point first."""
        where, params = self._build_where(filters, "player_id", player_id)
        rows = self.conn.execute(
            f"""
            SELECT start_date_utc, net
            FROM hand_player_stats
            {where}
            ORDER BY start_date_utc
            LIMIT :limit
            """,
            {**params, "limit": limit},
        ).fetchall()
        points: list[GraphPoint] = []
        cumulative = 0.0
        for row in rows:
            cumulative = round(cumulative + row["net"], 2)
            points.append(
                GraphPoint(
                    start_date_utc=datetime.fromisoformat(row["start_date_utc"]),
                    net=round(row["net"], 2),
                    cumulative_net=cumulative,
                )
            )
        return points

    def get_leaks(
        self, player_id: int, filters: StatsFilter
    ) -> Leaks:
        """Return where a player's money goes, by position and by stakes."""
        where, params = self._build_where(filters, "player_id", player_id)

        def grouped(column: str) -> list[LeakRow]:
            """Group the player's hands by one column and rank them by loss."""
            rows = self.conn.execute(
                f"""
                SELECT
                    {column} AS label,
                    COUNT(*) AS hands,
                    COALESCE(SUM(net), 0) AS net,
                    COALESCE(SUM(net_bb), 0) AS net_bb
                FROM hand_player_stats
                {where}
                GROUP BY label
                ORDER BY net_bb
                """,
                params,
            ).fetchall()
            return [
                LeakRow(
                    label=str(row["label"]),
                    hands=row["hands"],
                    net=round(row["net"], 2),
                    net_bb=round(row["net_bb"], 2),
                    net_bb_per_100=round(100 * row["net_bb"] / row["hands"], 1),
                )
                for row in rows
            ]

        return Leaks(
            by_position=grouped("position"),
            by_stakes=grouped("big_blind_amount"),
        )

    def get_matchup(
        self,
        hero_id: int,
        villain_id: int,
        filters: StatsFilter,
    ) -> Matchup:
        """Return how a villain plays in the hands the hero also played."""
        hero_where, hero_params = self._build_where(filters, "hero_id", hero_id)
        villain_where, villain_params = self._build_where(
            filters, "villain_id", villain_id
        )
        hero_hands = f"hand_id IN (SELECT hand_id FROM hand_player_stats {hero_where})"
        villain_hands = (
            f"hand_id IN (SELECT hand_id FROM hand_player_stats {villain_where})"
        )
        row = self.conn.execute(
            self.STATS_SQL.format(where=f"{villain_where} AND {hero_hands}"),
            {**villain_params, **hero_params},
        ).fetchone()
        result = self.conn.execute(
            self.RESULT_SQL.format(where=f"{hero_where} AND {villain_hands}"),
            {**hero_params, **villain_params},
        ).fetchone()
        return Matchup(
            hands=result["hands"],
            hero_net=round(result["net"], 2),
            hero_net_bb=round(result["net_bb"], 2),
            villain=self._build_player_stats(row),
        )

    def get_hands(
        self,
        filters: StatsFilter,
        limit: int = 50,
        offset: int = 0,
    ) -> list[HandSummary]:
        """Return hands, newest first."""
        where, params = self._build_where(filters)
        rows = self.conn.execute(
            f"""
            SELECT {self.HAND_COLUMNS}
            FROM hands h
            {where}
            ORDER BY h.start_date_utc DESC
            LIMIT :limit OFFSET :offset
            """,
            {**params, "limit": limit, "offset": offset},
        ).fetchall()
        return [self._build_hand_summary(row) for row in rows]

    def get_player_hands(
        self,
        player_id: int,
        filters: StatsFilter,
        result: str | None = None,
        limit: int = 50,
        offset: int = 0,
    ) -> list[PlayerHand]:
        """Return the hands a player played, with what they won in each."""
        where, params = self._build_where(filters, "player_id", player_id, prefix="v.")
        if result == "won":
            where = self._add_condition(where, "v.net > 0")
        elif result == "lost":
            where = self._add_condition(where, "v.net < 0")
        rows = self.conn.execute(
            f"""
            SELECT {self.HAND_COLUMNS}, v.position, v.net, v.net_bb
            FROM hand_player_stats v
            JOIN hands h ON h.id = v.hand_id
            {where}
            ORDER BY h.start_date_utc DESC
            LIMIT :limit OFFSET :offset
            """,
            {**params, "limit": limit, "offset": offset},
        ).fetchall()
        return [
            PlayerHand(
                **self._build_hand_summary(row).model_dump(),
                position=row["position"],
                net=round(row["net"], 2),
                net_bb=round(row["net_bb"], 2),
            )
            for row in rows
        ]

    def get_showdowns(
        self,
        player_id: int,
        filters: StatsFilter,
        limit: int = 50,
    ) -> list[ShowdownHand]:
        """Return the hands a player reached showdown in, with their cards."""
        where, params = self._build_where(filters, "player_id", player_id, prefix="v.")
        where = self._add_condition(where, "v.went_to_showdown = 1")
        rows = self.conn.execute(
            f"""
            SELECT
                h.game_number,
                h.start_date_utc,
                v.position,
                v.net_bb,
                v.won,
                COALESCE(
                    (SELECT a.cards FROM actions a
                     WHERE a.hand_player_id = v.hand_player_id
                       AND a.action = 'Dealt Cards'),
                    (SELECT a.cards FROM actions a
                     WHERE a.hand_player_id = v.hand_player_id
                       AND a.action = 'Shows Cards'),
                    ''
                ) AS cards
            FROM hand_player_stats v
            JOIN hands h ON h.id = v.hand_id
            {where}
            ORDER BY h.start_date_utc DESC
            LIMIT :limit
            """,
            {**params, "limit": limit},
        ).fetchall()
        return [
            ShowdownHand(
                game_number=row["game_number"],
                start_date_utc=datetime.fromisoformat(row["start_date_utc"]),
                position=row["position"],
                cards=row["cards"],
                net_bb=round(row["net_bb"], 2),
                won=row["won"] > 0,
            )
            for row in rows
        ]

    def get_preflop_grid(
        self, player_id: int, filters: StatsFilter
    ) -> list[PreflopGridCell]:
        """Return the 13x13 starting hand grid of a player who has hole cards."""
        where, params = self._build_where(filters, "player_id", player_id, prefix="v.")
        rows = self.conn.execute(
            f"""
            SELECT a.cards, v.net_bb
            FROM hand_player_stats v
            JOIN actions a
                ON a.hand_player_id = v.hand_player_id AND a.action = 'Dealt Cards'
            {where}
            """,
            params,
        ).fetchall()
        cells: dict[str, list[float]] = {}
        for row in rows:
            cell = self._get_preflop_cell(row["cards"])
            if cell is not None:
                cells.setdefault(cell, []).append(row["net_bb"])
        return sorted(
            (
                PreflopGridCell(
                    cell=cell,
                    hands=len(values),
                    net_bb=round(sum(values), 2),
                    net_bb_per_100=round(100 * sum(values) / len(values), 1),
                )
                for cell, values in cells.items()
            ),
            key=lambda grid_cell: grid_cell.cell,
        )

    def get_hand(
        self, site_name: str, game_number: str
    ) -> Hand | None:
        """Rebuild one hand as an Open Hand History model."""
        row = self.conn.execute(
            "SELECT * FROM hands WHERE site_name = ? AND game_number = ?",
            (site_name, game_number),
        ).fetchone()
        if row is None:
            return None
        return Hand(
            site_name=row["site_name"],
            network_name=row["network_name"],
            internal_version=row["internal_version"],
            game_number=row["game_number"],
            start_date_utc=datetime.fromisoformat(row["start_date_utc"]),
            table_name=row["table_name"],
            table_size=row["table_size"],
            game_type=row["game_type"],
            bet_limit=BetLimit(bet_type=row["bet_type"], bet_cap=row["bet_cap"]),
            currency=row["currency"],
            dealer_seat=row["dealer_seat"],
            small_blind_amount=row["small_blind_amount"],
            big_blind_amount=row["big_blind_amount"],
            ante_amount=row["ante_amount"],
            tournament=bool(row["tournament"]),
            spec_version=row["spec_version"],
            hero_player_id=row["hero_player_id"],
            flags=json.loads(row["flags"]),
            players=self._get_hand_players(row["id"]),
            rounds=self._get_hand_rounds(row["id"]),
            pots=self._get_hand_pots(row["id"]),
        )

    def _get_hand_players(self, hand_id: int) -> list[Player]:
        """Return the players of one hand."""
        rows = self.conn.execute(
            """
            SELECT hp.ohh_player_id, hp.seat, hp.starting_stack, hp.display,
                   hp.player_bounty, hp.is_sitting_out, p.name
            FROM hand_players hp
            JOIN players p ON p.id = hp.player_id
            WHERE hp.hand_id = ?
            ORDER BY hp.ohh_player_id
            """,
            (hand_id,),
        ).fetchall()
        return [
            Player(
                id=row["ohh_player_id"],
                seat=row["seat"],
                name=row["name"],
                starting_stack=row["starting_stack"],
                display=row["display"],
                player_bounty=row["player_bounty"],
                is_sitting_out=bool(row["is_sitting_out"]),
            )
            for row in rows
        ]

    def _get_hand_rounds(self, hand_id: int) -> list[Round]:
        """Return the rounds of one hand with their actions."""
        rounds: list[Round] = []
        for row in self.conn.execute(
            "SELECT id, ohh_round_id, street, cards FROM rounds "
            "WHERE hand_id = ? ORDER BY ohh_round_id",
            (hand_id,),
        ).fetchall():
            rounds.append(
                Round(
                    id=row["ohh_round_id"],
                    street=row["street"],
                    cards=self._parse_cards(row["cards"]),
                    actions=self._get_round_actions(row["id"]),
                )
            )
        return rounds

    def _get_round_actions(self, round_id: int) -> list[Action]:
        """Return the actions of one round in the order they happened."""
        rows = self.conn.execute(
            """
            SELECT a.action_number, a.action, a.amount, a.is_allin, a.description,
                   a.cards, hp.ohh_player_id
            FROM actions a
            JOIN hand_players hp ON hp.id = a.hand_player_id
            WHERE a.round_id = ?
            ORDER BY a.action_number
            """,
            (round_id,),
        ).fetchall()
        return [
            Action(
                action_number=row["action_number"],
                player_id=row["ohh_player_id"],
                action=row["action"],
                amount=row["amount"],
                is_allin=bool(row["is_allin"]),
                description=row["description"],
                cards=self._parse_cards(row["cards"]),
            )
            for row in rows
        ]

    def _get_hand_pots(self, hand_id: int) -> list[Pot]:
        """Return the pots of one hand with their wins."""
        pots: list[Pot] = []
        for row in self.conn.execute(
            "SELECT id, number, amount, rake, jackpot FROM pots "
            "WHERE hand_id = ? ORDER BY number",
            (hand_id,),
        ).fetchall():
            pots.append(
                Pot(
                    number=row["number"],
                    amount=row["amount"],
                    rake=row["rake"],
                    jackpot=row["jackpot"],
                    player_wins=self._get_pot_wins(row["id"]),
                )
            )
        return pots

    def _get_pot_wins(self, pot_id: int) -> list[PlayerWin]:
        """Return who won what from one pot."""
        rows = self.conn.execute(
            """
            SELECT hp.ohh_player_id, pw.win_amount, pw.cashout_amount,
                   pw.cashout_fee, pw.bonus_amount, pw.contributed_rake
            FROM player_wins pw
            JOIN hand_players hp ON hp.id = pw.hand_player_id
            WHERE pw.pot_id = ?
            """,
            (pot_id,),
        ).fetchall()
        return [
            PlayerWin(
                player_id=row["ohh_player_id"],
                win_amount=row["win_amount"],
                cashout_amount=row["cashout_amount"],
                cashout_fee=row["cashout_fee"],
                bonus_amount=row["bonus_amount"],
                contributed_rake=row["contributed_rake"],
            )
            for row in rows
        ]

