import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  DollarSign,
  ExternalLink,
  Eye,
  EyeOff,
  Fingerprint,
  HeartHandshake,
  Key,
  LockOpen,
  ShieldCheck,
  TriangleAlert,
} from 'lucide-react';
import { BURN_BANK_VAULT_CONTRACTS } from '../config/contracts';

const VAULT_ADDRESS = BURN_BANK_VAULT_CONTRACTS[1]!;
const ETHERSCAN_READ_URL = `https://etherscan.io/address/${VAULT_ADDRESS}#readContract`;

const CARD_CLASS =
  'bg-linear-to-r from-[rgba(255,107,107,0.06)] to-[rgba(255,142,83,0.06)] p-4 sm:p-6 rounded-xl border border-[rgba(255,107,107,0.15)]';
const CARD_TITLE_CLASS = 'text-lg sm:text-xl font-semibold mb-3 sm:mb-4 text-white flex items-center gap-2';

const STEPS = [
  {
    icon: Key,
    title: 'Create Key',
    text: 'Makes a new secret key and its public hash in your browser. Nothing goes on the blockchain and it costs nothing. Save the key somewhere safe, then tick the box to confirm you saved it.',
  },
  {
    icon: DollarSign,
    title: 'Fund Vault',
    text: 'Sends your ETH to the vault together with the public hash. The ETH is now locked under that fingerprint. Your secret key never leaves your device.',
  },
  {
    icon: LockOpen,
    title: 'Unlock Vault',
    text: 'On the Burn Bank you want to support, paste a secret key. The contract checks its fingerprint and sends the whole vault to that Burn Bank as a donation.',
  },
];

const RULES = [
  'The ETH can never be withdrawn, not by you and not by the team. It can only go into an official Burn Bank.',
  'One key opens one vault, once, and the whole amount goes in one go.',
  'Once a key is public, anyone can unlock that vault and choose which official Burn Bank gets the ETH.',
  'Sending ETH straight to the vault address is refused, because it would have no key.',
];

const BEFORE_YOU_FUND = [
  'Save your secret key. If it is lost, the ETH is locked forever. There is no recovery.',
  'Only share the key when you want the vault opened.',
  'Unlocking needs the secret key, not the public hash. The app warns you if you paste the hash.',
  "The secret key is not your wallet's private key. This app never asks for your wallet's private key or recovery phrase, and nobody else should either.",
];

/** Public explainer for the Burn Bank Vault. Linked only from the vault panel, not from the header menu. */
const VaultsPage: React.FC = () => {
  return (
    <div style={{ paddingTop: '80px' }} className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 pb-6 sm:pb-8">
      <Link
        to="/"
        className="inline-flex items-center gap-2 text-orange-500 hover:text-orange-400 transition-colors mb-8 group"
      >
        <ArrowLeft className="w-5 h-5 transition-transform group-hover:-translate-x-1" />
        <span className="font-semibold">Return to App</span>
      </Link>

      <h1 className="font-bold text-3xl md:text-4xl mb-4 pb-2 leading-relaxed text-center">
        <span className="bg-linear-to-r from-pink-500 to-orange-500 bg-clip-text text-transparent">
          Burn Bank Vaults
        </span>
      </h1>
      <p className="text-center text-gray-300 text-base sm:text-lg mb-8 sm:mb-10 max-w-2xl mx-auto">
        A vault locks ETH under a secret key. When the key is used, the whole vault is donated to a Burn Bank.
        Nobody can ever take it back out.
      </p>

      <div className="space-y-4 sm:space-y-6">
        {/* Key and hash */}
        <section className={CARD_CLASS}>
          <h2 className={CARD_TITLE_CLASS}>
            <Fingerprint className="w-5 h-5 text-orange-500 shrink-0" />
            The key and the hash
          </h2>
          <p className="text-sm sm:text-base text-gray-300 mb-4">
            Think of a fingerprint lock. Every vault has two values.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
            <div className="rounded-lg border border-amber-400/30 bg-amber-400/5 p-3 sm:p-4">
              <p className="flex items-center gap-1.5 font-semibold text-amber-400 mb-1">
                <EyeOff className="w-4 h-4 shrink-0" /> Secret key
              </p>
              <p className="text-sm text-gray-300">
                A long random code: 0x followed by 64 characters. It is the finger: whoever has it can open the vault.
                Keep it private.
              </p>
            </div>
            <div className="rounded-lg border border-sky-400/30 bg-sky-400/5 p-3 sm:p-4">
              <p className="flex items-center gap-1.5 font-semibold text-sky-400 mb-1">
                <Eye className="w-4 h-4 shrink-0" /> Public hash
              </p>
              <p className="text-sm text-gray-300">
                The key's fingerprint. Anyone can make it from the key, but nobody can work out the key from it. Safe to
                share: it can't open anything.
              </p>
            </div>
          </div>
          <p className="text-sm sm:text-base text-gray-400">
            The vault only stores the fingerprint. To open it, someone shows the key, and the contract checks that the
            key's fingerprint matches.
          </p>
        </section>

        {/* The three buttons */}
        <section className={CARD_CLASS}>
          <h2 className={CARD_TITLE_CLASS}>How to use it</h2>
          <ol className="space-y-4">
            {STEPS.map(({ icon: Icon, title, text }, index) => (
              <li key={title} className="flex items-start gap-3">
                <span className="shrink-0 w-8 h-8 rounded-full bg-linear-to-r from-pink-500 to-orange-500 text-white font-semibold flex items-center justify-center">
                  {index + 1}
                </span>
                <div className="min-w-0">
                  <p className="font-semibold text-white flex items-center gap-1.5">
                    <Icon className="w-4 h-4 shrink-0" /> {title}
                  </p>
                  <p className="text-sm sm:text-base text-gray-300">{text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* Contract rules */}
        <section className={CARD_CLASS}>
          <h2 className={CARD_TITLE_CLASS}>
            <ShieldCheck className="w-5 h-5 text-green-400 shrink-0" />
            The rules
          </h2>
          <p className="text-sm sm:text-base text-gray-300 mb-3">
            These are built into the contract. Nobody can change them, including the team. The team only manages
            which Burn Banks are official.
          </p>
          <ul className="list-disc pl-5 space-y-2 text-sm sm:text-base text-gray-300">
            {RULES.map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
          </ul>
        </section>

        {/* Safety */}
        <section className="bg-amber-500/10 p-4 sm:p-6 rounded-xl border border-amber-500/30">
          <h2 className={CARD_TITLE_CLASS}>
            <TriangleAlert className="w-5 h-5 text-amber-400 shrink-0" />
            Before you fund
          </h2>
          <ul className="list-disc pl-5 space-y-2 text-sm sm:text-base text-gray-300">
            {BEFORE_YOU_FUND.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>

        {/* What vaults are for */}
        <section className={CARD_CLASS}>
          <h2 className={CARD_TITLE_CLASS}>
            <HeartHandshake className="w-5 h-5 text-pink-500 shrink-0" />
            What vaults are for
          </h2>
          <div className="space-y-3 text-sm sm:text-base text-gray-300">
            <p>Vaults provide a fun way to pledge donation matches and mobilize community participation.</p>
            <p>
              By locking ETH in a vault, donors can create incentives for others to participate, and help communities
              reach shared fundraising goals.
            </p>
            <p>
              <span className="font-semibold text-white">Built-in donor protection:</span> ETH locked in a vault can
              only be released to an official Burn Bank. It cannot be withdrawn or redirected to an individual wallet.
              This gives other donors confidence that pledged funds will support their intended charitable impact.
            </p>
          </div>
        </section>

        {/* Contract */}
        <section className={CARD_CLASS}>
          <h2 className={CARD_TITLE_CLASS}>The contract</h2>
          <p className="text-sm sm:text-base text-gray-300 mb-2">BurnBankVault on Ethereum mainnet:</p>
          <p className="font-mono text-xs sm:text-sm text-orange-400 break-all mb-3">{VAULT_ADDRESS}</p>
          <p className="text-sm sm:text-base text-gray-400 mb-4">
            You can check any vault yourself: on Etherscan's Read Contract tab, <code className="text-orange-400 bg-[rgba(0,0,0,0.3)] px-1.5 py-0.5 rounded">isUnlockable</code> with
            a public hash tells you whether that vault is funded and not opened yet.
          </p>
          <div className="flex flex-col sm:flex-row gap-3">
            <Link
              to={{ pathname: '/', hash: '#vault' }}
              className="inline-flex items-center justify-center text-center bg-linear-to-r from-pink-500 to-orange-500 text-white px-4 sm:px-6 py-2.5 sm:py-3 rounded-lg hover:opacity-90 transition-opacity font-semibold text-sm sm:text-base"
            >
              Open the vault
            </Link>
            <a
              href={ETHERSCAN_READ_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 text-center bg-linear-to-r from-[rgba(255,107,107,0.15)] to-[rgba(255,142,83,0.15)] border border-[rgba(255,107,107,0.3)] text-white px-4 sm:px-6 py-2.5 sm:py-3 rounded-lg hover:from-[rgba(255,107,107,0.25)] hover:to-[rgba(255,142,83,0.25)] transition-all font-semibold text-sm sm:text-base"
            >
              View on Etherscan <ExternalLink className="w-4 h-4 shrink-0" />
            </a>
          </div>
        </section>
      </div>
    </div>
  );
};

export default VaultsPage;
