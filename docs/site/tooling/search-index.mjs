// Builds the Pagefind index of the site with its pages added one at a time in path order.
// `pagefind --site` numbers pages in the order its directory walk finds them, and Pagefind breaks
// ties between equal scores by that number, so the same site could rank tied pages differently
// from one build to the next. Here the order is the sorted list of HTML files.
import * as pagefind from 'pagefind';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { files } from './io.mjs';

const site = path.resolve(process.argv[2] || 'dist');
const output = path.join(site, 'pagefind');
await fs.rm(output, { recursive: true, force: true });
const pages = (await files(site))
  .map((file) => path.relative(site, file).split(path.sep).join('/'))
  .filter((file) => file.endsWith('.html'))
  .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));

const fail = (step, errors) => { if (errors?.length) throw new Error(`Pagefind ${step}: ${errors.join('; ')}`); };
const created = await pagefind.createIndex({});
fail('createIndex', created.errors);
const digest = crypto.createHash('sha256');
let indexed = 0;
try {
  for (const sourcePath of pages) {
    const content = await fs.readFile(path.join(site, sourcePath), 'utf8');
    const added = await created.index.addHTMLFile({ sourcePath, content });
    fail(`addHTMLFile ${sourcePath}`, added.errors);
    if (added.file) { indexed += 1; digest.update(`${added.file.url}\n`); }
  }
  const written = await created.index.writeFiles({ outputPath: output });
  fail('writeFiles', written.errors);
} finally {
  await pagefind.close();
}
console.log(`Search index: ${pages.length} HTML files added in path order, ${indexed} indexed; order digest ${digest.digest('hex').slice(0, 16)}.`);
