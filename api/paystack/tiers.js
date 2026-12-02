// Ticket tiers for OOO 0x04: the server-side source of truth for prices.
// Nothing here is confirmed. Every amount is TBA (null = not on sale), so
// /pay/init refuses to start a payment until the owner sets a real amount.
// Do not copy 0x03 prices or perks into this table.
export const TIERS = {
  explorer: { id: 'explorer', name: 'Explorer Pass (TBA)', amountKobo: null, currency: 'NGN' },
  retreat: { id: 'retreat', name: 'Retreat Pass (TBA)', amountKobo: null, currency: 'NGN' }
};

export function findTier(id, tiers = TIERS) {
  if (typeof id !== 'string') return null;
  return Object.prototype.hasOwnProperty.call(tiers, id) ? tiers[id] : null;
}
