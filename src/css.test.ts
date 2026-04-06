import { describe, expect, it } from "vitest";
import { compileCss, parseTemplate } from "./css.js";

describe("parseTemplate", () => {
  it("resolves interpolations from values and functions", () => {
    const css = parseTemplate(
      ["color: ", "; font-size: ", ";"] as unknown as TemplateStringsArray,
      [(props) => (props.theme.primary ? "blue" : "red"), 16],
      { theme: { primary: true } }
    );

    expect(css).toContain("color: blue");
    expect(css).toContain("font-size: 16");
  });
});

describe("compileCss", () => {
  it("compiles declarations and nested selectors", () => {
    const rules = compileCss(
      "ic-1",
      `
        color: red;
        &:hover { color: blue; }
        & span { font-size: 12px; }
      `
    );

    expect(rules[0]).toContain(".ic-1");
    expect(rules[1]).toContain(".ic-1:hover");
    expect(rules[2]).toContain(".ic-1 span");
  });
});
