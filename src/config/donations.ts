/**
 * Paste your wallet addresses here.
 * An empty string keeps the card visible and shows a setup hint instead of a copy button.
 *
 * Вставьте адреса кошельков. Пустая строка оставляет карточку и подсказку вместо кнопки копирования.
 */
export type DonationWallet = {
  id: string;
  asset: string;
  network: string;
  address: string;
};

export const donationWallets: DonationWallet[] = [
  {
    id: "usdt-trc20",
    asset: "USDT",
    network: "TRC20",
    address: "",
  },
  {
    id: "usdc-polygon",
    asset: "USDC",
    network: "Polygon",
    address: "",
  },
];
