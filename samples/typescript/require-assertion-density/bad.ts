// Money math with no checks on its inputs. The baseline is fine with it.
export function applyPayout(bet, multiplier) {
  const gross = bet * multiplier;
  const net = gross - gross * 0.05;
  return Math.round(net);
}
