import { Wix_Madefor_Display, Wix_Madefor_Text } from "next/font/google";

const display = Wix_Madefor_Display({
  subsets: ["latin"],
  variable: "--font-wix-display",
});
const text = Wix_Madefor_Text({
  subsets: ["latin"],
  variable: "--font-wix-text",
});

export const fontVariables = `${display.variable} ${text.variable}`;
