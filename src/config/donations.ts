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
    address: "TJjR1pGsTeKVMQK7yx7XX7pr1PPK8VCeV3",
  },
  {
    id: "ton",
    asset: "TON",
    network: "The Open Network",
    address: "EQCA1BI4QRZ8qYmskSRDzJmkucGodYRTZCf_b9hckjla6dZl",
  },
  {
    id: "btc",
    asset: "BTC",
    network: "Bitcoin",
    address: "bc1quzydup2s6wy32fs3kkn7khqqpa5etdgrmuheau",
  },
];
