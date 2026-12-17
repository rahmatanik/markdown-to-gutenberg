import { escapeHtml, inline, safeUrl } from "./inline.ts";

export { inline, escapeHtml };

function block(name: string, html: string, attrs?: Record<string, unknown>): string {
  const a = attrs && Object.keys(attrs).length ? " " + JSON.stringify(attrs) : "";
  return `<!-- wp:${name}${a} -->\n${html}\n<!-- /wp:${name} -->`;
}

type ListItem = { text: string; children: { ordered: boolean; items: ListItem[] } | null };

function renderList(ordered: boolean, items: ListItem[]): string {
  const tag = ordered ? "ol" : "ul";
  const inner = items.map((it) => {
    const nested = it.children ? "\n" + renderList(it.children.ordered, it.children.items) : "";
    return block("list-item", `<li>${inline(it.text)}${nested}</li>`);
  }).join("\n");
  return block("list", `<${tag} class="wp-block-list">${inner}</${tag}>`, ordered ? { ordered: true } : undefined);
}

const LIST_RE = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/;

export interface Options { /** Wrap tables in figure (default true). */ figureTables?: boolean }

export function toBlocks(markdown: string, _opts: Options = {}): string {
  const lines = markdown.replace(/\r\n?/g, "\n").split("\n");
  const out: string[] = [];
  let i = 0;
  let para: string[] = [];
  const flushPara = () => {
    if (para.length) out.push(block("paragraph", `<p>${inline(para.join(" "))}</p>`));
    para = [];
  };

  while (i < lines.length) {
    const line = lines[i];

    // fenced code
    const fence = /^```\s*([\w+-]*)\s*$/.exec(line);
    if (fence) {
      flushPara();
      const code: string[] = [];
      i++;
      while (i < lines.length && !/^```\s*$/.test(lines[i])) code.push(lines[i++]);
      i++;
      const lang = fence[1];
      out.push(block("code", `<pre class="wp-block-code"><code${lang ? ` lang="${lang}" class="language-${lang}"` : ""}>${escapeHtml(code.join("\n"))}</code></pre>`));
      continue;
    }

    const h = /^(#{1,6})\s+(.*?)\s*#*$/.exec(line);
    if (h) {
      flushPara();
      const level = h[1].length;
      out.push(block("heading", `<h${level} class="wp-block-heading">${inline(h[2])}</h${level}>`, level === 2 ? undefined : { level }));
      i++;
      continue;
    }

    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(line)) {
      flushPara();
      out.push(block("separator", '<hr class="wp-block-separator has-alpha-channel-opacity"/>'));
      i++;
      continue;
    }

    const img = /^!\[([^\]]*)\]\(([^)\s]+)\)\s*$/.exec(line);
    if (img) {
      flushPara();
      out.push(block("image", `<figure class="wp-block-image"><img src="${safeUrl(escapeHtml(img[2]))}" alt="${escapeHtml(img[1])}"/></figure>`));
      i++;
      continue;
    }

    if (/^>\s?/.test(line)) {
      flushPara();
      const q: string[] = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) q.push(lines[i++].replace(/^>\s?/, ""));
      const inner = q.join("\n").split(/\n\s*\n/).map((p) => block("paragraph", `<p>${inline(p.replace(/\n/g, " "))}</p>`)).join("\n");
      out.push(block("quote", `<blockquote class="wp-block-quote">${inner}</blockquote>`));
      continue;
    }

    // table: header | separator
    if (/^\|.*\|\s*$/.test(line) && /^\|?\s*:?-{3,}/.test(lines[i + 1] ?? "")) {
      flushPara();
      const cells = (l: string) => l.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
      const head = cells(line);
      i += 2;
      const body: string[][] = [];
      while (i < lines.length && /^\|.*\|\s*$/.test(lines[i])) body.push(cells(lines[i++]));
      const thead = `<thead><tr>${head.map((c) => `<th>${inline(c)}</th>`).join("")}</tr></thead>`;
      const tbody = `<tbody>${body.map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join("")}</tr>`).join("")}</tbody>`;
      out.push(block("table", `<figure class="wp-block-table"><table>${thead}${tbody}</table></figure>`));
      continue;
    }

    if (LIST_RE.test(line)) {
      flushPara();
      const root: ListItem[] = [];
      const stack: { indent: number; items: ListItem[]; ordered: boolean }[] = [];
      let rootOrdered = false;
      while (i < lines.length && LIST_RE.test(lines[i])) {
        const [, ws, marker, text] = LIST_RE.exec(lines[i])!;
        const indent = ws.replace(/\t/g, "    ").length;
        const ordered = /\d/.test(marker);
        const item: ListItem = { text, children: null };
        while (stack.length && indent < stack[stack.length - 1].indent) stack.pop();
        if (!stack.length) { rootOrdered = ordered; stack.push({ indent, items: root, ordered }); }
        const top = stack[stack.length - 1];
        if (indent > top.indent) {
          const parent = top.items[top.items.length - 1];
          parent.children = { ordered, items: [item] };
          stack.push({ indent, items: parent.children.items, ordered });
        } else top.items.push(item);
        i++;
      }
      out.push(renderList(rootOrdered, root));
      continue;
    }

    if (line.trim() === "") { flushPara(); i++; continue; }
    para.push(line.trim());
    i++;
  }
  flushPara();
  return out.join("\n\n") + "\n";
}
