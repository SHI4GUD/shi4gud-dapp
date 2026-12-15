import React from 'react';
import { Info } from 'lucide-react';

/** Temporary notice shown while reward distributions are paused. */
const RewardsPausedNotice: React.FC = () => (
  <div
    role="status"
    className="w-full mb-8 flex items-center sm:justify-center gap-2 px-4 py-3 sm:px-5 rounded-xl border border-amber-400/25 bg-linear-to-r from-amber-400/10 via-orange-500/[0.07] to-amber-400/10 shadow-[0_0_24px_-8px_rgba(251,191,36,0.35)]"
  >
    <Info className="size-5 shrink-0 text-amber-400" aria-hidden="true" />
    <p className="text-sm sm:text-[15px] leading-snug text-zinc-200">
      <span className="block sm:inline mb-0.5 sm:mb-0 sm:mr-1.5 font-semibold text-amber-300">Updates in progress!</span>{' '}
      Reward distributions are paused. You may still stake and donate.
    </p>
  </div>
);

export default RewardsPausedNotice;
