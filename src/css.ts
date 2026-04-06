import type { Theme } from "./theme.js";

export type InterpolationValue = string | number | boolean | false | null | undefined;
export type Interpolation<Props extends object> =
  | InterpolationValue
  | ((props: Props & { theme: Theme }) => InterpolationValue);

export function parseTemplate<Props extends object>(
  strings: TemplateStringsArray,
  interpolations: Interpolation<Props>[],
  props: Props & { theme: Theme }
): string {
  return strings.reduce((acc, part, index) => {
    const maybeInterp = interpolations[index];
    if (maybeInterp === undefined) {
      return acc + part;
    }
    const value = typeof maybeInterp === "function" ? maybeInterp(props) : maybeInterp;
    return acc + part + (value ?? "");
  }, "");
}

export function compileCss(className: string, cssText: string): string[] {
  const classSelector = `.${className}`;
  const css = cssText.trim();
  if (!css) {
    return [];
  }

  const declarations: string[] = [];
  const nestedBlocks: string[] = [];

  let i = 0;
  while (i < css.length) {
    while (i < css.length && /\s/.test(css[i])) i++;
    if (i >= css.length) break;

    const nextOpen = css.indexOf("{", i);
    const nextSemi = css.indexOf(";", i);

    if (nextSemi !== -1 && (nextOpen === -1 || nextSemi < nextOpen)) {
      const decl = css.slice(i, nextSemi + 1).trim();
      if (decl) declarations.push(decl);
      i = nextSemi + 1;
      continue;
    }

    if (nextOpen !== -1) {
      const selector = css.slice(i, nextOpen).trim();
      let depth = 1;
      let j = nextOpen + 1;
      while (j < css.length && depth > 0) {
        if (css[j] === "{") depth++;
        if (css[j] === "}") depth--;
        j++;
      }

      const body = css.slice(nextOpen + 1, j - 1).trim();
      const resolvedSelector = selector.includes("&")
        ? selector.split("&").join(classSelector)
        : `${classSelector} ${selector}`;

      if (body) {
        nestedBlocks.push(`${resolvedSelector} { ${body} }`);
      }

      i = j;
      continue;
    }

    const tail = css.slice(i).trim();
    if (tail) declarations.push(tail.endsWith(";") ? tail : `${tail};`);
    break;
  }

  const rules: string[] = [];
  if (declarations.length > 0) {
    rules.push(`${classSelector} { ${declarations.join(" ")} }`);
  }
  rules.push(...nestedBlocks);
  return rules;
}
