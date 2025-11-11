import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Zap } from "lucide-react";
import { useFightVault } from "@/hooks/useFightVault";
import { parseEther } from "viem";
import { toast } from "sonner";
import { useAccount, useWaitForTransactionReceipt } from "wagmi";

interface Fighter {
  id: number;
  name: string;
  image: string;
  odds: string;
  totalBets: number;
}

interface FightCardProps {
  fightId: string;
  fighter1: Fighter;
  fighter2: Fighter;
  matchTitle: string;
  marketIndex: number;
}

export const FightCard = ({ fightId, fighter1, fighter2, matchTitle, marketIndex }: FightCardProps) => {
  const [betAmount1, setBetAmount1] = useState("");
  const [betAmount2, setBetAmount2] = useState("");
  const [isPlacingBet, setIsPlacingBet] = useState(false);
  const [pendingTxHash, setPendingTxHash] = useState<`0x${string}` | undefined>();

  const { address } = useAccount();
  const { placeBet } = useFightVault();

  const { data: receipt, isLoading: isConfirming, isSuccess: isConfirmed, isError: isError } = useWaitForTransactionReceipt({
    hash: pendingTxHash,
  });

  // Handle transaction confirmation
  useEffect(() => {
    if (isConfirmed && pendingTxHash) {
      toast.dismiss(pendingTxHash);

      toast.success(
        <div className="flex flex-col gap-1">
          <span className="font-semibold">Bet placed successfully! 🎉</span>
          <a
            href={`https://sepolia.etherscan.io/tx/${pendingTxHash}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-primary hover:underline"
          >
            View on Etherscan →
          </a>
        </div>,
        {
          duration: 5000,
        }
      );

      setPendingTxHash(undefined);
      setIsPlacingBet(false);
    } else if (isError && pendingTxHash) {
      toast.dismiss(pendingTxHash);
      toast.error("Transaction failed on-chain");
      setPendingTxHash(undefined);
      setIsPlacingBet(false);
    }
  }, [isConfirmed, isError, pendingTxHash]);

  const handleBet = async (outcomeIndex: number, amount: string) => {
    if (!address) {
      toast.error("Please connect your wallet first");
      return;
    }

    const betValue = parseFloat(amount);
    if (isNaN(betValue) || betValue <= 0) {
      toast.error("Please enter a valid bet amount");
      return;
    }

    setIsPlacingBet(true);

    try {
      const stakeWei = parseEther(amount);

      toast.info("Waiting for wallet confirmation...");

      const hash = await placeBet({
        fightId,
        marketIndex,
        outcomeIndex,
        stake: stakeWei,
        amount: stakeWei,
      });

      setPendingTxHash(hash);

      toast.loading("Transaction submitted, waiting for confirmation...", {
        id: hash,
      });

      if (outcomeIndex === 0) {
        setBetAmount1("");
      } else {
        setBetAmount2("");
      }
    } catch (error: any) {
      console.error("Bet error:", error);

      if (error.message.includes('User rejected') || error.code === 4001) {
        toast.error("Transaction rejected by user");
      } else {
        toast.error("Failed to place bet: " + (error.shortMessage || error.message || "Unknown error"));
      }

      setPendingTxHash(undefined);
      setIsPlacingBet(false);
    }
  };

  return (
    <Card className="fight-border bg-card/50 backdrop-blur-sm overflow-hidden animate-slide-up">
      <div className="p-6">
        <h3 className="text-2xl font-bold text-center mb-8 text-primary text-glow">
          {matchTitle}
        </h3>
        
        <div className="grid grid-cols-[1fr_auto_1fr] gap-6 items-center">
          <div className="space-y-4">
            <div className="relative group">
              <div className="absolute inset-0 bg-primary/20 rounded-lg blur-xl group-hover:bg-primary/30 transition-all duration-300" />
              <img
                src={fighter1.image}
                alt={fighter1.name}
                className="relative w-full aspect-square object-cover rounded-lg border-2 border-primary/50"
              />
            </div>
            <div className="text-center space-y-2">
              <h4 className="text-xl font-bold text-foreground">{fighter1.name}</h4>
              <p className="text-sm text-muted-foreground">Odds: {fighter1.odds}</p>
              <p className="text-xs text-muted-foreground">Total Bets: {fighter1.totalBets.toFixed(4)} ETH</p>
            </div>
            <div className="space-y-2">
              <Input
                type="number"
                placeholder="Bet Amount (ETH)"
                value={betAmount1}
                onChange={(e) => setBetAmount1(e.target.value)}
                className="bg-secondary/50 border-primary/30"
                disabled={isPlacingBet}
              />
              <Button
                onClick={() => handleBet(0, betAmount1)}
                className="w-full fight-glow bg-primary hover:bg-primary/90"
                disabled={isPlacingBet || !betAmount1 || isConfirming}
              >
                <Zap className="w-4 h-4 mr-2" />
                {isPlacingBet || isConfirming ? "Processing..." : "Place Bet"}
              </Button>
            </div>
          </div>

          <div className="flex flex-col items-center justify-center">
            <div className="relative">
              <div className="absolute inset-0 bg-primary/30 rounded-full blur-2xl animate-pulse-glow" />
              <div className="relative bg-gradient-to-br from-primary to-destructive p-6 rounded-full fight-border">
                <span className="text-4xl font-black text-primary-foreground drop-shadow-lg">
                  VS
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="relative group">
              <div className="absolute inset-0 bg-primary/20 rounded-lg blur-xl group-hover:bg-primary/30 transition-all duration-300" />
              <img
                src={fighter2.image}
                alt={fighter2.name}
                className="relative w-full aspect-square object-cover rounded-lg border-2 border-primary/50"
              />
            </div>
            <div className="text-center space-y-2">
              <h4 className="text-xl font-bold text-foreground">{fighter2.name}</h4>
              <p className="text-sm text-muted-foreground">Odds: {fighter2.odds}</p>
              <p className="text-xs text-muted-foreground">Total Bets: {fighter2.totalBets.toFixed(4)} ETH</p>
            </div>
            <div className="space-y-2">
              <Input
                type="number"
                placeholder="Bet Amount (ETH)"
                value={betAmount2}
                onChange={(e) => setBetAmount2(e.target.value)}
                className="bg-secondary/50 border-primary/30"
                disabled={isPlacingBet}
              />
              <Button
                onClick={() => handleBet(1, betAmount2)}
                className="w-full fight-glow bg-primary hover:bg-primary/90"
                disabled={isPlacingBet || !betAmount2 || isConfirming}
              >
                <Zap className="w-4 h-4 mr-2" />
                {isPlacingBet || isConfirming ? "Processing..." : "Place Bet"}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
};
