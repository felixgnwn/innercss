import React, { createContext, useContext, type PropsWithChildren } from "react";

export interface StyleTarget {
  insertRule: (rule: string) => void;
}

let styleElement: HTMLStyleElement | null = null;

function getBrowserTarget(): StyleTarget | null {
  if (typeof document === "undefined") {
    return null;
  }

  if (!styleElement) {
    styleElement = document.createElement("style");
    styleElement.setAttribute("data-innercss", "true");
    document.head.appendChild(styleElement);
  }

  return {
    insertRule: (rule: string) => {
      styleElement?.sheet?.insertRule(rule, styleElement.sheet.cssRules.length);
    },
  };
}

const StyleTargetContext = createContext<StyleTarget | null>(null);

export function StyleSheetManager({
  target,
  children,
}: PropsWithChildren<{ target: StyleTarget }>) {
  return (
    <StyleTargetContext.Provider value={target}>
      {children}
    </StyleTargetContext.Provider>
  );
}

export function useStyleTarget(): StyleTarget | null {
  const contextTarget = useContext(StyleTargetContext);
  return contextTarget ?? getBrowserTarget();
}

export class ServerStyleSheet implements StyleTarget {
  private readonly rules = new Set<string>();

  insertRule(rule: string): void {
    this.rules.add(rule);
  }

  getStyleTags(): string {
    return `<style data-innercss="true">${this.getStyleText()}</style>`;
  }

  getStyleText(): string {
    return Array.from(this.rules).join("\n");
  }

  clear(): void {
    this.rules.clear();
  }
}
