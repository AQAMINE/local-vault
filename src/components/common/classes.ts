/** Joins class names and skips the empty ones. */
export const classes = (...names: (string | false | undefined)[]) =>
  names.filter(Boolean).join(" ");
