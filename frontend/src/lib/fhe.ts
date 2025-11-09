import { getAddress, bytesToHex } from "viem";

declare global {
  interface Window {
    RelayerSDK?: any;
    relayerSDK?: any;
    ethereum?: any;
    okxwallet?: any;
  }
}

let relayerInstance: any = null;

const getSDK = (): any => {
  if (typeof window === 'undefined') {
    throw new Error('FHE SDK requires browser environment');
  }

  const sdk = window.RelayerSDK || window.relayerSDK;

  if (!sdk) {
    throw new Error('RelayerSDK not loaded. Please ensure the script tag is in your HTML.');
  }

  return sdk;
};

async function ensureRelayer() {
  if (relayerInstance) return relayerInstance;

  if (typeof window === "undefined") {
    throw new Error("Window not available");
  }

  const provider = window.ethereum || window.okxwallet?.provider || window.okxwallet;

  if (!provider) {
    throw new Error("No Ethereum provider found. Please connect your wallet first.");
  }

  try {
    const sdk = getSDK();
    const { initSDK, createInstance, SepoliaConfig } = sdk;

    await initSDK();

    const config = { ...SepoliaConfig, network: provider };
    relayerInstance = await createInstance(config);

    return relayerInstance;
  } catch (error) {
    throw error;
  }
}

export async function encryptStake(params: {
  stake: bigint;
  userAddress: string;
  contractAddress: string;
}): Promise<{ ciphertext: `0x${string}`; proof: `0x${string}` }> {
  const relayer = await ensureRelayer();

  try {
    const contract = getAddress(params.contractAddress);
    const input = relayer.createEncryptedInput(contract, params.userAddress);

    input.add64(params.stake);

    const { handles, inputProof } = await input.encrypt();

    const handle = bytesToHex(handles[0]) as `0x${string}`;
    const proof = bytesToHex(inputProof) as `0x${string}`;

    return { ciphertext: handle, proof };
  } catch (error) {
    throw new Error(`Failed to encrypt stake: ${error instanceof Error ? error.message : String(error)}`);
  }
}

export async function getUserStakeValue(handle: `0x${string}`): Promise<number> {
  const relayer = await ensureRelayer();

  try {
    const result = await relayer.publicDecrypt([handle]);
    const clearValues = result.clearValues || result.values || {};
    const decoded = clearValues[handle] ?? 0;

    return Number(decoded);
  } catch (error) {
    throw error;
  }
}
