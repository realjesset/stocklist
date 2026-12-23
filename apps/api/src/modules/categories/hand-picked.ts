import type { HandPickedId } from "../../providers/contract";

/** The categories no fund stands for: funds themselves. Most important first. */
export const HAND_PICKED: Record<HandPickedId, readonly string[]> = {
  etfs: [
    "VOO",
    "VTI",
    "QQQ",
    "VXUS",
    "VT",
    "DIA",
    "IWM",
    "VEA",
    "VWO",
    "SCHD",
    "VUG",
    "VTV",
  ],
  bonds: [
    "BND",
    "AGG",
    "BNDX",
    "TLT",
    "IEF",
    "SHY",
    "SGOV",
    "LQD",
    "HYG",
    "MUB",
    "TIP",
    "EMB",
  ],
};
