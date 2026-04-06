import React, { createContext, useContext, type PropsWithChildren } from "react";

export type ThemeValue = string | number | boolean | null | undefined;
export type Theme = Record<string, ThemeValue>;

const ThemeContext = createContext<Theme>({});

export function ThemeProvider({
  theme,
  children,
}: PropsWithChildren<{ theme: Theme }>) {
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  return useContext(ThemeContext);
}
