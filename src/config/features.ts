/**
 * Feature switches.
 *
 * PLC_LOGIC: control philosophy upload, ladder (LAD) for TIA Portal, SCL / ST code, the PLC package and the
 * AI assistant that edits that logic. Switched OFF - this is being built as a separate product; the code stays
 * in the repo. To bring it back set it to true here AND PLC_LOGIC_ENABLED=true in backend/.env.
 */
export const FEATURES = {
  PLC_LOGIC: false,
} as const;

export default FEATURES;
