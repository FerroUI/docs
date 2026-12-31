import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { topicsFor } from '../src/data/navigation.ts';

const SITE_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CONTENT_NEXT = path.join(SITE_DIR, '..', 'content', 'next');

const ARCHITECTURE_DOCS = [
  'overview/platform-and-backend-architecture.mdx',
  'concepts/multithreading-platforms.mdx',
  'overview/architecture.mdx',
  'concepts/threading.md',
  'rendering/overview.md',
  'rendering/progpu.md',
  'platforms/browser.md',
];

const UPSTREAM_RE = /\b(?:avalonia|axaml|avares)\b/i;
const PRIVATE_PATH_RE = /\/(?:Users|Volumes)\/[A-Za-z0-9._-]+\//;
const EMOJI_RE = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

test('next navigation registers platform-and-backend-architecture and multithreading-platforms without changing 0.6.0', () => {
  const nextSlugs = new Set(topicsFor('next').flatMap((g) => g.items.map(([, slug]) => slug)));
  const relSlugs = new Set(topicsFor('0.6.0').flatMap((g) => g.items.map(([, slug]) => slug)));

  assert.ok(nextSlugs.has('overview/platform-and-backend-architecture'), 'missing overview/platform-and-backend-architecture in next navigation');
  assert.ok(nextSlugs.has('concepts/multithreading-platforms'), 'missing concepts/multithreading-platforms in next navigation');
  assert.ok(!relSlugs.has('overview/platform-and-backend-architecture'), '0.6.0 navigation must stay unchanged');
  assert.ok(!relSlugs.has('concepts/multithreading-platforms'), '0.6.0 navigation must stay unchanged');
});

test('multithreading and architecture docs cover every platform and rendering backend cleanly', () => {
  const archText = fs.readFileSync(path.join(CONTENT_NEXT, 'overview/platform-and-backend-architecture.mdx'), 'utf8');
  const mtText = fs.readFileSync(path.join(CONTENT_NEXT, 'concepts/multithreading-platforms.mdx'), 'utf8');
  const combined = `${archText}\n${mtText}`;

  for (const backend of ['Skia', 'ProGPU', 'ferroui-progpu-rust', 'Vello', 'Quartz', 'Direct2D']) {
    assert.ok(combined.includes(backend), `architecture/MT docs missing rendering backend: ${backend}`);
  }
  for (const platform of ['macOS', 'Windows', 'Linux X11', 'Linux Wayland', 'Linux Framebuffer', 'iOS', 'Android', 'Browser', 'Headless']) {
    assert.ok(combined.includes(platform), `architecture/MT docs missing platform: ${platform}`);
  }
  for (const concept of ['Compositor Lock', 'Strict Render-Thread Confinement', 'set_backend_bitmap_decoder', 'ferro_thread_local!', 'OffscreenCanvas', '?coi=1', 'PGPU']) {
    assert.ok(mtText.includes(concept), `multithreading-platforms.mdx missing key MT concept: ${concept}`);
  }
});

test('architecture and multithreading docs pass content hygiene (no upstream name, emoji, private paths, or raw site links)', () => {
  const nextSlugs = new Set(topicsFor('next').flatMap((g) => g.items.map(([, slug]) => slug)));
  for (const rel of ARCHITECTURE_DOCS) {
    const text = fs.readFileSync(path.join(CONTENT_NEXT, rel), 'utf8');
    assert.equal(UPSTREAM_RE.test(text), false, `${rel} must not contain upstream framework names`);
    assert.equal(PRIVATE_PATH_RE.test(text), false, `${rel} must not contain private filesystem paths`);
    assert.equal(EMOJI_RE.test(text), false, `${rel} must not contain emoji`);

    // Every {{BASE}}/... internal link must target a known next topic route (or api/controls/topics).
    for (const [, rawTarget] of text.matchAll(/\]\(\{\{BASE\}\}\/([^)#?]+)/g)) {
      const slug = rawTarget.replace(/\/$/, '');
      if (slug.startsWith('api/') || slug.startsWith('controls/') || slug === 'topics') continue;
      assert.ok(nextSlugs.has(slug), `${rel} links to unknown internal route {{BASE}}/${rawTarget}`);
    }
  }
});
