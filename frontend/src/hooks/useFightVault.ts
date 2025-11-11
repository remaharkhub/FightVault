import { useState } from 'react';
import { useAccount, useWriteContract, useReadContract, useWaitForTransactionReceipt } from 'wagmi';
import { FIGHT_VAULT_ADDRESS, FIGHT_VAULT_ABI } from '@/constants/contracts';
import { encryptStake } from '@/lib/fhe';
import { parseEther } from 'viem';
import type {
  CreateFightParams,
  AddMarketParams,
  PlaceBetParams,
  AdjustBetParams,
  Fight,
  Market,
  BetPosition,
} from '@/types';

export function useFightVault() {
  const { address } = useAccount();
  const { writeContractAsync } = useWriteContract();

  const createFight = async (params: CreateFightParams) => {
    if (!address) throw new Error('Wallet not connected');

    const hash = await writeContractAsync({
      address: FIGHT_VAULT_ADDRESS,
      abi: FIGHT_VAULT_ABI,
      functionName: 'createFight',
      args: [
        params.fightId,
        params.fighterA,
        params.fighterB,
        params.fighterAImg,
        params.fighterBImg,
        params.weightClass,
        BigInt(params.lockTime),
        BigInt(params.houseFeeBps),
      ],
    });

    return hash;
  };

  const addMarket = async (params: AddMarketParams) => {
    if (!address) throw new Error('Wallet not connected');

    const hash = await writeContractAsync({
      address: FIGHT_VAULT_ADDRESS,
      abi: FIGHT_VAULT_ABI,
      functionName: 'addMarket',
      args: [
        params.fightId,
        params.marketId,
        params.description,
        parseEther(params.minBet),
        params.outcomeLabels,
      ],
    });

    return hash;
  };

  const placeBet = async (params: PlaceBetParams) => {
    if (!address) throw new Error('Wallet not connected');

    const { ciphertext, proof } = await encryptStake({
      stake: params.stake,
      userAddress: address,
      contractAddress: FIGHT_VAULT_ADDRESS,
    });

    const hash = await writeContractAsync({
      address: FIGHT_VAULT_ADDRESS,
      abi: FIGHT_VAULT_ABI,
      functionName: 'placeBet',
      args: [
        params.fightId,
        params.marketIndex,
        params.outcomeIndex,
        ciphertext,
        proof,
      ],
      value: params.amount,
    });

    return hash;
  };

  const adjustBet = async (params: AdjustBetParams) => {
    if (!address) throw new Error('Wallet not connected');

    const { ciphertext, proof } = await encryptStake({
      stake: params.newStake,
      userAddress: address,
      contractAddress: FIGHT_VAULT_ADDRESS,
    });

    const hash = await writeContractAsync({
      address: FIGHT_VAULT_ADDRESS,
      abi: FIGHT_VAULT_ABI,
      functionName: 'adjustBet',
      args: [
        params.fightId,
        params.marketIndex,
        params.newOutcomeIndex,
        ciphertext,
        proof,
      ],
    });

    return hash;
  };

  const cancelBet = async (fightId: string, marketIndex: number) => {
    if (!address) throw new Error('Wallet not connected');

    const hash = await writeContractAsync({
      address: FIGHT_VAULT_ADDRESS,
      abi: FIGHT_VAULT_ABI,
      functionName: 'cancelBet',
      args: [fightId, marketIndex],
    });

    return hash;
  };

  const cancelFight = async (fightId: string) => {
    if (!address) throw new Error('Wallet not connected');

    const hash = await writeContractAsync({
      address: FIGHT_VAULT_ADDRESS,
      abi: FIGHT_VAULT_ABI,
      functionName: 'cancelFight',
      args: [fightId],
    });

    return hash;
  };

  const settleMarket = async (fightId: string, marketIndex: number, winningOutcome: number) => {
    if (!address) throw new Error('Wallet not connected');

    const hash = await writeContractAsync({
      address: FIGHT_VAULT_ADDRESS,
      abi: FIGHT_VAULT_ABI,
      functionName: 'settleMarket',
      args: [fightId, marketIndex, winningOutcome],
    });

    return hash;
  };

  const claimPayout = async (fightId: string, marketIndex: number) => {
    if (!address) throw new Error('Wallet not connected');

    const hash = await writeContractAsync({
      address: FIGHT_VAULT_ADDRESS,
      abi: FIGHT_VAULT_ABI,
      functionName: 'claimPayout',
      args: [fightId, marketIndex],
    });

    return hash;
  };

  const claimRefund = async (fightId: string, marketIndex: number) => {
    if (!address) throw new Error('Wallet not connected');

    const hash = await writeContractAsync({
      address: FIGHT_VAULT_ADDRESS,
      abi: FIGHT_VAULT_ABI,
      functionName: 'claimRefund',
      args: [fightId, marketIndex],
    });

    return hash;
  };

  return {
    createFight,
    addMarket,
    placeBet,
    adjustBet,
    cancelBet,
    cancelFight,
    settleMarket,
    claimPayout,
    claimRefund,
  };
}

export function useListFights() {
  const { data, isLoading, error, refetch } = useReadContract({
    address: FIGHT_VAULT_ADDRESS,
    abi: FIGHT_VAULT_ABI,
    functionName: 'listFightIds',
  });

  return {
    fightIds: (data as string[]) || [],
    isLoading,
    error,
    refetch,
  };
}

export function useFightSummary(fightId: string) {
  const { data, isLoading, error, refetch } = useReadContract({
    address: FIGHT_VAULT_ADDRESS,
    abi: FIGHT_VAULT_ABI,
    functionName: 'getFightSummary',
    args: [fightId],
    query: {
      enabled: !!fightId,
    },
  });

  const fight = data ? {
    fighterA: data[0] as string,
    fighterB: data[1] as string,
    fighterAImg: data[2] as string,
    fighterBImg: data[3] as string,
    weightClass: data[4] as string,
    lockTime: data[5] as bigint,
    cancelled: data[6] as boolean,
    creator: data[7] as string,
    marketCount: data[8] as bigint,
  } : null;

  return {
    fight,
    isLoading,
    error,
    refetch,
  };
}

export function useMarketDetails(fightId: string, marketIndex: number) {
  const { data, isLoading, error, refetch } = useReadContract({
    address: FIGHT_VAULT_ADDRESS,
    abi: FIGHT_VAULT_ABI,
    functionName: 'getMarketDetails',
    args: [fightId, marketIndex],
    query: {
      enabled: !!fightId && marketIndex !== undefined,
    },
  });

  const market = data ? {
    marketId: data[0] as string,
    description: data[1] as string,
    minBet: data[2] as bigint,
    pool: data[3] as bigint,
    distributablePool: data[4] as bigint,
    settled: data[5] as boolean,
    pushAll: data[6] as boolean,
    winningOutcome: data[7] as number,
    winnerCount: data[8] as bigint,
    outcomes: (data[9] as string[]).map((label, i) => ({
      label,
      picks: (data[10] as bigint[])[i],
      totalStake: (data[11] as bigint[])[i],
      exposureHandle: (data[12] as string[])[i],
    })),
  } : null;

  return {
    market,
    isLoading,
    error,
    refetch,
  };
}

export function useBetPosition(fightId: string, marketIndex: number, userAddress?: string) {
  const { address } = useAccount();
  const targetAddress = userAddress || address;

  const { data, isLoading, error, refetch } = useReadContract({
    address: FIGHT_VAULT_ADDRESS,
    abi: FIGHT_VAULT_ABI,
    functionName: 'getBet',
    args: [fightId, marketIndex, targetAddress as `0x${string}`],
    query: {
      enabled: !!fightId && marketIndex !== undefined && !!targetAddress,
    },
  });

  const position = data ? {
    exists: data[0] as boolean,
    claimed: data[1] as boolean,
    outcomeIndex: data[2] as number,
    amountPaid: data[3] as bigint,
  } : null;

  return {
    position,
    isLoading,
    error,
    refetch,
  };
}

export function useTransactionToast() {
  const [hash, setHash] = useState<`0x${string}` | undefined>();

  const { data: receipt, isLoading, isSuccess } = useWaitForTransactionReceipt({
    hash,
  });

  return {
    setHash,
    receipt,
    isLoading,
    isSuccess,
  };
}
