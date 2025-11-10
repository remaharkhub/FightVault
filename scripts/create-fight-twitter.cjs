const hre = require("hardhat");

async function main() {
  const contractAddress = "0x5B85DEA1C02578de5368ea48BA96EBE8225E3E36";
  console.log("🥊 Creating UFC fight with Twitter images...");

  const CycloneOddsArena = await hre.ethers.getContractFactory("CycloneOddsArena");
  const arena = await CycloneOddsArena.attach(contractAddress);

  // Twitter fighter images - Zhang Weili (red) vs Shevchenko (blue)
  const zhangWeiLiImg = "https://pbs.twimg.com/media/GjaKaLYbUAEPlEG?format=jpg&name=medium";
  const shevchenkImg = "https://pbs.twimg.com/media/G52fKaaWsAMzJSw?format=jpg&name=medium";

  const fightId = "zhang-vs-shevchenko-twitter-" + Date.now();
  const lockTime = Math.floor(Date.now() / 1000) + 30 * 24 * 60 * 60; // 30 days from now
  const houseFeeBps = 500; // 5% house fee

  console.log("\n📋 Fight Details:");
  console.log("  Fight ID:", fightId);
  console.log("  Fighter A (Red Corner): Zhang Weili");
  console.log("  Fighter B (Blue Corner): Valentina Shevchenko");
  console.log("  Weight Class: Women's Strawweight Championship");
  console.log("  Lock Time:", new Date(lockTime * 1000).toLocaleString());
  console.log("  Days until lock:", Math.round((lockTime * 1000 - Date.now()) / (1000 * 60 * 60 * 24)));
  console.log("  House Fee:", houseFeeBps / 100, "%");

  const tx = await arena.createFight(
    fightId,
    "Zhang Weili",
    "Valentina Shevchenko",
    zhangWeiLiImg,
    shevchenkImg,
    "Women's Strawweight Championship",
    lockTime,
    houseFeeBps
  );

  console.log("\n⏳ Transaction sent:", tx.hash);
  await tx.wait();
  console.log("✅ Fight created successfully!");

  // Add moneyline market
  console.log("\n💰 Adding moneyline market...");
  const minBet = hre.ethers.parseEther("0.001"); // 0.001 ETH minimum bet

  const marketTx = await arena.addMarket(
    fightId,
    "moneyline",
    "Who will win the championship fight?",
    minBet,
    ["Zhang Weili", "Valentina Shevchenko"]
  );

  console.log("⏳ Market transaction sent:", marketTx.hash);
  await marketTx.wait();
  console.log("✅ Moneyline market added!");

  console.log("\n🎉 Setup complete!");
  console.log("🌐 Visit http://localhost:5177 to see the fight and place bets!");
  console.log("\n📸 Fighter Images:");
  console.log("  🔴 Zhang Weili (Red Corner):", zhangWeiLiImg);
  console.log("  🔵 Shevchenko (Blue Corner):", shevchenkImg);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
