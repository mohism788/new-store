import { IBM_Plex_Sans_Arabic, Instrument_Serif, Noto_Naskh_Arabic } from "next/font/google";

/** Interface text: one family drawn for both Arabic and Latin. */
export const plex = IBM_Plex_Sans_Arabic({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600"],
  variable: "--font-plex",
  display: "swap",
});

/** Large headlines in English. */
export const instrument = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal"],
  variable: "--font-instrument",
  display: "swap",
});

/** Large headlines in Arabic (Instrument Serif has no Arabic letters, so the browser falls back to this). */
export const naskh = Noto_Naskh_Arabic({
  subsets: ["arabic"],
  weight: ["500"],
  variable: "--font-naskh",
  display: "swap",
});

export const fontVariables = `${plex.variable} ${instrument.variable} ${naskh.variable}`;
