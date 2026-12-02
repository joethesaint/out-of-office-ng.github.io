// Ticket tiers for OOO 0x04: the server-side source of truth for prices.
// Confirmed by J03: two tickets only. The site shows the same names and prices.
// Prices are in kobo (NGN 1 = 100 kobo). No perks until the owner confirms copy.
// Do not copy 0x03 tiers into this table.
export const TIERS = {
  standard: { id: 'standard', name: 'Standard Ticket', amountKobo: 1500000, currency: 'NGN' },
  couple: { id: 'couple', name: 'Couple Ticket', amountKobo: 3000000, currency: 'NGN' }
};

export function findTier(id, tiers = TIERS) {
  if (typeof id !== 'string') return null;
  return Object.prototype.hasOwnProperty.call(tiers, id) ? tiers[id] : null;
}
