import { FONT_CLASS_SIZES_PT, estimateTextEms } from "./fitText";

/*
 * Splits the VI incident details between the Report to Superintendent page and the
 * extra Incident Details page, putting as much on the first page as fits.
 *
 * The text is laid out like the browser lays out the textArea fields: whitespace
 * collapsed, uppercase, wrapped at spaces, `TEXT_AREA_WIDTH` wide, and with the fixed
 * font size and line height set on `.textArea` in svgPrint.scss. Keep these constants
 * in step with that class.
 */

// Width of the `.textArea` element, in viewBox units (CSS px inside the SVG).
export const TEXT_AREA_WIDTH = 120;
// font-size of `fontXXSmall`, the class the incident details fields use.
const FONT_SIZE_PT = FONT_CLASS_SIZES_PT.fontXXSmall;
const FONT_SIZE_UNITS = (FONT_SIZE_PT * 4) / 3;
// line-height set on `.textArea`.
export const LINE_HEIGHT = 1.2;
// font-family set on `.textArea`.
export const FONT_FAMILY = 'Roboto, Arial, Helvetica, sans-serif';

// Height of the ruled Incident Details area on each page, measured on the form images
// (MV2722_20250630.png: y 144 to 167; MV2722_20250630_Incident_Details.png: y 30 to 166),
// less a little room so the last line never touches the edge.
export const REPORT_AREA_HEIGHT = 22.5;
export const DETAILS_AREA_HEIGHT = 135;

// Lines are filled to at most this share of the width, so small differences between the
// measured and rendered widths cannot push a word onto an extra line.
const WIDTH_SAFETY = 0.97;

const linesThatFit = (height: number) =>
  Math.floor(height / (FONT_SIZE_UNITS * LINE_HEIGHT));

export const REPORT_MAX_LINES = linesThatFit(REPORT_AREA_HEIGHT);
export const DETAILS_MAX_LINES = linesThatFit(DETAILS_AREA_HEIGHT);

type Measure = (text: string) => number;

let canvasMeasure: Measure | null | undefined;

// Measures text in the font the browser will draw it with. Returns null where there is no
// canvas (tests, server rendering): the character-width estimate is used there instead.
const getCanvasMeasure = (): Measure | null => {
  if (canvasMeasure !== undefined) return canvasMeasure;
  canvasMeasure = null;
  try {
    if (typeof OffscreenCanvas !== "undefined") {
      const ctx = new OffscreenCanvas(1, 1).getContext("2d") as unknown as {
        font: string;
        measureText: (text: string) => { width: number };
      } | null;
      if (ctx) {
        // Measure at a large size and scale down, which avoids rounding at tiny sizes.
        ctx.font = `100px ${FONT_FAMILY}`;
        canvasMeasure = (text) =>
          (ctx.measureText(text).width / 100) * FONT_SIZE_UNITS;
      }
    }
  } catch {
    canvasMeasure = null;
  }
  return canvasMeasure;
};

const estimateMeasure: Measure = (text) => estimateTextEms(text) * FONT_SIZE_UNITS;

interface Word {
  text: string;
  start: number; // index of the word in the original text
  end: number; // index just past the word in the original text
}

/**
 * Index into `text` where the first `maxLines` lines end, wrapping words greedily as the
 * browser does. Returns text.length when everything fits.
 */
export const fitLines = (
  text: string,
  maxLines: number,
  measure: Measure,
  width = TEXT_AREA_WIDTH * WIDTH_SAFETY
): number => {
  const words: Word[] = [];
  const re = /\S+/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    words.push({ text: m[0].toUpperCase(), start: m.index, end: m.index + m[0].length });
  }
  const spaceWidth = measure(" ");
  let lines = 1;
  let lineWidth = 0;
  let fitEnd = 0;

  for (const word of words) {
    let w = measure(word.text);
    if (lineWidth > 0 && lineWidth + spaceWidth + w <= width) {
      lineWidth += spaceWidth + w;
    } else {
      if (lineWidth > 0) lines += 1;
      if (lines > maxLines) return fitEnd;
      // A word wider than the line is broken across lines (overflow-wrap: anywhere).
      if (w > width) {
        const extra = Math.ceil(w / width) - 1;
        if (lines + extra > maxLines) {
          // Fill the remaining lines with as much of the word as fits.
          const room = (maxLines - lines + 1) * width;
          let lo = 0;
          let hi = word.text.length;
          while (lo < hi) {
            const mid = Math.ceil((lo + hi) / 2);
            if (measure(word.text.slice(0, mid)) <= room) lo = mid;
            else hi = mid - 1;
          }
          return lo > 0 ? word.start + lo : fitEnd;
        }
        lines += extra;
        w -= extra * width;
      }
      lineWidth = w;
    }
    fitEnd = word.end;
  }
  return text.length;
};

const cache = new Map<string, [string, string]>();

/**
 * The incident details for the first page and for the extra page. The second part is
 * empty when everything fits on the first page, and the extra page is then not printed.
 *
 * Results are cached by text, so every caller sees the same split even if a web font
 * finishes loading between calls.
 */
export const splitIncidentDetails = (text: unknown): [string, string] => {
  if (typeof text !== "string" || !text.trim()) return ["", ""];
  const cached = cache.get(text);
  if (cached) return cached;

  const measure = getCanvasMeasure() ?? estimateMeasure;
  const end = fitLines(text, REPORT_MAX_LINES, measure);
  const result: [string, string] = [
    text.slice(0, end).trimEnd(),
    text.slice(end).trim(),
  ];
  if (cache.size > 50) cache.clear();
  cache.set(text, result);
  return result;
};

// For tests: forget cached splits and the canvas.
export const resetIncidentDetailsCache = () => {
  cache.clear();
  canvasMeasure = undefined;
};
