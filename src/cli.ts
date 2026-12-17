#!/usr/bin/env node
import { readFileSync, writeFileSync } from "node:fs";
import { toBlocks } from "./index.ts";

const [input, output] = process.argv.slice(2);
const md = input && input !== "-" ? readFileSync(input, "utf8") : readFileSync(0, "utf8");
const html = toBlocks(md);
if (output) writeFileSync(output, html);
else process.stdout.write(html);
