import {
  fitTextProps,
  baseFontSizePt,
  estimateTextEms,
  MIN_FONT_SCALE,
} from "../src/print/fitText";

const PT_TO_UNITS = 4 / 3;
const widthOf = (text: string, pt: number) => estimateTextEms(text) * pt * PT_TO_UNITS;
const ptOf = (props: { style?: { fontSize?: unknown } }) =>
  parseFloat(String(props.style?.fontSize));

describe("baseFontSizePt", () => {
  it("reads the size of the font class", () => {
    expect(baseFontSizePt("fontSmall")).toBe(2.5);
    expect(baseFontSizePt("fontLarge uppercase")).toBe(4.5);
  });

  it("falls back to the small size without a font class", () => {
    expect(baseFontSizePt(undefined)).toBe(2.5);
    expect(baseFontSizePt("uppercase")).toBe(2.5);
  });
});

describe("fitTextProps", () => {
  it("does nothing when the field has no max_width", () => {
    expect(fitTextProps("A very long value ".repeat(20), undefined, "fontSmall")).toEqual({});
  });

  it("does nothing for empty text", () => {
    expect(fitTextProps("", 10, "fontSmall")).toEqual({});
    expect(fitTextProps(null, 10, "fontSmall")).toEqual({});
  });

  it("does nothing when the text fits", () => {
    expect(fitTextProps("SMITH, JOHN", 95, "fontSmall")).toEqual({});
  });

  it("shrinks the font evenly so the text fits", () => {
    const text = "VANDERHOOGENBAND-MACDONALDSON, ALEXANDRIA";
    const maxWidth = widthOf(text, 2.5) * 0.8;
    const props = fitTextProps(text, maxWidth, "fontSmall");

    expect(props.textLength).toBeUndefined();
    expect(ptOf(props)).toBeCloseTo(2.5 * 0.8, 2);
    expect(widthOf(text, ptOf(props))).toBeLessThanOrEqual(maxWidth + 0.01);
  });

  it("stops shrinking at the minimum scale and squeezes the rest", () => {
    const text = "1234 SOME VERY LONG STREET NAME, SOMEWHERE FAR AWAY, BC V8V 1A1";
    const maxWidth = widthOf(text, 2.5) * 0.3;
    const props = fitTextProps(text, maxWidth, "fontSmall");

    expect(ptOf(props)).toBeCloseTo(2.5 * MIN_FONT_SCALE, 3);
    expect(props.textLength).toBe(maxWidth);
    expect(props.lengthAdjust).toBe("spacingAndGlyphs");
  });

  it("measures uppercase-styled text as uppercase", () => {
    const text = "abcdefghij";
    const maxWidth = widthOf(text, 2.5) + 0.1;
    expect(fitTextProps(text, maxWidth, "fontSmall")).toEqual({});
    expect(fitTextProps(text, maxWidth, "fontSmall uppercase").style).toBeDefined();
  });

  it("uses the size of the field's font class", () => {
    const text = "ROYAL CANADIAN MOUNTED POLICE";
    const maxWidth = widthOf(text, 2.5);
    expect(fitTextProps(text, maxWidth, "fontSmall")).toEqual({});
    expect(fitTextProps(text, maxWidth, "fontMedium").style).toBeDefined();
  });
});
