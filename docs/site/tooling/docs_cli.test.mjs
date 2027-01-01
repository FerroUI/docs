import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { topicsFor } from '../src/data/navigation.ts';

const SITE_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CONTENT_NEXT = path.join(SITE_DIR, '..', 'content', 'next');

const CLI_DOCS = [
  'tools/cli.md',
  'start/installation.md',
  'start/first-application.mdx',
  'start/templates.md',
  'tools/mcp.md',
  'tools/troubleshooting.md',
];

const UPSTREAM_RE = /\b(?:avalonia|axaml|avares)\b/i;
const PRIVATE_PATH_RE = /\/(?:Users|Volumes)\/[A-Za-z0-9._-]+\//;
const EMOJI_RE = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

test('next navigation registers tools/cli without altering 0.6.0', () => {
  const nextSlugs = new Set(topicsFor('next').flatMap((g) => g.items.map(([, slug]) => slug)));
  const relSlugs = new Set(topicsFor('0.6.0').flatMap((g) => g.items.map(([, slug]) => slug)));

  assert.ok(nextSlugs.has('tools/cli'), 'missing tools/cli in next navigation');
  assert.ok(!relSlugs.has('tools/cli'), '0.6.0 navigation must remain unchanged');
});

test('FerroUI CLI docs document all subcommands, security guarantees, and MCP tools', () => {
  const cliText = fs.readFileSync(path.join(CONTENT_NEXT, 'tools/cli.md'), 'utf8');
  for (const token of [
    'ferroui doctor',
    'ferroui setup',
    'ferroui init',
    'ferroui add',
    'ferroui sync-workspace',
    'ferroui update',
    'ferroui config',
    'ferroui completions',
    'ferroui mcp',
    '127.0.0.1',
    'SHA-256',
    'Ed25519',
    'Minisign',
    'forbid(unsafe_code)',
  ]) {
    assert.ok(cliText.includes(token), `tools/cli.md missing required topic: ${token}`);
  }

  const mcpText = fs.readFileSync(path.join(CONTENT_NEXT, 'tools/mcp.md'), 'utf8');
  for (const tool of ['ferroui_doctor', 'ferroui_setup_plan', 'ferroui_config_get', 'ferroui_init', 'SetupToolsServiceProvider']) {
    assert.ok(mcpText.includes(tool), `tools/mcp.md missing CLI MCP tool: ${tool}`);
  }
});

test('CLI and getting-started docs pass content hygiene and internal route validation', () => {
  const nextSlugs = new Set(topicsFor('next').flatMap((g) => g.items.map(([, slug]) => slug)));
  for (const rel of CLI_DOCS) {
    const text = fs.readFileSync(path.join(CONTENT_NEXT, rel), 'utf8');
    assert.equal(UPSTREAM_RE.test(text), false, `${rel} must not contain upstream framework names`);
    assert.equal(PRIVATE_PATH_RE.test(text), false, `${rel} must not contain private filesystem paths`);
    assert.equal(EMOJI_RE.test(text), false, `${rel} must not contain emoji`);

    for (const [, rawTarget] of text.matchAll(/\]\(\{\{BASE\}\}\/([^)#?]+)/g)) {
      const slug = rawTarget.replace(/\/$/, '');
      if (slug.startsWith('api/') || slug.startsWith('controls/') || slug === 'topics' || slug === 'llms.txt') continue;
      assert.ok(nextSlugs.has(slug), `${rel} links to unknown internal route {{BASE}}/${rawTarget}`);
    }
  }
});
