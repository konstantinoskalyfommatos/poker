// Mirrors backend/src/lib/models/api_models.py. Dates are ISO strings with a
// +00:00 offset. Percent fields are 0-100 and null when there were no chances.

export interface StatValue {
  value: number | null;
  opportunities: number;
}

export interface PlayerStats {
  hands: number;
  vpip: StatValue;
  pfr: StatValue;
  three_bet: StatValue;
  fold_to_three_bet: StatValue;
  steal: StatValue;
  limp: StatValue;
  cbet_flop: StatValue;
  fold_to_cbet_flop: StatValue;
  went_to_showdown: StatValue;
  won_at_showdown: StatValue;
  aggression_factor: number | null;
  average_bet_bb: number | null;
}

export interface PositionStats {
  position: string;
  hands: number;
  net_bb: number;
  vpip: StatValue;
  pfr: StatValue;
  three_bet: StatValue;
}

export interface StreetStats {
  street: string;
  hands: number;
  bets: number;
  raises: number;
  calls: number;
  folds: number;
  checks: number;
  average_bet_bb: number | null;
}

export interface TimeseriesPoint {
  period: string;
  hands: number;
  net: number;
  net_bb_per_100: number;
}

export interface SiteSummary {
  site_name: string;
  hands: number;
  players: number;
  first_hand: string;
  last_hand: string;
}

export interface PlayerSummary {
  player_id: number;
  site_name: string;
  name: string;
  hands: number;
  first_hand: string;
  last_hand: string;
  net: number;
  net_bb: number;
  net_bb_per_100: number;
}

export interface HandSummary {
  site_name: string;
  game_number: string;
  start_date_utc: string;
  table_name: string;
  table_size: number;
  game_type: string;
  small_blind_amount: number;
  big_blind_amount: number;
  tournament: boolean;
  players: number;
  pot: number;
}

export interface PlayerHand extends HandSummary {
  position: string;
  net: number;
  net_bb: number;
}

export interface ShowdownHand {
  game_number: string;
  start_date_utc: string;
  position: string;
  cards: string;
  net_bb: number;
  won: boolean;
}

export interface PreflopGridCell {
  cell: string;
  hands: number;
  net_bb: number;
  net_bb_per_100: number;
}

export interface Results {
  hands: number;
  net: number;
  net_bb: number;
  net_bb_per_100: number;
  confidence_low: number | null;
  confidence_high: number | null;
}

export interface Session {
  start_date_utc: string;
  end_date_utc: string;
  hands: number;
  net: number;
  net_bb_per_100: number;
}

export interface GraphPoint {
  start_date_utc: string;
  net: number;
  cumulative_net: number;
}

export interface LeakRow {
  label: string;
  hands: number;
  net: number;
  net_bb: number;
  net_bb_per_100: number;
}

export interface Leaks {
  by_position: LeakRow[];
  by_stakes: LeakRow[];
}

export interface Matchup {
  hands: number;
  hero_net: number;
  hero_net_bb: number;
  villain: PlayerStats;
}

export interface Health {
  hands: number;
}
