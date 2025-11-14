# FightVault

Privacy-preserving UFC betting platform powered by Zama's Fully Homomorphic Encryption (FHE).

## Demo Video

https://github.com/user-attachments/assets/vedio.mp4

Watch the full demo showcasing encrypted betting, privacy protection, and fair settlement in action.

## Live Demo

🌐 **Production**: https://fightvault.vercel.app

## Overview

FightVault enables decentralized UFC betting with complete privacy using Zama's fhEVM technology. Your betting weights remain encrypted on-chain throughout the entire process, preventing manipulation and protecting your strategy.

## Key Features

- **🔐 Privacy Protection**: Bet weights encrypted with FHE, only you hold the decryption key
- **⚡ Anti-Manipulation**: Hidden exposure levels prevent whales from influencing markets
- **🌐 Verifiable Fairness**: ETH payouts transparent on-chain while weights prove fair settlement
- **🥊 UFC Betting**: Support for moneyline, method, and custom betting markets
- **💰 Parimutuel System**: Prize pools distributed proportionally to winners

## Tech Stack

### Smart Contracts
- **Solidity**: ^0.8.24
- **Zama fhEVM**: v0.9.1 for Fully Homomorphic Encryption
- **Hardhat**: Development and deployment framework
- **OpenZeppelin**: Standard contract libraries

### Frontend
- **React 18** + **TypeScript**
- **Vite**: Build tool
- **Wagmi v2**: Ethereum React hooks
- **RainbowKit**: Wallet connection UI
- **Zama Relayer SDK**: 0.3.0-5 for client-side FHE encryption
- **Ant Design 5**: UI component library
- **Tailwind CSS**: Styling

## Project Structure

```
FightVault/
├── contracts/
│   └── CycloneOddsArena.sol    # Main smart contract
├── scripts/
│   ├── deploy.cjs               # Contract deployment
│   └── create-fight-twitter.cjs # Create test fight
├── frontend/
│   ├── src/
│   │   ├── components/          # React components
│   │   ├── hooks/               # Custom hooks
│   │   ├── lib/                 # Utilities (FHE, Wagmi)
│   │   ├── pages/               # Page components
│   │   ├── types/               # TypeScript types
│   │   └── constants/           # Contract ABI & addresses
│   └── public/                  # Static assets
└── vercel.json                  # Deployment config
```

## Getting Started

### Prerequisites

- Node.js >= 18
- npm or yarn
- MetaMask or compatible Web3 wallet
- Sepolia testnet ETH

### Installation

1. Clone the repository
```bash
git clone <repository-url>
cd FightVault
```

2. Install dependencies
```bash
# Install root dependencies
npm install

# Install frontend dependencies
cd frontend
npm install
```

3. Configure environment
```bash
# Copy example env file
cp .env.example .env

# Add your private key for deployment
PRIVATE_KEY=your_private_key_here
SEPOLIA_RPC_URL=https://ethereum-sepolia-rpc.publicnode.com
```

### Development

1. Start frontend dev server
```bash
cd frontend
npm run dev
```

2. Compile contracts
```bash
npm run compile
```

3. Deploy contract to Sepolia
```bash
SEPOLIA_RPC_URL="https://ethereum-sepolia-rpc.publicnode.com" PRIVATE_KEY="your_key" npx hardhat run scripts/deploy.cjs --network sepolia
```

4. Create test fight
```bash
SEPOLIA_RPC_URL="https://ethereum-sepolia-rpc.publicnode.com" PRIVATE_KEY="your_key" npx hardhat run scripts/create-fight-twitter.cjs --network sepolia
```

## How It Works

### FHE Workflow

1. **Encrypt**: User's bet weight encrypted in browser using Zama Relayer SDK
2. **Submit**: Ciphertext + proof submitted with ETH stake to smart contract
3. **Compute**: Contract adds encrypted weights without decryption
4. **Settle**: Winners calculated and distributed while preserving privacy

### Smart Contract Functions

- `createFight()`: Create new UFC fight card
- `addMarket()`: Add betting market to fight
- `placeBet()`: Place encrypted bet on outcome
- `adjustBet()`: Change bet before lock time
- `settleMarket()`: Settle market with winning outcome
- `claimPrize()`: Claim winnings after settlement

## Deployed Contract

- **Network**: Sepolia Testnet
- **Contract Address**: `0x5B85DEA1C02578de5368ea48BA96EBE8225E3E36`
- **Etherscan**: https://sepolia.etherscan.io/address/0x5B85DEA1C02578de5368ea48BA96EBE8225E3E36

## License

MIT

## Built With

- [Zama fhEVM](https://github.com/zama-ai/fhevm) - Fully Homomorphic Encryption for Ethereum
- [Hardhat](https://hardhat.org/) - Ethereum development environment
- [Wagmi](https://wagmi.sh/) - React hooks for Ethereum
- [RainbowKit](https://www.rainbowkit.com/) - Wallet connection kit
