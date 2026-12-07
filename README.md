# VuCode

> Currently in the process of design and implementation

**Learn Vue by building something real with AI.**

VuCode is an open-source example project designed to help developers learn Vue, Vite, TypeScript, and modern frontend architecture by building an interactive source code explorer.

The goal is to make VuCode both a functional application and a practical learning resource for developers getting started with the modern Vue ecosystem.

## Dependency inspection

The interactive dependency graph shows arrows from importing files to the files they import. Drag nodes, pan or zoom the view, and select a node to open its source. The selected file and its immediate neighbors are highlighted. File navigation also updates the URL so you can use browser history or link to a file in the built-in example.

Open a file to see its project imports, the files that import it, external modules, and unresolved references. Select a project path in the dependency panel to open that file. The graph supports up to 200 files, and the file explorer and dependency panel remain available for larger projects.

VuCode analyzes static imports and re-exports in JavaScript, TypeScript, and Vue scripts. The resolver checks relative paths and treats `@/` as `src/`. Dynamic imports, CommonJS calls, CSS imports written with `@import`, aliases from project configuration, and paths with query strings or hashes are outside this version's scope.

## Recommended IDE Setup

[VS Code](https://code.visualstudio.com/) + [Vue (Official)](https://marketplace.visualstudio.com/items?itemName=Vue.volar) (and disable Vetur).

## Recommended Browser Setup

- Chromium-based browsers (Chrome, Edge, Brave, etc.):
  - [Vue.js devtools](https://chromewebstore.google.com/detail/vuejs-devtools/nhdogjmejiglipccpnnnanhbledajbpd)
  - [Turn on Custom Object Formatter in Chrome DevTools](http://bit.ly/object-formatters)
- Firefox:
  - [Vue.js devtools](https://addons.mozilla.org/en-US/firefox/addon/vue-js-devtools/)
  - [Turn on Custom Object Formatter in Firefox DevTools](https://fxdx.dev/firefox-devtools-custom-object-formatters/)

## Type Support for `.vue` Imports in TS

TypeScript cannot handle type information for `.vue` imports by default, so we replace the `tsc` CLI with `vue-tsc` for type checking. In editors, we need [Volar](https://marketplace.visualstudio.com/items?itemName=Vue.volar) to make the TypeScript language service aware of `.vue` types.

## Customize configuration

See [Vite Configuration Reference](https://vite.dev/config/).

## Project Setup

```sh
pnpm install
```

### Compile and Hot-Reload for Development

```sh
pnpm dev
```

### Type-Check, Compile and Minify for Production

```sh
pnpm build
```
