# VuCode

> [!NOTE]
> Currently in the process of design and implementation, I'll add guide book lately, thanks for starring this repo!

**Learn Vue by building something real with AI.**

VuCode is a browser-based source code explorer for learning Vue, Vite, TypeScript, and modern frontend architecture.

The goal is to make VuCode both a functional application and a practical learning resource for developers getting started with the modern Vue ecosystem.

## Screenshots

Code

![](./images/1.png)

Dependence Graph

![](./images/2.png)

## Project Setup

Use Node.js 22.18+ from the 22 release line or Node.js 24.12+, and pnpm 12.23.0.

```sh
pnpm install --frozen-lockfile
```

### Compile and Hot-Reload for Development

```sh
pnpm dev
```

### Type-Check, Compile and Minify for Production

```sh
pnpm test
pnpm build
pnpm preview
```
