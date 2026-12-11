import { bytesToHex, isHex, keccak256, size, type Hex } from 'viem';

/**
 * Burn Bank Vault keys.
 *
 *   key  = 32 random bytes, kept secret
 *   hash = keccak256(key), public: what fund(keyHash) stores on-chain
 *
 * unlock(key, bank) re-hashes the key on-chain, so the key is never sent to
 * fund() and the hash is never sent to unlock().
 */
export type VaultKey = Hex;

/** 32 bytes from the browser's cryptographically secure random generator. */
export const generateVaultKey = (): VaultKey =>
  bytesToHex(crypto.getRandomValues(new Uint8Array(32)));

/**
 * keccak256(abi.encodePacked(key)); for a bytes32 that is keccak256 of the raw
 * 32 bytes. Same as the contract's hashKey().
 */
export const hashVaultKey = (key: VaultKey): Hex => keccak256(key);

/** 64 hex characters, with or without 0x. Returns the key in lowercase, or null if invalid. */
export const parseVaultKey = (value: string): VaultKey | null => {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const hex = (trimmed.startsWith('0x') ? trimmed : `0x${trimmed}`) as Hex;
  if (!isHex(hex) || size(hex) !== 32) return null;
  return hex.toLowerCase() as VaultKey;
};
