import React from "react";
import { compileCss, parseTemplate, type Interpolation } from "./css.js";
import { useStyleTarget } from "./sheet.js";
import { useTheme } from "./theme.js";

type PropsOf<Tag extends React.ElementType> = React.ComponentPropsWithoutRef<Tag>;
type PolymorphicProps<Tag extends React.ElementType, OwnProps extends object> = OwnProps & {
  as?: Tag;
  className?: string;
} & Omit<PropsOf<Tag>, keyof OwnProps | "as" | "className">;

type StyledComponent<DefaultTag extends React.ElementType, OwnProps extends object> = <
  Tag extends React.ElementType = DefaultTag
>(
  props: PolymorphicProps<Tag, OwnProps> & {
    ref?: React.Ref<React.ElementRef<Tag>>;
  }
) => React.ReactElement | null;

type StyledTagBuilder<DefaultTag extends React.ElementType, BaseProps extends object> = <
  ExtraProps extends object = {}
>(
  strings: TemplateStringsArray,
  ...interpolations: Interpolation<BaseProps & ExtraProps>[]
) => StyledComponent<DefaultTag, BaseProps & ExtraProps>;

type StyledFactory = {
  <Tag extends React.ElementType>(tag: Tag): StyledTagBuilder<Tag, PropsOf<Tag>>;
} & {
  [K in keyof JSX.IntrinsicElements]: StyledTagBuilder<K, JSX.IntrinsicElements[K]>;
};

const cssToClassCache = new Map<string, string>();
const injectedClassNames = new Set<string>();
const globallyInjectedRules = new Set<string>();
let classCounter = 0;
let keyframeCounter = 0;
let globalStyleElement: HTMLStyleElement | null = null;

const tags = [
  "div",
  "button",
  "span",
  "h1",
  "h2",
  "h3",
  "p",
  "a",
  "input",
  "label",
  "ul",
  "li",
  "section",
  "article",
  "header",
  "footer",
] as const;

function generateClassName(): string {
  return `ic-${(classCounter++).toString(36)}`;
}

function injectRulesForClass(className: string, css: string, insertRule: (rule: string) => void): void {
  if (injectedClassNames.has(className)) {
    return;
  }
  const compiledRules = compileCss(className, css);
  for (const rule of compiledRules) {
    insertRule(rule);
  }
  injectedClassNames.add(className);
}

function splitTopLevelRules(css: string): string[] {
  const rules: string[] = [];
  let depth = 0;
  let start = 0;

  for (let i = 0; i < css.length; i++) {
    if (css[i] === "{") depth++;
    if (css[i] === "}") depth--;
    if (depth === 0 && css[i] === "}") {
      const rule = css.slice(start, i + 1).trim();
      if (rule) rules.push(rule);
      start = i + 1;
    }
  }

  const tail = css.slice(start).trim();
  if (tail) rules.push(tail);
  return rules;
}

function ensureGlobalStyleSheet(): CSSStyleSheet | null {
  if (typeof document === "undefined") {
    return null;
  }
  if (!globalStyleElement) {
    globalStyleElement = document.createElement("style");
    globalStyleElement.setAttribute("data-innercss-global", "true");
    document.head.appendChild(globalStyleElement);
  }
  return globalStyleElement.sheet;
}

function omitTransientProps(props: Record<string, unknown>): Record<string, unknown> {
  const next: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(props)) {
    if (key.startsWith("$")) {
      continue;
    }
    next[key] = value;
  }
  return next;
}

function createStyledTag<DefaultTag extends React.ElementType, BaseProps extends object>(
  defaultTag: DefaultTag
): StyledTagBuilder<DefaultTag, BaseProps> {
  return function styledBuilder<ExtraProps extends object = {}>(
    strings: TemplateStringsArray,
    ...interpolations: Interpolation<BaseProps & ExtraProps>[]
  ) {
    const Forwarded = React.forwardRef<unknown, object>((rawProps, ref) => {
        const props = rawProps as PolymorphicProps<DefaultTag, BaseProps & ExtraProps>;
        const theme = useTheme();
        const styleTarget = useStyleTarget();
        const runtimeProps = { ...props, theme } as BaseProps & ExtraProps & {
          theme: ReturnType<typeof useTheme>;
        };

        const css = parseTemplate(strings, interpolations, runtimeProps);

        let className = cssToClassCache.get(css);
        if (!className) {
          className = generateClassName();
          cssToClassCache.set(css, className);
        }

        if (styleTarget) {
          injectRulesForClass(className, css, styleTarget.insertRule);
        }

        const incomingClassName = props.className;
        const mergedClassName = [incomingClassName, className]
          .filter(Boolean)
          .join(" ");
        const nextTag = (props.as ?? defaultTag) as React.ElementType;
        const { as: _ignoredAs, ...rest } = props;
        const cleanProps = omitTransientProps(rest as Record<string, unknown>);

        return React.createElement(nextTag, {
          ...cleanProps,
          ref,
          className: mergedClassName,
        });
      });

    Forwarded.displayName =
      typeof defaultTag === "string" ? `styled.${defaultTag}` : "StyledComponent";

    return Forwarded as unknown as StyledComponent<DefaultTag, BaseProps & ExtraProps>;
  };
}

const styledBase = ((tag: React.ElementType) =>
  createStyledTag(tag as React.ElementType)) as StyledFactory;

for (const tag of tags) {
  styledBase[tag] = createStyledTag(tag);
}

export const styled = styledBase;

export function createGlobalStyle(
  strings: TemplateStringsArray,
  ...interpolations: Interpolation<object>[]
): React.FC {
  const GlobalStyle: React.FC = () => {
    const theme = useTheme();
    const styleTarget = useStyleTarget();
    if (!styleTarget) {
      return null;
    }

    const css = parseTemplate(strings, interpolations, { theme });
    const ruleKey = `global:${css}`;
    if (!globallyInjectedRules.has(ruleKey)) {
      for (const rule of splitTopLevelRules(css)) {
        styleTarget.insertRule(rule);
      }
      globallyInjectedRules.add(ruleKey);
    }
    return null;
  };
  GlobalStyle.displayName = "GlobalStyle";
  return GlobalStyle;
}

export function keyframes(
  strings: TemplateStringsArray,
  ...interpolations: Array<string | number | boolean | null | undefined>
): string {
  const animationBody = strings.reduce((acc, part, index) => {
    const value = interpolations[index];
    return acc + part + (value ?? "");
  }, "");

  const name = `ic-kf-${(keyframeCounter++).toString(36)}`;
  const rule = `@keyframes ${name} { ${animationBody} }`;
  const ruleKey = `keyframes:${rule}`;

  if (!globallyInjectedRules.has(ruleKey)) {
    const sheet = ensureGlobalStyleSheet();
    sheet?.insertRule(rule, sheet.cssRules.length);
    globallyInjectedRules.add(ruleKey);
  }

  return name;
}
