import { FightCard } from "@/components/FightCard";
import { Shield, Lock, Eye, Calculator, TrendingUp } from "lucide-react";
import { ConnectButton } from '@rainbow-me/rainbowkit';
import { useListFights, useFightSummary, useMarketDetails } from "@/hooks/useFightVault";
import fighter1 from "@/assets/fighter-1.jpg";
import fighter2 from "@/assets/fighter-2.jpg";

const Index = () => {
  const { fightIds } = useListFights();

  const activeFightId = fightIds && fightIds.length > 0 ? fightIds[fightIds.length - 1] : null;
  const { fight } = useFightSummary(activeFightId || '');
  const { market } = useMarketDetails(activeFightId || '', 0);

  const displayFight = fight && market ? {
    fightId: activeFightId || '',
    fighter1: {
      id: 0,
      name: fight.fighterA,
      image: fight.fighterAImg || fighter1,
      odds: market.outcomes[0] && Number(market.outcomes[0].totalStake) > 0
        ? (Number(market.pool) / Number(market.outcomes[0].totalStake)).toFixed(2)
        : "0.00",
      totalBets: market.outcomes[0] ? Number(market.outcomes[0].totalStake) / 1e18 : 0,
    },
    fighter2: {
      id: 1,
      name: fight.fighterB,
      image: fight.fighterBImg || fighter2,
      odds: market.outcomes[1] && Number(market.outcomes[1].totalStake) > 0
        ? (Number(market.pool) / Number(market.outcomes[1].totalStake)).toFixed(2)
        : "0.00",
      totalBets: market.outcomes[1] ? Number(market.outcomes[1].totalStake) / 1e18 : 0,
    },
    matchTitle: `${fight.fighterA} vs ${fight.fighterB}`,
    marketIndex: 0,
  } : null;

  return (
    <div className="min-h-screen relative overflow-hidden">
      <div className="fixed inset-0 z-0">
        <video
          autoPlay
          loop
          muted
          playsInline
          className="w-full h-full object-cover"
        >
          <source
            src="https://hhr2x0it6lgt6k2a.public.blob.vercel-storage.com/landing/fight-landing.mp4"
            type="video/mp4"
          />
        </video>
        <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
      </div>

      <div className="relative z-10">
        <header className="container mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <img src="/fight.png" alt="FightVault" className="w-16 h-16" />
              <div>
                <h1 className="text-3xl font-black text-primary text-glow">
                  FightVault
                </h1>
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  <span className="inline-block w-2 h-2 bg-primary rounded-full animate-pulse" />
                  Privacy-Preserving UFC Betting with FHE
                </p>
              </div>
            </div>
            <ConnectButton />
          </div>
        </header>

        <main className="container mx-auto px-4 py-12">
          <div className="max-w-6xl mx-auto space-y-12">
            <div className="text-center space-y-4 animate-slide-up">
              <h2 className="text-5xl md:text-7xl font-black text-primary text-glow">
                UFC Betting Arena
              </h2>
              <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
                Decentralized UFC betting with Fully Homomorphic Encryption
              </p>
            </div>

            <div className="space-y-8">
              {displayFight ? (
                <FightCard
                  fightId={displayFight.fightId}
                  fighter1={displayFight.fighter1}
                  fighter2={displayFight.fighter2}
                  matchTitle={displayFight.matchTitle}
                  marketIndex={displayFight.marketIndex}
                />
              ) : (
                <div className="text-center text-muted-foreground py-12">
                  <p className="text-lg">No active fights available</p>
                  <p className="text-sm mt-2">Check back later for upcoming matches</p>
                </div>
              )}
            </div>

            {/* How It Works - FHE Explanation */}
            <div className="mt-20 space-y-8">
              <div className="text-center space-y-4">
                <h2 className="text-4xl md:text-5xl font-black text-primary text-glow">
                  How FHE Powers Privacy
                </h2>
                <p className="text-lg text-muted-foreground max-w-3xl mx-auto">
                  FightVault uses Zama&apos;s Fully Homomorphic Encryption (FHE) rails to keep your confidence weights private while still settling wagers on-chain. ETH transfers stay public for transparency, but your encrypted stake weight is never revealed—so rivals can&apos;t reverse-engineer your edge.
                </p>
              </div>

              <div className="grid md:grid-cols-2 gap-8">
                {/* The Problem */}
                <div className="bg-card/50 backdrop-blur-sm p-8 rounded-lg border border-destructive/30">
                  <div className="flex items-start gap-4">
                    <div className="p-3 bg-destructive/20 rounded-lg">
                      <Eye className="w-6 h-6 text-destructive" />
                    </div>
                    <div className="flex-1">
                      <h3 className="text-xl font-bold text-destructive mb-3">Without FHE</h3>
                      <ul className="space-y-2 text-sm text-muted-foreground">
                        <li className="flex items-start gap-2">
                          <span className="text-destructive mt-1">❌</span>
                          <span>Pure ETH betting exposes every wallet&rsquo;s stake and timing on-chain</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="text-destructive mt-1">❌</span>
                          <span>Competitors can mirror whales or fade them because strategy is visible in real time</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="text-destructive mt-1">❌</span>
                          <span>Market makers adjust odds immediately when a single large ticket hits</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="text-destructive mt-1">❌</span>
                          <span>There is no way to prove fairness while keeping allocations confidential</span>
                        </li>
                      </ul>
                    </div>
                  </div>
                </div>

                {/* The Solution */}
                <div className="bg-card/50 backdrop-blur-sm p-8 rounded-lg border border-primary/30">
                  <div className="flex items-start gap-4">
                    <div className="p-3 bg-primary/20 rounded-lg">
                      <Lock className="w-6 h-6 text-primary" />
                    </div>
                    <div className="flex-1">
                      <h3 className="text-xl font-bold text-primary mb-3">With FHE</h3>
                      <ul className="space-y-2 text-sm text-muted-foreground">
                        <li className="flex items-start gap-2">
                          <span className="text-primary mt-1">✅</span>
                          <span>Your confidence weight is encrypted locally before submission</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="text-primary mt-1">✅</span>
                          <span>The contract aggregates encrypted weights via FHE without ever decrypting them</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="text-primary mt-1">✅</span>
                          <span>Exposure charts stay private until reveal, but payouts remain verifiable</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="text-primary mt-1">✅</span>
                          <span>Only the bettor (or their relayer) can decrypt their stake weight for settlement proofs</span>
                        </li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>

              {/* How FHE Works in FightVault */}
              <div className="bg-gradient-to-br from-card/70 to-card/40 backdrop-blur-sm p-8 rounded-lg border border-primary/30">
                <h3 className="text-2xl font-bold text-primary mb-6 text-center">
                  FHE Workflow in FightVault
                </h3>
                <div className="grid md:grid-cols-4 gap-6">
                  <div className="text-center space-y-3">
                    <div className="mx-auto w-16 h-16 bg-primary/20 rounded-full flex items-center justify-center">
                      <Lock className="w-8 h-8 text-primary" />
                    </div>
                    <h4 className="font-bold text-foreground">1. Encrypt</h4>
                    <p className="text-sm text-muted-foreground">
                      Your stake weight is encrypted in-browser using Zama&apos;s relayer SDK (externalEuint64 handle)
                    </p>
                  </div>

                  <div className="text-center space-y-3">
                    <div className="mx-auto w-16 h-16 bg-primary/20 rounded-full flex items-center justify-center">
                      <TrendingUp className="w-8 h-8 text-primary" />
                    </div>
                    <h4 className="font-bold text-foreground">2. Submit</h4>
                    <p className="text-sm text-muted-foreground">
                      Ciphertext + proof are submitted with your ETH stake to the FightVault contract
                    </p>
                  </div>

                  <div className="text-center space-y-3">
                    <div className="mx-auto w-16 h-16 bg-primary/20 rounded-full flex items-center justify-center">
                      <Calculator className="w-8 h-8 text-primary" />
                    </div>
                    <h4 className="font-bold text-foreground">3. Compute</h4>
                    <p className="text-sm text-muted-foreground">
                      Smart contract adds/subtracts encrypted exposures per fighter while keeping handles private
                    </p>
                  </div>

                  <div className="text-center space-y-3">
                    <div className="mx-auto w-16 h-16 bg-primary/20 rounded-full flex items-center justify-center">
                      <Shield className="w-8 h-8 text-primary" />
                    </div>
                    <h4 className="font-bold text-foreground">4. Settle</h4>
                    <p className="text-sm text-muted-foreground">
                      Creators settle markets; bettors decrypt via proofs to claim payouts without exposing strategy
                    </p>
                  </div>
                </div>
              </div>

              {/* Key Benefits */}
              <div className="grid md:grid-cols-3 gap-6">
                <div className="bg-card/50 backdrop-blur-sm p-6 rounded-lg border border-primary/30">
                  <h3 className="text-xl font-bold text-primary mb-2">🔐 Strategy Protection</h3>
                  <p className="text-sm text-muted-foreground">
                    Your confidence weights stay encrypted on-chain. Only you can decrypt your betting strategy.
                  </p>
                </div>
                <div className="bg-card/50 backdrop-blur-sm p-6 rounded-lg border border-primary/30">
                  <h3 className="text-xl font-bold text-primary mb-2">⚡ Anti-Manipulation</h3>
                  <p className="text-sm text-muted-foreground">
                    Exposure levels remain hidden until settlement, preventing whales from influencing the market.
                  </p>
                </div>
                <div className="bg-card/50 backdrop-blur-sm p-6 rounded-lg border border-primary/30">
                  <h3 className="text-xl font-bold text-primary mb-2">🌐 Verifiable Fairness</h3>
                  <p className="text-sm text-muted-foreground">
                    ETH payouts are transparent on-chain while encrypted weights prove fair settlement.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default Index;
