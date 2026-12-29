interface IconInfo {
  /** Saved in the vault, so never rename one. */
  readonly id: string;
  readonly label: string;
  /** More words that find this icon in the search. */
  readonly keywords: string;
}

export interface BrandIcon extends IconInfo {
  readonly color: string;
  /** Drawn on a grid of 24 by 24, like the shapes of the general icons. */
  readonly path: string;
}

export interface GeneralIcon extends IconInfo {
  readonly shapes: readonly (readonly [
    tag: string,
    attributes: Readonly<Record<string, string>>,
  ])[];
}
