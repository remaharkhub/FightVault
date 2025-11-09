const hre = require("hardhat");

async function main() {
  console.log("🚀 Deploying CycloneOddsArena...");

  const CycloneOddsArena = await hre.ethers.getContractFactory("CycloneOddsArena");
  const arena = await CycloneOddsArena.deploy();

  await arena.waitForDeployment();

  const arenaAddress = await arena.getAddress();

  console.log("✅ CycloneOddsArena deployed to:", arenaAddress);

  console.log("\n📝 Next steps:");
  console.log(`  1. Update CYCLONE_ODDS_ARENA_ADDRESS in frontend/src/constants/contracts.ts to: ${arenaAddress}`);
  console.log("  2. Run: cd frontend && npm install && npm run dev");
  console.log("  3. Connect your wallet to Sepolia testnet");
  console.log("  4. Create an arena and test FHE encrypted weight betting!");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
