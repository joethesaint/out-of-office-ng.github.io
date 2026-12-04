// Plain messages for a pass lookup. Shared by the checkout return and "Find my pass".
export const VERIFY_UNREACHABLE = 'We could not reach the pass service. Try again in a minute.';
export const VERIFY_FALLBACK =
  'We could not confirm this payment yet. Try again in a minute, or contact the organisers with your reference.';

export const VERIFY_MESSAGES = {
  payment_not_successful: 'This payment did not go through. No pass was issued.',
  amount_mismatch: 'The payment did not match the pass price, so no pass was issued. Contact the organisers with your reference.',
  unknown_reference: 'We have no record of this payment, so no pass was issued.'
};
