import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, test } from 'node:test';

import { CANONICAL_SECTIONS, checkReadme, githubAnchor, type Problem } from './check-readme.ts';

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
        ? `## ${title}\n\n${toc.map((t) => `- [${t}](#${githubAnchor(t)})`).join('\n')}\n`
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
    assert.match(found.join('\n'), /'💾 Install' is out of order|'🚀 Usage' is out of order/);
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

describe('review fixes', () => {
  const full = () => readme([...CANONICAL_SECTIONS]);

  test('closes a fence only with the same marker, at least as long, without info string', () => {
    const nested = `${full()}\n\`\`\`\`md\n\`\`\`js\n## Fake\n\`\`\`\n\`\`\`\`\n`;
    assert.deepEqual(errors(checkReadme(nested)), []);
    const inner = `${full()}\n\`\`\`md\n\`\`\`js\n## Fake\n\`\`\`\n`;
    assert.deepEqual(errors(checkReadme(inner)), []);
  });

  test('does not treat a four-space indented backtick line as a fence', () => {
    const text = `${HEADER}\n## 📖 Table of Contents\n\n- [🚀 Usage](#-usage)\n- [💾 Install](#-install)\n\n    \`\`\`\n\n## 🚀 Usage\n\nx\n\n## 💾 Install\n\nx\n`;
    assert.match(errors(checkReadme(text)).join('\n'), /Usage|Install/);
  });

  test('names the misplaced extra section', () => {
    const before = [...CANONICAL_SECTIONS];
    before.splice(before.indexOf('💾 Install'), 0, '🎨 Themes');
    const found = errors(checkReadme(readme(before)));
    assert.equal(found.length, 1);
    assert.match(found[0]!, /'🎨 Themes'/);
    assert.match(found[0]!, /extra sections go right after/);
  });

  test('reports one misplaced section once', () => {
    const sections = ['📄 License', ...CANONICAL_SECTIONS.filter((s) => s !== '📄 License')];
    const found = errors(checkReadme(readme(sections)));
    assert.equal(found.length, 1);
    assert.match(found[0]!, /'📄 License'/);
  });

  test('flags a near-miss of a canonical title', () => {
    const sections = CANONICAL_SECTIONS.map((s) => (s === '💾 Install' ? '💾 Installation' : s));
    assert.match(errors(checkReadme(readme(sections))).join('\n'), /did you mean '💾 Install'/);
  });

  test('checks table of contents anchors', () => {
    const text = full().replace('(#-what-it-is)', '(#nope)');
    assert.match(errors(checkReadme(text)).join('\n'), /anchor/);
    assert.deepEqual(errors(checkReadme(TEMPLATE)), []);
  });

  test('checks table of contents order', () => {
    const toc = CANONICAL_SECTIONS.filter((s) => s !== '📖 Table of Contents');
    [toc[0], toc[1]] = [toc[1]!, toc[0]!];
    assert.match(errors(checkReadme(readme([...CANONICAL_SECTIONS], toc))).join('\n'), /order/);
  });

  test('rejects relative links that leave the repository', () => {
    const repoDir = mkdtempSync(join(tmpdir(), 'readme-'));
    mkdirSync(join(repoDir, '.github'));
    writeFileSync(join(repoDir, '.github', 'logo.svg'), '');
    const text = `${full()}\n[up](../README.md)\n`;
    assert.match(errors(checkReadme(text, { repoDir })).join('\n'), /outside the repository/);
  });

  test('does not crash on a malformed percent escape', () => {
    const repoDir = mkdtempSync(join(tmpdir(), 'readme-'));
    mkdirSync(join(repoDir, '.github'));
    writeFileSync(join(repoDir, '.github', 'logo.svg'), '');
    assert.match(errors(checkReadme(`${full()}\n[p](docs/100%.md)\n`, { repoDir })).join('\n'), /100%/);
  });
});

describe('githubAnchor', () => {
  test('matches GitHub heading anchors', () => {
    assert.equal(githubAnchor('✨ What it is'), '-what-it-is');
    assert.equal(githubAnchor('🖼️ A look inside'), '%EF%B8%8F-a-look-inside');
    assert.equal(githubAnchor('🗒️ nothing.json'), '%EF%B8%8F-nothingjson');
    assert.equal(githubAnchor('♿ Accessibility and server rendering'), '-accessibility-and-server-rendering');
  });
});
