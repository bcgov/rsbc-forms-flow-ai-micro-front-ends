import type React from "react";

// Font sizes (in pt) of the classes in svgPrint.scss. Keep these in step with that file.
export const FONT_CLASS_SIZES_PT: Record<string, number> = {
  fontLarge: 4.5,
  fontMedium: 3,
  fontText: 3,
  fontSmall: 2.5,
  fontXSmall: 2,
  fontXXSmall: 1.75,
  fontXXXSmall: 1.25,
};

const DEFAULT_FONT_SIZE_PT = 2.5;

// CSS: 1pt = 4/3px, and in the SVG 1px = 1 viewBox unit.
const PT_TO_UNITS = 4 / 3;

// The smallest size text is shrunk to evenly, as a share of its normal size.
// Text that still does not fit at that size is also squeezed horizontally.
export const MIN_FONT_SCALE = 0.6;

// Leaves room for error in the width estimate, so text ends a little short of the box edge.
const SAFETY_MARGIN = 1.05;

// Approximate advance widths in Roboto (the page font), as a share of the font size.
const NARROW = new Set("iIjl1!|.,;:'`".split(""));
const WIDE = new Set("MWmw@%".split(""));

const charWidth = (ch: string): number => {
  if (ch === " ") return 0.25;
  if (NARROW.has(ch)) return 0.26;
  if (WIDE.has(ch)) return 0.85;
  if (/[0-9]/.test(ch)) return 0.56;
  if (/[A-Z]/.test(ch)) return 0.65;
  if (/[a-z]/.test(ch)) return 0.53;
  return 0.6;
};

// Estimates the width of a text, in units of its font size.
export const estimateTextEms = (text: string): number =>
  Array.from(text).reduce((sum, ch) => sum + charWidth(ch), 0) * SAFETY_MARGIN;

const classList = (classNames?: string): string[] =>
  (classNames || "").split(/\s+/).filter(Boolean);

// The field's normal font size in pt, taken from the last font class it lists.
export const baseFontSizePt = (classNames?: string): number => {
  const sizes = classList(classNames)
    .map((c) => FONT_CLASS_SIZES_PT[c])
    .filter((s) => s !== undefined);
  return sizes.length ? sizes[sizes.length - 1] : DEFAULT_FONT_SIZE_PT;
};

export interface FitTextProps {
  style?: React.CSSProperties;
  textLength?: number;
  lengthAdjust?: "spacingAndGlyphs";
}

/**
 * Props that keep a field's text within `maxWidth` (viewBox units) on the printed form.
 *
 * Text that fits is left alone. Longer text gets a smaller font size, shrinking it evenly.
 * If that would mean going below MIN_FONT_SCALE of the normal size, the text stays at that
 * size and is also squeezed horizontally to exactly `maxWidth` with SVG textLength.
 *
 * The result depends only on the text, so it also works when the form is rendered with
 * renderToString, where the text cannot be measured.
 */
export const fitTextProps = (
  text: unknown,
  maxWidth: number | undefined,
  classNames?: string
): FitTextProps => {
  if (!maxWidth || maxWidth <= 0 || text === null || text === undefined) return {};
  let str = String(text);
  if (!str) return {};
  if (classList(classNames).includes("uppercase")) str = str.toUpperCase();

  const basePt = baseFontSizePt(classNames);
  const estimatedWidth = estimateTextEms(str) * basePt * PT_TO_UNITS;
  if (estimatedWidth <= maxWidth) return {};

  const ratio = maxWidth / estimatedWidth;
  const scale = Math.max(ratio, MIN_FONT_SCALE);
  const props: FitTextProps = {
    style: { fontSize: `${Number((basePt * scale).toFixed(3))}pt` },
  };
  if (ratio < MIN_FONT_SCALE) {
    props.textLength = maxWidth;
    props.lengthAdjust = "spacingAndGlyphs";
  }
  return props;
};
