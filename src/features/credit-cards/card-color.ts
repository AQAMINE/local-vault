type Color = readonly [red: number, green: number, blue: number];

/** How far apart two shades of one card can be, because of light and shadow. */
const SAME_COLOR = 45;

const distance = (a: Color, b: Color) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

const average = (colors: readonly Color[], part: 0 | 1 | 2) =>
  Math.round(colors.reduce((sum, color) => sum + color[part], 0) / colors.length);

/**
 * Finds the color that covers the most, so the text, the chip and the logo do not
 * change it. Takes the red, green, blue and alpha values of a very small image.
 */
export function mainColor(pixels: ArrayLike<number>): string {
  const colors: Color[] = [];
  for (let i = 0; i + 3 < pixels.length; i += 4) {
    colors.push([pixels[i] ?? 0, pixels[i + 1] ?? 0, pixels[i + 2] ?? 0]);
  }
  let largest: Color[] = [];
  for (const color of colors) {
    const similar = colors.filter((other) => distance(color, other) < SAME_COLOR);
    if (similar.length > largest.length) largest = similar;
  }
  return `#${([0, 1, 2] as const)
    .map((part) => average(largest, part).toString(16).padStart(2, "0"))
    .join("")}`;
}
