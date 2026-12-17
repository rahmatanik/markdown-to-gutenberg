import { test } from "node:test";
import assert from "node:assert/strict";
import { toBlocks, inline } from "../src/index.ts";

test("inline formatting and escaping", () => {
  assert.equal(inline("**Bold** and *it* with `a<b>` and [link](https://x.y \"T\")"),
    '<strong>Bold</strong> and <em>it</em> with <code>a&lt;b&gt;</code> and <a href="https://x.y" title="T">link</a>');
  assert.equal(inline("snake_case_name stays"), "snake_case_name stays");
});

test("headings use wp-block-heading and level attr except h2", () => {
  const out = toBlocks("## Title\n### Sub");
  assert.match(out, /<!-- wp:heading -->\n<h2 class="wp-block-heading">Title<\/h2>/);
  assert.match(out, /<!-- wp:heading \{"level":3\} -->/);
});

test("paragraph merging, code, quote, separator, image", () => {
  const out = toBlocks("line one\nline two\n\n```php\n<?php echo 1;\n```\n\n> quoted\n\n---\n\n![Alt](/a.png)");
  assert.match(out, /<p>line one line two<\/p>/);
  assert.match(out, /<code lang="php" class="language-php">&lt;\?php echo 1;<\/code>/);
  assert.match(out, /<!-- wp:quote -->\n<blockquote class="wp-block-quote"><!-- wp:paragraph -->/);
  assert.match(out, /<!-- wp:separator -->/);
  assert.match(out, /<figure class="wp-block-image"><img src="\/a.png" alt="Alt"\/><\/figure>/);
});

test("nested and ordered lists", () => {
  const out = toBlocks("1. First\n2. Second\n   - child a\n   - child b\n3. Third");
  assert.match(out, /^<!-- wp:list \{"ordered":true\} -->\n<ol class="wp-block-list">/);
  assert.equal((out.match(/<!-- wp:list-item -->/g) ?? []).length, 5);
  assert.match(out, /Second\n<!-- wp:list -->\n<ul class="wp-block-list">/);
});

test("tables", () => {
  const out = toBlocks("| Plan | Price |\n|---|---:|\n| Pro | $9 |");
  assert.match(out, /<figure class="wp-block-table"><table><thead><tr><th>Plan<\/th><th>Price<\/th><\/tr><\/thead><tbody><tr><td>Pro<\/td><td>\$9<\/td><\/tr><\/tbody><\/table><\/figure>/);
});

test("neutralises javascript: URLs and attribute injection", () => {
  const out = toBlocks('[x](javascript:alert(1))\n\n![a](x"onerror="y)');
  assert.ok(!out.includes("javascript:"));
  assert.ok(!/onerror="/.test(out));
});
