export const buttonBase =
  "inline-flex min-h-12 items-center justify-center gap-2 px-4 text-center text-base leading-tight transition active:translate-y-px disabled:cursor-not-allowed disabled:opacity-40";

export const buttonPrimary = `${buttonBase} bg-[#6366F1] font-bold text-white shadow-[0_0_20px_rgba(99,102,241,0.4)] hover:bg-[#4F46E5] hover:shadow-[0_0_25px_rgba(99,102,241,0.6)]`;

export const buttonGhost = `${buttonBase} border border-line bg-card text-fg`;

export const fieldClass =
  "min-h-12 w-full border border-line bg-card px-3 text-base text-fg outline-none";
