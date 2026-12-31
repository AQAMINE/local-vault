import { type ReactNode, useId } from "react";
import styles from "./BankCard.module.css";

export const CARD_ART_COUNT = 4;

/** Drawings for the card backgrounds. They are code, so no image is loaded. */
const DRAWINGS: readonly ((id: string) => ReactNode)[] = [
  // Zellige: a tiled pattern of eight-pointed stars.
  (id) => (
    <>
      <defs>
        <linearGradient id={`${id}-base`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1d2f86" />
          <stop offset="1" stopColor="#0c6f78" />
        </linearGradient>
        <pattern id={`${id}-tile`} width="54" height="54" patternUnits="userSpaceOnUse">
          <path d="M27 5 33 12.5 42.5 11.5 41.5 21 49 27 41.5 33 42.5 42.5 33 41.5 27 49 21 41.5 11.5 42.5 12.5 33 5 27 12.5 21 11.5 11.5 21 12.5Z" fill="#e2a63d" />
          <path d="M27 14 30.8 17.8 36.2 17.8 36.2 23.2 40 27 36.2 30.8 36.2 36.2 30.8 36.2 27 40 23.2 36.2 17.8 36.2 17.8 30.8 14 27 17.8 23.2 17.8 17.8 23.2 17.8Z" fill="#f4eddc" />
          <circle cx="27" cy="27" r="6" fill="#b3392f" />
          <path d="M0 0H9L0 9ZM54 0V9L45 0ZM0 54V45L9 54ZM54 54H45L54 45Z" fill="#2aa391" />
        </pattern>
        <linearGradient id={`${id}-fade`} x1="0" y1="0" x2="1" y2="0.7">
          <stop offset="0" stopColor="#15246b" stopOpacity="0.92" />
          <stop offset="1" stopColor="#15246b" stopOpacity="0.4" />
        </linearGradient>
      </defs>
      <rect width="340" height="214" fill={`url(#${id}-base)`} />
      <rect width="340" height="214" fill={`url(#${id}-tile)`} />
      <rect width="340" height="214" fill={`url(#${id}-fade)`} />
    </>
  ),
  // Atlas: snowy mountains over green hills.
  (id) => (
    <>
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1766b5" />
          <stop offset="1" stopColor="#8fd0ee" />
        </linearGradient>
      </defs>
      <rect width="340" height="214" fill={`url(#${id}-sky)`} />
      <path d="M0 132 46 96 78 116 132 66 170 104 214 58 262 108 300 84 340 116V214H0Z" fill="#6f93b4" />
      <path d="M132 66 148 82 138 86 128 80 116 92 110 87ZM214 58 236 81 222 80 212 88 200 80 190 83Z" fill="#fbfdff" />
      <path d="M214 58 262 108 300 84 340 116V214H232Z" fill="#587b9c" opacity="0.55" />
      <path d="M0 150C60 118 118 146 176 138S292 112 340 134V214H0Z" fill="#3f8d57" />
      <path d="M0 176C76 146 150 186 214 168S306 158 340 166V214H0Z" fill="#256b41" />
    </>
  ),
  // Dunes: the desert at sunset.
  (id) => (
    <>
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7c2f58" />
          <stop offset="0.75" stopColor="#ec8a4c" />
        </linearGradient>
      </defs>
      <rect width="340" height="214" fill={`url(#${id}-sky)`} />
      <circle cx="252" cy="82" r="32" fill="#ffd58a" />
      <path d="M0 136C70 88 128 130 184 124S288 92 340 118V214H0Z" fill="#cf6b3a" />
      <path d="M0 136C70 88 128 130 184 124 140 146 96 142 60 214H0Z" fill="#a94c2f" />
      <path d="M0 184C90 128 178 190 340 144V214H0Z" fill="#8a3a2b" />
      <path d="M118 166C184 168 254 168 340 144V214H190C176 190 150 176 118 166Z" fill="#6b2a26" />
    </>
  ),
  // Coast: the moon over the sea.
  (id) => (
    <>
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0b1430" />
          <stop offset="1" stopColor="#3f5aa0" />
        </linearGradient>
      </defs>
      <rect width="340" height="214" fill={`url(#${id}-sky)`} />
      <circle cx="248" cy="58" r="25" fill="#f3efdb" />
      <circle cx="238" cy="52" r="21" fill="#16224a" />
      <g fill="#dfe6ff">
        <circle cx="180" cy="34" r="1.6" />
        <circle cx="302" cy="38" r="1.4" />
        <circle cx="206" cy="84" r="1.2" />
        <circle cx="318" cy="88" r="1.7" />
        <circle cx="148" cy="66" r="1.2" />
      </g>
      <path d="M0 128C40 118 78 138 120 128S204 118 246 128 316 134 340 126V214H0Z" fill="#1e5b86" />
      <path d="M0 154C46 142 88 166 134 154S226 142 270 154 322 160 340 152V214H0Z" fill="#164a72" />
      <path d="M0 182C50 170 96 194 146 182S242 170 290 182 328 186 340 180V214H0Z" fill="#0f3857" />
    </>
  ),
];

/** A plain card in the chosen color, with soft waves so that it does not look flat. */
const plainDrawing = (id: string, color: string) => (
  <>
    <defs>
      <linearGradient id={`${id}-shade`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.16" />
        <stop offset="1" stopColor="#000000" stopOpacity="0.2" />
      </linearGradient>
    </defs>
    <rect width="340" height="214" fill={color} />
    <path d="M150 0C130 70 230 110 210 214H340V0Z" fill="#ffffff" opacity="0.08" />
    <path d="M230 0C210 80 310 120 280 214H340V0Z" fill="#000000" opacity="0.08" />
    <rect width="340" height="214" fill={`url(#${id}-shade)`} />
  </>
);

/** Draws the color, or one of the drawings if there is none. */
export function CardArt({ variant, color }: { variant: number; color: string }) {
  const id = useId();
  return (
    <svg
      className={styles.art}
      viewBox="0 0 340 214"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      {color ? plainDrawing(id, color) : DRAWINGS[variant % CARD_ART_COUNT]?.(id)}
    </svg>
  );
}
