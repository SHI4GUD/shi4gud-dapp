/**
 * Gradient action button (Stake, Withdraw, Donate, Vault). One width so every input lines up.
 * Phones keep the original compact 110px button, so the inputs keep their room: the icon, text and
 * padding shrink to fit. From sm up the button widens to fit the full-size icon and text.
 * 46px tall, the same as the inputs next to it.
 */
export const ACTION_BUTTON_CLASS =
  'shrink-0 inline-flex items-center justify-center gap-1 sm:gap-1.5 px-1 sm:px-3 h-[46px] bg-linear-to-r from-pink-500 to-orange-500 text-white rounded-xl hover:opacity-90 transition-colors font-medium text-[13px] leading-5 sm:text-base sm:leading-6 whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer w-[110px] sm:w-[156px] [&>svg]:size-3.5 sm:[&>svg]:size-4';
