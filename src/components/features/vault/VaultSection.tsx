import React, { useEffect, useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { useAccount, useReadContract, useWaitForTransactionReceipt, useWriteContract } from 'wagmi';
import { type Address, type BaseError, type Hex, formatUnits, parseUnits } from 'viem';
import {
  Check,
  ChevronDown,
  CircleHelp,
  ClipboardPaste,
  Copy,
  DollarSign,
  ExternalLink,
  Eye,
  EyeOff,
  Key,
  LockKeyhole,
  LockOpen,
} from 'lucide-react';
import { ACTION_BUTTON_CLASS } from '../../common/actionButtonClass';
import { BURN_BANK_VAULT_CONTRACTS } from '../../../config/contracts';
import { burnBankVaultAbi } from '../../../abis/burnBankVaultAbi';
import { getChainName, supportedChains } from '../../../config/chains';
import { calculateUsdValue } from '../../../utils/conversionHelpers';
import { useNativeUsdPrice } from '../../../hooks/useNativeUsdPrice';
import { generateVaultKey, hashVaultKey, parseVaultKey, type VaultKey } from '../../../utils/vaultKey';

const INPUT_CLASS =
  'w-full bg-zinc-950/80 border border-white/10 text-white text-md p-3 transition-colors duration-200 hover:border-pink-500 focus:ring-2 focus:ring-pink-500 focus:border-transparent focus:outline-none font-medium rounded-lg';
const AMOUNT_INPUT_CLASS = `${INPUT_CLASS} placeholder-white pt-1 pb-4 pr-12`;
// Value on top, caption underneath (like the amount fields), at the same 46px height as them.
const KEY_INPUT_CLASS = `${INPUT_CLASS} pt-2 pb-4 pr-10 font-mono text-sm truncate placeholder:font-sans placeholder:text-gray-500`;
// On the value line (not the field's middle), so the caption below can run the full width.
const FIELD_ICON_CLASS =
  'absolute right-3 top-2.5 text-gray-400 hover:text-pink-500 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer';
// Put the caption text in a <span className="truncate"> so it can never spill past the field.
const FIELD_CAPTION_CLASS =
  'absolute left-3 right-3 bottom-1 flex items-center gap-1 text-[11px] pointer-events-none';
// Caption wording steps down with the field's own width (container queries on the field wrapper,
// which is @container), so the longest version that fits is shown and nothing gets cut off.
const SECRET_KEY_CAPTIONS = [
  { text: "Secret · don't share", className: '@min-[150px]:hidden' },
  { text: "Secret · don't share yet", className: 'hidden @min-[150px]:inline @min-[240px]:hidden' },
  { text: "Secret key · don't share yet", className: 'hidden @min-[240px]:inline @min-[285px]:hidden' },
  { text: "Secret key · don't share until your challenge is met", className: 'hidden @min-[285px]:inline' },
];
const PUBLIC_HASH_CAPTIONS = [
  { text: 'Public · shareable', className: '@min-[150px]:hidden' },
  { text: 'Public · safe to share', className: 'hidden @min-[150px]:inline @min-[240px]:hidden' },
  { text: 'Public hash · safe to share anytime', className: 'hidden @min-[240px]:inline' },
];
// Sits in the button column under Create Key, so the column reads Create Key → key saved → Fund Vault.
// Same width as the action buttons above and below it.
const STEP_BOX_CLASS =
  'shrink-0 self-stretch inline-flex items-center justify-center gap-1.5 sm:gap-2 px-1.5 sm:px-3 rounded-xl border text-[13px] sm:text-sm font-medium whitespace-nowrap transition-colors w-[110px] sm:w-[156px]';

// Per-browser convenience only: whether the viewer left the vault panel open.
const VAULT_OPEN_STORAGE_KEY = 'shi4gud.vaultOpen';
// Deep link (app.shi4gud.com/#vault): opens the panel and scrolls to it. Also the panel's element id.
const VAULT_HASH = 'vault';

/** Starts open for a #vault link, otherwise as the viewer last left it. */
const readInitialOpen = (): boolean => {
  if (typeof window === 'undefined') return false;
  if (window.location.hash === `#${VAULT_HASH}`) return true;
  try {
    return window.localStorage.getItem(VAULT_OPEN_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
};

const errorText = (err: unknown) =>
  (err as BaseError)?.shortMessage || (err as Error)?.message || 'Unknown error';

const copyText = (text: string, label: string) =>
  navigator.clipboard.writeText(text).then(
    () => toast.success(`${label} copied.`),
    () => toast.error(`Failed to copy ${label.toLowerCase()}.`)
  );

interface VaultSectionProps {
  ktv2ContractAddress: Address | undefined;
  targetChainId: number | undefined;
  nativeCurrencySymbol: string;
  userNativeBalance: bigint | undefined;
  nativeDecimals: number | undefined;
  isConnected: boolean;
  refetchNativeBalance: () => void;
}

/**
 * Burn Bank Vault, in a collapsible panel.
 *
 * Create Key: makes a secret 32-byte key in the browser. Its keccak256 hash is
 *   the public value stored on-chain.
 * Fund Vault: fund(hash) with ETH. Only enabled for a freshly created key the
 *   user has confirmed saving, so nobody can fund a hash they hold no key for.
 * Unlock Vault: unlock(key, this bank). Anyone holding the key sends the whole
 *   vault into this Burn Bank's give(), once.
 *
 * The key is never stored: a funded vault whose key is lost is locked forever.
 */
const VaultSection: React.FC<VaultSectionProps> = ({
  ktv2ContractAddress,
  targetChainId,
  nativeCurrencySymbol,
  userNativeBalance,
  nativeDecimals,
  isConnected,
  refetchNativeBalance,
}) => {
  const { chain: connectedWalletChain } = useAccount();
  const vaultAddress = targetChainId ? BURN_BANK_VAULT_CONTRACTS[targetChainId] : undefined;
  const { ethPriceData, ethPriceDecimals } = useNativeUsdPrice(targetChainId);

  const [isOpen, setIsOpen] = useState(readInitialOpen);
  const vaultRef = useRef<HTMLDivElement>(null);

  // #vault on first load, or typed/clicked while the app is already open: open the panel and
  // bring it on screen (it sits below the fold, far down on phones). The browser can't jump to
  // it by itself because the vault renders after the page has loaded.
  useEffect(() => {
    const openFromHash = () => {
      if (window.location.hash !== `#${VAULT_HASH}`) return;
      setIsOpen(true);
      const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      requestAnimationFrame(() =>
        vaultRef.current?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' })
      );
    };
    openFromHash();
    window.addEventListener('hashchange', openFromHash);
    return () => window.removeEventListener('hashchange', openFromHash);
  }, []);

  // Key state is deliberately not reset when the bank changes: a vault is not
  // tied to a bank until it is unlocked. Collapsing the panel keeps it too.
  const [createdKey, setCreatedKey] = useState<VaultKey | null>(null);
  const [keySaved, setKeySaved] = useState(false);
  const [funded, setFunded] = useState<{ key: VaultKey; txHash: Hex } | null>(null);
  const [pendingFund, setPendingFund] = useState<{ key: VaultKey; txHash: Hex } | null>(null);
  const [fundAmount, setFundAmount] = useState('');
  const [unlockKeyInput, setUnlockKeyInput] = useState('');
  const [unlockTxHash, setUnlockTxHash] = useState<Hex | undefined>();

  const createdKeyHash = useMemo(() => (createdKey ? hashVaultKey(createdKey) : null), [createdKey]);
  const isCreatedKeyFunded = !!createdKey && funded?.key === createdKey;
  const isKeyReadyToFund = !!createdKey && keySaved && !isCreatedKeyFunded;

  const parsedUnlockKey = useMemo(() => parseVaultKey(unlockKeyInput), [unlockKeyInput]);
  const unlockKeyHash = useMemo(() => (parsedUnlockKey ? hashVaultKey(parsedUnlockKey) : null), [parsedUnlockKey]);

  const fundAmountUsd = useMemo(() => {
    if (!fundAmount || nativeDecimals === undefined || !(parseFloat(fundAmount) > 0)) return '';
    try {
      return calculateUsdValue(parseUnits(fundAmount, nativeDecimals), ethPriceData, ethPriceDecimals, nativeDecimals) ?? '';
    } catch {
      return '';
    }
  }, [fundAmount, nativeDecimals, ethPriceData, ethPriceDecimals]);

  // --- Reads backing the unlock checks ---
  const readEnabled = !!vaultAddress && !!targetChainId;
  const { data: isWhitelistedBank } = useReadContract({
    address: vaultAddress,
    abi: burnBankVaultAbi,
    functionName: 'banks',
    args: ktv2ContractAddress ? [ktv2ContractAddress] : undefined,
    chainId: targetChainId,
    query: { enabled: readEnabled && !!ktv2ContractAddress },
  });
  const { data: vaultForKey, refetch: refetchVaultForKey } = useReadContract({
    address: vaultAddress,
    abi: burnBankVaultAbi,
    functionName: 'vaults',
    args: unlockKeyHash ? [unlockKeyHash] : undefined,
    chainId: targetChainId,
    query: { enabled: readEnabled && !!unlockKeyHash },
  });
  // Catches someone pasting a vault's public hash where its key belongs.
  const { data: vaultIfInputIsHash } = useReadContract({
    address: vaultAddress,
    abi: burnBankVaultAbi,
    functionName: 'vaults',
    args: parsedUnlockKey ? [parsedUnlockKey] : undefined,
    chainId: targetChainId,
    query: { enabled: readEnabled && !!parsedUnlockKey },
  });

  // Live caption under the unlock field, so a wrong paste shows before anyone clicks.
  // `detail` is only shown from the sm breakpoint up, where the field is wide enough.
  const unlockStatus = useMemo((): { text: string; detail?: string; className: string } | null => {
    if (!unlockKeyInput.trim()) return null;
    if (!parsedUnlockKey) return { text: 'Not a valid key', detail: ': 0x + 64 characters', className: 'text-red-400' };
    if (vaultIfInputIsHash && vaultIfInputIsHash[1] > 0n) {
      return { text: "That's the public hash", detail: ', not the secret key', className: 'text-amber-400' };
    }
    if (!vaultForKey) return { text: 'Checking…', className: 'text-gray-500' };
    const [, amount, , spent] = vaultForKey;
    if (amount === 0n) return { text: 'No vault for this key', className: 'text-gray-400' };
    if (spent) return { text: 'Already unlocked', className: 'text-gray-400' };
    return {
      text: `Vault found · ${formatUnits(amount, nativeDecimals ?? 18)} ${nativeCurrencySymbol}`,
      className: 'text-emerald-400',
    };
  }, [unlockKeyInput, parsedUnlockKey, vaultIfInputIsHash, vaultForKey, nativeDecimals, nativeCurrencySymbol]);

  // --- Writes ---
  const { writeContractAsync: fundAsync, isPending: isFundWritePending } = useWriteContract();
  const { writeContractAsync: unlockAsync, isPending: isUnlockWritePending } = useWriteContract();

  const { isSuccess: isFundConfirmed, error: fundReceiptError } = useWaitForTransactionReceipt({
    hash: pendingFund?.txHash,
    chainId: targetChainId,
    query: { enabled: !!pendingFund },
  });
  const { isSuccess: isUnlockConfirmed, error: unlockReceiptError } = useWaitForTransactionReceipt({
    hash: unlockTxHash,
    chainId: targetChainId,
    query: { enabled: !!unlockTxHash },
  });

  const isFunding = isFundWritePending || !!pendingFund;
  const isUnlocking = isUnlockWritePending || !!unlockTxHash;

  useEffect(() => {
    if (!pendingFund) return;
    if (isFundConfirmed) {
      toast.dismiss('vaultFundWait');
      toast.success('Vault funded! Keep your secret key safe: it is the only way to unlock this vault.', {
        duration: 8000,
      });
      setFunded(pendingFund);
      setPendingFund(null);
      setFundAmount('');
      refetchNativeBalance();
    } else if (fundReceiptError) {
      toast.dismiss('vaultFundWait');
      toast.error(`Fund failed: ${errorText(fundReceiptError)}`);
      setPendingFund(null);
    }
  }, [pendingFund, isFundConfirmed, fundReceiptError, refetchNativeBalance]);

  useEffect(() => {
    if (!unlockTxHash) return;
    if (isUnlockConfirmed) {
      toast.dismiss('vaultUnlockWait');
      toast.success('Vault unlocked into this Burn Bank!');
      setUnlockKeyInput('');
      setUnlockTxHash(undefined);
      refetchVaultForKey();
    } else if (unlockReceiptError) {
      toast.dismiss('vaultUnlockWait');
      toast.error(`Unlock failed: ${errorText(unlockReceiptError)}`);
      setUnlockTxHash(undefined);
    }
  }, [unlockTxHash, isUnlockConfirmed, unlockReceiptError, refetchVaultForKey]);

  if (!vaultAddress) {
    return null;
  }

  const toggleOpen = () => {
    const next = !isOpen;
    setIsOpen(next);
    try {
      window.localStorage.setItem(VAULT_OPEN_STORAGE_KEY, next ? '1' : '0');
    } catch {
      // Storage unavailable (private window, blocked site data): the panel still works.
    }
  };

  const explorerTxUrl = (hash: Hex) => {
    const base = supportedChains.find((c) => c.id === targetChainId)?.blockExplorers?.default?.url;
    return `${base ?? 'https://etherscan.io'}/tx/${hash}`;
  };

  const handleCreateKey = () => {
    const key = generateVaultKey();
    setCreatedKey(key);
    setKeySaved(false);
    navigator.clipboard.writeText(key).then(
      () => toast.success('Secret key created and copied. Save it somewhere safe: it is the only way to unlock this vault.', { duration: 6000 }),
      () => toast.success('Secret key created. Copy it and save it somewhere safe before funding.', { duration: 6000 })
    );
  };

  const handleFundAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (/^\d*\.?\d*$/.test(e.target.value)) setFundAmount(e.target.value);
  };

  const handleFund = async () => {
    if (!createdKey || !createdKeyHash || isCreatedKeyFunded) {
      toast.error('Create a new key first. Each key funds exactly one vault.');
      return;
    }
    if (!keySaved) {
      toast.error('Save your secret key, then tick the box to confirm.');
      return;
    }
    if (!isConnected) {
      toast.error('Connect your wallet to fund the vault.');
      return;
    }
    if (connectedWalletChain?.id !== targetChainId) {
      toast.error(`Please switch your wallet to ${getChainName(targetChainId)} to fund.`);
      return;
    }
    if (userNativeBalance === undefined || nativeDecimals === undefined) {
      toast.error('Cannot determine your native token balance.');
      return;
    }
    let amount: bigint;
    try {
      amount = parseUnits(fundAmount, nativeDecimals);
    } catch {
      amount = 0n;
    }
    if (amount <= 0n) {
      toast.error('Enter an amount to fund.');
      return;
    }
    if (amount > userNativeBalance) {
      toast.error('Insufficient balance to fund this vault.');
      return;
    }

    const key = createdKey;
    const loadingToastId = toast.loading('Confirm the fund transaction in your wallet...');
    try {
      const txHash = await fundAsync({
        address: vaultAddress,
        abi: burnBankVaultAbi,
        functionName: 'fund',
        args: [createdKeyHash],
        value: amount,
        chainId: targetChainId,
      });
      toast.dismiss(loadingToastId);
      setPendingFund({ key, txHash });
      toast.loading('Fund transaction submitted! Waiting for confirmation...', { id: 'vaultFundWait' });
    } catch (err) {
      toast.dismiss(loadingToastId);
      toast.error(`Fund submission failed: ${errorText(err)}`);
    }
  };

  const handlePasteUnlockKey = async () => {
    try {
      setUnlockKeyInput((await navigator.clipboard.readText()).trim());
    } catch {
      toast.error('Could not read the clipboard. Paste the key manually.');
    }
  };

  const handleUnlock = async () => {
    if (!parsedUnlockKey) {
      toast.error('A vault key is 0x followed by 64 hex characters.');
      return;
    }
    if (!isConnected || !ktv2ContractAddress) {
      toast.error('Connect your wallet to unlock the vault.');
      return;
    }
    if (connectedWalletChain?.id !== targetChainId) {
      toast.error(`Please switch your wallet to ${getChainName(targetChainId)} to unlock.`);
      return;
    }
    if (isWhitelistedBank === false) {
      toast.error('The vault cannot unlock into this Burn Bank. Select an official Burn Bank.');
      return;
    }
    if (vaultForKey) {
      const [, amount, , spent] = vaultForKey;
      if (amount === 0n) {
        toast.error(
          vaultIfInputIsHash && vaultIfInputIsHash[1] > 0n
            ? "That is the vault's public hash. Unlocking needs the secret key behind it."
            : 'No vault is funded under this key.'
        );
        return;
      }
      if (spent) {
        toast.error('This vault was already unlocked.');
        return;
      }
    }

    const loadingToastId = toast.loading('Confirm the unlock transaction in your wallet...');
    try {
      const txHash = await unlockAsync({
        address: vaultAddress,
        abi: burnBankVaultAbi,
        functionName: 'unlock',
        args: [parsedUnlockKey, ktv2ContractAddress],
        chainId: targetChainId,
      });
      toast.dismiss(loadingToastId);
      setUnlockTxHash(txHash);
      toast.loading('Unlock transaction submitted! Waiting for confirmation...', { id: 'vaultUnlockWait' });
    } catch (err) {
      toast.dismiss(loadingToastId);
      toast.error(`Unlock submission failed: ${errorText(err)}`);
    }
  };

  const fundBlockedReason = !createdKey || isCreatedKeyFunded
    ? 'Create a key first'
    : !keySaved
      ? 'Save your secret key, then tick the box to confirm'
      : undefined;

  return (
    // data-vault-open lets Ktv2Dashboard stop matching the left panel's height while the panel is open.
    // scroll-mt clears the fixed header when a #vault link scrolls here.
    <div
      ref={vaultRef}
      id={VAULT_HASH}
      className="bg-white/5 border border-white/10 rounded-xl scroll-mt-24"
      data-vault-open={isOpen || undefined}
    >
      <button
        type="button"
        onClick={toggleOpen}
        aria-expanded={isOpen}
        aria-controls="burnBankVaultPanel"
        className="w-full flex items-center justify-between gap-2 px-2 py-3 sm:px-3 text-white hover:text-pink-400 transition-colors cursor-pointer"
      >
        <span className="inline-flex items-center gap-2 text-base font-medium">
          <LockKeyhole size={18} className="text-pink-500 shrink-0" />
          Burn Bank Vault
        </span>
        <ChevronDown
          size={18}
          className={`text-gray-400 shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      {isOpen && (
        <div id="burnBankVaultPanel" className="space-y-4 px-2 pb-2 sm:px-3 sm:pb-3">
          {/* Secret key + Create Key */}
          <div className="flex items-end space-x-2">
            <div className="relative grow min-w-0 @container">
              <input
                type="text"
                id="vaultCreatedKey"
                aria-label="Your secret key"
                aria-describedby={createdKey ? 'vaultSecretKeyCaption' : undefined}
                value={createdKey ?? ''}
                readOnly
                placeholder="Your secret key"
                className={KEY_INPUT_CLASS}
              />
              {createdKey && (
                <span id="vaultSecretKeyCaption" className={`${FIELD_CAPTION_CLASS} text-amber-400`}>
                  <EyeOff size={11} className="shrink-0" />
                  <span className="truncate">
                    {SECRET_KEY_CAPTIONS.map(({ text, className }) => (
                      <span key={text} className={className}>
                        {text}
                      </span>
                    ))}
                  </span>
                </span>
              )}
              <button
                type="button"
                onClick={() => createdKey && copyText(createdKey, 'Secret key')}
                disabled={!createdKey}
                title="Copy secret key"
                aria-label="Copy secret key"
                className={FIELD_ICON_CLASS}
              >
                <Copy size={16} />
              </button>
            </div>
            <button type="button" onClick={handleCreateKey} disabled={isFunding} className={ACTION_BUTTON_CLASS}>
              <Key size={16} className="shrink-0" />
              Create Key
            </button>
          </div>

          {/* Public hash + the "key saved" checkbox (or the funding receipt) */}
          {createdKey && createdKeyHash && (
            <div className="flex items-end space-x-2">
              <div className="relative grow min-w-0 @container">
                <input
                  type="text"
                  id="vaultPublicHash"
                  aria-label="Public hash"
                  aria-describedby="vaultPublicHashCaption"
                  value={createdKeyHash}
                  readOnly
                  className={`${KEY_INPUT_CLASS} text-gray-300`}
                />
                <span id="vaultPublicHashCaption" className={`${FIELD_CAPTION_CLASS} text-sky-400`}>
                  <Eye size={11} className="shrink-0" />
                  <span className="truncate">
                    {PUBLIC_HASH_CAPTIONS.map(({ text, className }) => (
                      <span key={text} className={className}>
                        {text}
                      </span>
                    ))}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => copyText(createdKeyHash, 'Public hash')}
                  title="Copy public hash"
                  aria-label="Copy public hash"
                  className={FIELD_ICON_CLASS}
                >
                  <Copy size={16} />
                </button>
              </div>
              {isCreatedKeyFunded && funded ? (
                <a
                  href={explorerTxUrl(funded.txHash)}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="View the funding transaction"
                  className={`${STEP_BOX_CLASS} border-emerald-500/40 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20`}
                >
                  <Check size={16} className="shrink-0" />
                  Funded
                  <ExternalLink size={13} className="shrink-0" />
                </a>
              ) : (
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={keySaved}
                  onClick={() => setKeySaved((saved) => !saved)}
                  disabled={isFunding}
                  title="Without your secret key, the ETH in this vault can never be unlocked"
                  className={`${STEP_BOX_CLASS} cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                    keySaved
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
                      : 'border-pink-500/50 bg-pink-500/10 text-white hover:bg-pink-500/20'
                  }`}
                >
                  <span
                    className={`flex items-center justify-center size-4 sm:size-4.5 shrink-0 rounded-md border-2 transition-colors ${
                      keySaved ? 'bg-emerald-500 border-emerald-500' : 'border-pink-400'
                    }`}
                  >
                    {keySaved && <Check size={12} strokeWidth={3} className="text-zinc-950" />}
                  </span>
                  {/* Shorter label on phones, where the box is narrow. */}
                  <span className="sm:hidden">Key saved</span>
                  <span className="hidden sm:inline">I saved my key</span>
                </button>
              )}
            </div>
          )}

          {/* Fund Vault */}
          <div className="flex items-end space-x-2">
            <div className="relative grow min-w-0">
              <input
                type="number"
                id="vaultFundAmount"
                aria-label="Amount to fund"
                value={fundAmount}
                onChange={handleFundAmountChange}
                placeholder="0.0"
                min="0"
                step="any"
                className={AMOUNT_INPUT_CLASS}
                disabled={isFunding || !isConnected}
              />
              <span className="absolute right-4 top-2 text-gray-400 text-sm pointer-events-none">
                {nativeCurrencySymbol}
              </span>
              {fundAmountUsd && parseFloat(fundAmountUsd) > 0 && (
                <span className="absolute left-3 bottom-1 text-[11px] text-gray-400 pointer-events-none">
                  ~${fundAmountUsd}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={handleFund}
              disabled={!isKeyReadyToFund || !isConnected || isFunding || !(parseFloat(fundAmount) > 0)}
              title={fundBlockedReason}
              className={ACTION_BUTTON_CLASS}
            >
              <DollarSign size={16} className="shrink-0" />
              {isFunding ? 'Funding...' : 'Fund Vault'}
            </button>
          </div>

          {/* Unlock Vault */}
          <div className="flex items-end space-x-2">
            <div className="relative grow min-w-0">
              <input
                type="text"
                id="vaultUnlockKey"
                aria-label="Secret key to unlock"
                aria-describedby={unlockStatus ? 'vaultUnlockStatus' : undefined}
                value={unlockKeyInput}
                onChange={(e) => setUnlockKeyInput(e.target.value)}
                placeholder="Paste secret key"
                autoComplete="off"
                spellCheck={false}
                className={KEY_INPUT_CLASS}
                disabled={isUnlocking || !isConnected}
              />
              {unlockStatus && (
                <span id="vaultUnlockStatus" aria-live="polite" className={`${FIELD_CAPTION_CLASS} ${unlockStatus.className}`}>
                  <span className="truncate">
                    {unlockStatus.text}
                    {unlockStatus.detail && <span className="hidden sm:inline">{unlockStatus.detail}</span>}
                  </span>
                </span>
              )}
              <button
                type="button"
                onClick={handlePasteUnlockKey}
                disabled={isUnlocking || !isConnected}
                title="Paste secret key"
                aria-label="Paste secret key"
                className={FIELD_ICON_CLASS}
              >
                <ClipboardPaste size={16} />
              </button>
            </div>
            <button
              type="button"
              onClick={handleUnlock}
              disabled={!isConnected || !unlockKeyInput.trim() || isUnlocking}
              title="Send the vault's ETH into this Burn Bank"
              className={ACTION_BUTTON_CLASS}
            >
              <LockOpen size={16} className="shrink-0" />
              {isUnlocking ? 'Unlocking...' : 'Unlock Vault'}
            </button>
          </div>

          {/* New tab on purpose: navigating away here would drop a key that was just created. */}
          <div className="flex justify-center -mt-1">
            <a
              href="/vaults"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs text-gray-400 hover:text-pink-400 transition-colors"
            >
              <CircleHelp size={13} className="shrink-0" />
              How vaults work
            </a>
          </div>
        </div>
      )}
    </div>
  );
};

export default VaultSection;
