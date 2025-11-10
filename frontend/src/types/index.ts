export interface Fight {
  exists: boolean;
  fightId: string;
  fighterA: string;
  fighterB: string;
  fighterAImg: string;
  fighterBImg: string;
  weightClass: string;
  lockTime: bigint;
  creator: string;
  cancelled: boolean;
  houseFeeBps: bigint;
  marketCount: bigint;
}

export interface MarketOutcome {
  label: string;
  picks: bigint;
  totalStake: bigint;
  exposureHandle: string;
}

export interface Market {
  marketId: string;
  description: string;
  minBet: bigint;
  pool: bigint;
  distributablePool: bigint;
  settled: boolean;
  pushAll: boolean;
  winningOutcome: number;
  winnerCount: bigint;
  outcomes: MarketOutcome[];
}

export interface BetPosition {
  exists: boolean;
  claimed: boolean;
  outcomeIndex: number;
  amountPaid: bigint;
}

export interface CreateFightParams {
  fightId: string;
  fighterA: string;
  fighterB: string;
  fighterAImg: string;
  fighterBImg: string;
  weightClass: string;
  lockTime: number;
  houseFeeBps: number;
}

export interface AddMarketParams {
  fightId: string;
  marketId: string;
  description: string;
  minBet: string;
  outcomeLabels: string[];
}

export interface PlaceBetParams {
  fightId: string;
  marketIndex: number;
  outcomeIndex: number;
  stake: bigint;
  amount: bigint;
}

export interface AdjustBetParams {
  fightId: string;
  marketIndex: number;
  newOutcomeIndex: number;
  newStake: bigint;
}
