import { Address } from "viem";
import contractJson from "../../../artifacts/contracts/CycloneOddsArena.sol/CycloneOddsArena.json";

export const FIGHT_VAULT_ADDRESS: Address =
  "0x5B85DEA1C02578de5368ea48BA96EBE8225E3E36";

export const FIGHT_VAULT_ABI = contractJson.abi as const;
