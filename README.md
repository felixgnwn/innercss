# innercss

A lightweight, typed CSS-in-JS runtime for React — built with TypeScript, zero runtime dependencies, and a familiar tagged-template API.

> Built as a personal learning project. Not published to npm — use locally via `pnpm pack` or `pnpm link`.

---

## Features

| Feature | Description |
|---|---|
| `styled.tag\`...\`` | Tag-based component factory |
| `styled(Component)\`...\`` | Wraps any component |
| `as` prop | Polymorphic rendering with forwarded refs |
| Dynamic interpolations | `(props) => value` with full TypeScript support |
| Transient props | `$prop` — consumed by styled, not forwarded to DOM |
| Nested selectors | `&:hover`, `& span`, etc. |
| Theming | `ThemeProvider` + `useTheme` |
| Global styles | `createGlobalStyle` |
| Keyframe animations | `keyframes` helper |
| SSR support | `ServerStyleSheet` + `StyleSheetManager` |
| CSS caching | Identical CSS strings reuse the same class |

---

## Project Structure

```
src/
├── css.ts          # Template parsing and CSS compilation
├── styled.tsx      # Core styled() factory
├── sheet.tsx       # StyleSheetManager, ServerStyleSheet
├── theme.tsx       # ThemeProvider, useTheme
└── index.ts        # Public API surface
```

---

## Development

```bash
pnpm install       # Install dependencies
pnpm run check     # Type-check
pnpm run test      # Run tests (Vitest)
pnpm run build     # Compile to dist/
```

---

## Usage

### Basic

```tsx
import { styled } from "innercss";

const Heading = styled.h1`
  font-size: 2rem;
  color: #111;
`;
```

### Dynamic props

Prefix props with `$` to keep them out of the DOM:

```tsx
const Button = styled.button<{ $primary?: boolean }>`
  background: ${(p) => (p.$primary ? "#6200ea" : "#374151")};
  color: white;
  padding: 0.5rem 1rem;
  border: none;
  border-radius: 4px;

  &:hover {
    opacity: 0.85;
  }
`;

<Button $primary>Submit</Button>
```

### Theming

```tsx
import { ThemeProvider, styled } from "innercss";

const theme = { primary: "#6200ea", text: "#111" };

const Link = styled.a`
  color: ${(p) => p.theme.primary};
`;

<ThemeProvider theme={theme}>
  <Link href="/">Home</Link>
</ThemeProvider>
```

### Global styles & keyframes

```tsx
import { createGlobalStyle, keyframes } from "innercss";

const fadeIn = keyframes`
  from { opacity: 0; transform: translateY(4px); }
  to   { opacity: 1; transform: translateY(0); }
`;

const GlobalStyle = createGlobalStyle`
  *, *::before, *::after { box-sizing: border-box; }
  body { margin: 0; font-family: system-ui, sans-serif; }
`;

const Card = styled.div`
  animation: ${fadeIn} 200ms ease-out;
`;
```

### Polymorphic `as` prop

```tsx
const Text = styled.span`
  font-size: 1rem;
`;

// Renders as an <a> tag, with anchor props available
<Text as="a" href="/docs">Read the docs</Text>
```

### SSR

```tsx
import { renderToString } from "react-dom/server";
import { ServerStyleSheet, StyleSheetManager } from "innercss";

const sheet = new ServerStyleSheet();

const html = renderToString(
  <StyleSheetManager target={sheet}>
    <App />
  </StyleSheetManager>
);

// Inject into your HTML <head>:
const styles = sheet.getStyleTags();
```

---

## Using Locally in Another Project

**Option A — pack and install as a tarball:**

```bash
# In the innercss directory:
pnpm run build
pnpm pack
# Produces innercss-x.x.x.tgz

# In your other project:
pnpm add ../innercss/innercss-0.1.0.tgz
```

**Option B — symlink for active development:**

```bash
# In the innercss directory:
pnpm link --global

# In your other project:
pnpm link --global innercss
```

---

## License

MIT