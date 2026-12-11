import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, test } from 'node:test';

import { CANONICAL_SECTIONS, checkReadme, type Problem } from './check-readme.ts';

const TEMPLATE = readFileSync(join(import.meta.dirname, '..', 'TEMPLATE.md'), 'utf8');

const HEADER = `<div align="center">
  <img src=".github/logo.svg" width="96" alt="thing" />
  <h1>thing</h1>
</div>
`;

/** A minimal README with the given h2 titles, a TOC listing `toc` (defaults to the same titles). */
function readme(sections: string[], toc: string[] = sections.filter((s) => !s.includes('Table of Contents'))): string {
  const body = sections
    .map((title) =>
      title === '📖 Table of Contents'
        ? `## ${title}\n\n${toc.map((t) => `- [${t}](#${t})`).join('\n')}\n`
        : `## ${title}\n\nText.\n`,
    )
    .join('\n');
  return `${HEADER}\n${body}`;
}

const errors = (problems: Problem[]) => problems.filter((p) => p.level === 'error').map((p) => p.message);
const warnings = (problems: Problem[]) => problems.filter((p) => p.level === 'warning').map((p) => p.message);

describe('checkReadme', () => {
  test('accepts the template itself', () => {
    assert.deepEqual(errors(checkReadme(TEMPLATE)), []);
  });

  test('lists the twelve canonical sections', () => {
    assert.equal(CANONICAL_SECTIONS.length, 12);
    assert.equal(CANONICAL_SECTIONS[0], '📖 Table of Contents');
    assert.equal(CANONICAL_SECTIONS.at(-1), '⭐ Star History');
  });

  test('rejects reordered sections', () => {
    const sections = [...CANONICAL_SECTIONS];
    const install = sections.indexOf('💾 Install');
    const usage = sections.indexOf('🚀 Usage');
    [sections[install], sections[usage]] = [sections[usage]!, sections[install]!];
    const found = errors(checkReadme(readme(sections)));
    assert.equal(found.length > 0, true);
    assert.match(found.join('\n'), /💾 Install/);
    assert.match(found.join('\n'), /🚀 Usage/);
  });

  test('accepts dropped sections', () => {
    const sections = CANONICAL_SECTIONS.filter((s) => s !== '⚙️ How it works');
    assert.deepEqual(errors(checkReadme(readme(sections))), []);
  });

  test('rejects a stale table of contents', () => {
    const sections = CANONICAL_SECTIONS.filter((s) => s !== '⚙️ How it works');
    const toc = CANONICAL_SECTIONS.filter((s) => s !== '📖 Table of Contents');
    const found = errors(checkReadme(readme(sections, toc)));
    assert.match(found.join('\n'), /How it works/);
  });

  test('rejects a section missing from the table of contents', () => {
    const toc = CANONICAL_SECTIONS.filter((s) => s !== '📖 Table of Contents' && s !== '🚀 Usage');
    const found = errors(checkReadme(readme([...CANONICAL_SECTIONS], toc)));
    assert.match(found.join('\n'), /Usage/);
  });

  test('ignores variation selectors', () => {
    const sections = CANONICAL_SECTIONS.map((s) => s.replaceAll('️', ''));
    assert.deepEqual(errors(checkReadme(readme(sections))), []);
  });

  test('places extra sections only after usage', () => {
    const after = [...CANONICAL_SECTIONS];
    after.splice(after.indexOf('🚀 Usage') + 1, 0, '🎨 Themes');
    assert.deepEqual(errors(checkReadme(readme(after))), []);

    const before = [...CANONICAL_SECTIONS];
    before.splice(before.indexOf('💾 Install'), 0, '🎨 Themes');
    assert.match(errors(checkReadme(readme(before))).join('\n'), /🎨 Themes/);
  });

  test('allows extra sections after build from source when usage is dropped', () => {
    const sections = CANONICAL_SECTIONS.filter((s) => s !== '🚀 Usage');
    sections.splice(sections.indexOf('🛠️ Build from source'), 0, '🗂️ Projects');
    assert.deepEqual(errors(checkReadme(readme(sections))), []);
  });

  test('requires the header', () => {
    const withoutHeader = readme([...CANONICAL_SECTIONS]).replace(HEADER, '');
    assert.match(errors(checkReadme(withoutHeader)).join('\n'), /header/i);

    const withoutLogo = readme([...CANONICAL_SECTIONS]).replace(/<img[^>]*>/, '');
    assert.match(errors(checkReadme(withoutLogo)).join('\n'), /logo/i);
  });

  test('ignores headings inside fenced code', () => {
    const text = `${readme([...CANONICAL_SECTIONS])}\n\`\`\`md\n## Not a section\n\`\`\`\n`;
    assert.deepEqual(errors(checkReadme(text)), []);
  });

  test('checks relative links', () => {
    const repoDir = mkdtempSync(join(tmpdir(), 'readme-'));
    mkdirSync(join(repoDir, 'docs'));
    mkdirSync(join(repoDir, '.github'));
    writeFileSync(join(repoDir, 'docs', 'there.md'), '');
    writeFileSync(join(repoDir, '.github', 'logo.svg'), '');
    const text = `${readme([...CANONICAL_SECTIONS])}
[missing](docs/missing.md) [there](docs/there.md#part) [web](https://example.com) [anchor](#-usage) [mail](mailto:a@b.c)
<img src="docs/gone.png" alt="" />
`;
    const found = errors(checkReadme(text, { repoDir }));
    assert.equal(found.length, 2);
    assert.match(found.join('\n'), /docs\/missing\.md/);
    assert.match(found.join('\n'), /docs\/gone\.png/);
  });

  test('warns on missing workflow badges', () => {
    const repoDir = mkdtempSync(join(tmpdir(), 'readme-'));
    const text = `${readme([...CANONICAL_SECTIONS])}
[![CI](https://github.com/getnothing/x/actions/workflows/ci.yml/badge.svg)](https://github.com/getnothing/x/actions/workflows/ci.yml)
`;
    assert.match(warnings(checkReadme(text, { repoDir })).join('\n'), /ci\.yml/);

    mkdirSync(join(repoDir, '.github', 'workflows'), { recursive: true });
    writeFileSync(join(repoDir, '.github', 'workflows', 'ci.yml'), '');
    assert.deepEqual(warnings(checkReadme(text, { repoDir })), []);
  });
});
