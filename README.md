# markdown-to-gutenberg

[![CI](https://github.com/rahmatanik/markdown-to-gutenberg/actions/workflows/ci.yml/badge.svg)](https://github.com/rahmatanik/markdown-to-gutenberg/actions/workflows/ci.yml) ![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white) ![Node](https://img.shields.io/badge/node-%3E%3D22.6-339933?logo=node.js&logoColor=white) ![Zero deps](https://img.shields.io/badge/dependencies-0-brightgreen) ![License](https://img.shields.io/badge/license-MIT-blue)

Write in Markdown (or get Markdown from an LLM), publish as **native Gutenberg blocks** — not a single
Classic block. Every element stays editable in the WordPress block editor.

| Markdown | Block |
|---|---|
| `#`–`######` | `core/heading` (`wp-block-heading`) |
| paragraphs | `core/paragraph` |
| `-` / `1.` lists, nested | `core/list` + `core/list-item` |
| ```` ```lang ```` | `core/code` |
| `>` | `core/quote` |
| `---` | `core/separator` |
| `![alt](src)` | `core/image` |
| GFM tables | `core/table` |
| `**b**` `*i*` `` `code` `` `[link](url)` `~~s~~` | inline HTML |

## Usage

```bash
npx markdown-to-gutenberg post.md post.html
cat post.md | npx markdown-to-gutenberg > post.html
```

Publish through the WordPress REST API:

```ts
import { toBlocks } from "markdown-to-gutenberg";

await fetch("https://example.com/wp-json/wp/v2/posts", {
  method: "POST",
  headers: { Authorization: "Basic " + btoa("user:application-password"), "Content-Type": "application/json" },
  body: JSON.stringify({ title: "Hello", status: "draft", content: toBlocks(markdown) }),
});
```

HTML in the Markdown source is escaped, so model-generated content can't inject markup.

## Development

```bash
npm install
npm test        # node:test, runs the TypeScript sources directly
npm run build   # compiles to dist/ with .d.ts files
```

## License

MIT © Rahmat Ullah
