import {
  fitLines,
  splitIncidentDetails,
  resetIncidentDetailsCache,
  REPORT_MAX_LINES,
  DETAILS_MAX_LINES,
  TEXT_AREA_WIDTH,
} from "../src/print/incidentDetails";

// A fixed-width font makes the expected wrapping easy to work out: every character is 1 wide.
const mono = (text: string) => text.length;

describe("fitLines", () => {
  it("returns the whole length when the text fits", () => {
    expect(fitLines("one two three", 1, mono, 20)).toBe(13);
  });

  it("wraps at spaces and stops after the last full line", () => {
    // width 9: "aaaa bbbb" | "cccc dddd" | "eeee"
    const text = "aaaa bbbb cccc dddd eeee";
    expect(fitLines(text, 2, mono, 9)).toBe("aaaa bbbb cccc dddd".length);
    expect(fitLines(text, 1, mono, 9)).toBe("aaaa bbbb".length);
  });

  it("never splits a word that fits on a line", () => {
    const text = "aaaa bbbbbbbb";
    expect(fitLines(text, 1, mono, 10)).toBe(4);
  });

  it("treats runs of whitespace and newlines as one space, as the browser does", () => {
    const text = "aaaa\n\n   bbbb cccc";
    expect(fitLines(text, 1, mono, 9)).toBe("aaaa\n\n   bbbb".length);
  });

  it("breaks a word longer than a line, and cuts it to fill the last line", () => {
    const text = "x".repeat(25);
    expect(fitLines(text, 2, mono, 10)).toBe(20);
    expect(fitLines("ab " + "x".repeat(25), 3, mono, 10)).toBe(3 + 20);
  });
});

describe("splitIncidentDetails", () => {
  beforeEach(() => resetIncidentDetailsCache());

  it("leaves short text on the first page", () => {
    expect(splitIncidentDetails("A short detail")).toEqual(["A short detail", ""]);
  });

  it("returns empty parts for empty or missing text", () => {
    expect(splitIncidentDetails("")).toEqual(["", ""]);
    expect(splitIncidentDetails(undefined)).toEqual(["", ""]);
  });

  it("splits between words and loses no text", () => {
    const words = Array.from({ length: 200 }, (_, i) => `WORD${i}`);
    const text = words.join(" ");
    const [first, rest] = splitIncidentDetails(text);

    expect(rest).not.toBe("");
    expect(`${first} ${rest}`).toBe(text);
    expect(words).toContain(first.split(" ").pop());
    expect(words).toContain(rest.split(" ")[0]);
  });

  it("fits more than 500 characters of ordinary text on the first page", () => {
    const sentence = "THE DRIVER WAS OBSERVED WEAVING BETWEEN LANES ON DOUGLAS STREET. ";
    const [first] = splitIncidentDetails(sentence.repeat(20));
    expect(first.length).toBeGreaterThan(500);
  });

  it("puts no more on the first page than fits in its lines", () => {
    const sentence = "THE DRIVER WAS OBSERVED WEAVING BETWEEN LANES ON DOUGLAS STREET. ";
    const [first] = splitIncidentDetails(sentence.repeat(20));
    // The widest plausible capital letter in Roboto/Arial is under 1em;
    // the 1.75pt font is 2.33 units, so no line holds more than about 120 / 1.2 characters.
    expect(first.length).toBeLessThan(REPORT_MAX_LINES * (TEXT_AREA_WIDTH / 1.2));
  });

  it("uses the area of the form pages", () => {
    expect(REPORT_MAX_LINES).toBe(8);
    expect(DETAILS_MAX_LINES).toBe(48);
  });
});
