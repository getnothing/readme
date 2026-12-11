// Checks that a README follows the getnothing template: header, section order, table of contents, links.
// Usage: node scripts/check-readme.ts [--no-links] <README.md>... (exits 1 on any error). No dependency, Node 26.
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

export interface Problem {
  level: 'error' | 'warning';
  message: string;
}

export interface CheckOptions {
  /** Repository root: enables the relative-link and workflow-badge checks. */
  repoDir?: string;
}

/** Every h2 a README may have, in the only order allowed. Sections are dropped, never reordered. */
export const CANONICAL_SECTIONS = [
  '📖 Table of Contents',
  '✨ What it is',
  '🖼️ A look inside',
  '⚙️ How it works',
  '💾 Install',
  '🚀 Usage',
  '🛠️ Build from source',
  '📂 Project layout',
  '🤖 Built by AI',
  '🤝 Contributing',
  '📄 License',
  '⭐ Star History',
] as const;

/** Project-specific sections go after this one (or where it would be) and before `🛠️ Build from source`. */
export const EXTRA_SLOT_AFTER = '🚀 Usage';

const TOC = '📖 Table of Contents';

/** Headings compare without emoji variation selectors (U+FE0F) and surrounding spaces. */
export function normalize(title: string): string {
  return title.replaceAll('️', '').replace(/\s+/g, ' ').trim();
}

const CANONICAL_INDEX = new Map<string, number>(CANONICAL_SECTIONS.map((title, index) => [normalize(title), index]));
const EXTRA_INDEX = CANONICAL_INDEX.get(normalize(EXTRA_SLOT_AFTER))! + 0.5;

/** Lines outside fenced code blocks, with their text. */
function proseLines(markdown: string): string[] {
  const lines: string[] = [];
  let fence: string | null = null;
  for (const line of markdown.split('\n')) {
    const marker = /^\s*(`{3,}|~{3,})/.exec(line)?.[1];
    if (marker) {
      if (fence === null) fence = marker[0]!;
      else if (marker[0] === fence) fence = null;
      lines.push('');
      continue;
    }
    lines.push(fence === null ? line : '');
  }
  return lines;
}

function checkHeader(lines: string[], problems: Problem[]): void {
  const firstSection = lines.findIndex((line) => line.startsWith('## '));
  const header = lines.slice(0, firstSection === -1 ? lines.length : firstSection).join('\n');
  if (!/align="center"/.test(header) || !/<h1[\s>]/.test(header)) {
    problems.push({ level: 'error', message: 'missing the centered header (align="center" block with an <h1>)' });
    return;
  }
  if (!/<img\s/.test(header)) problems.push({ level: 'error', message: 'the header has no logo <img>' });
}

function checkSections(lines: string[], problems: Problem[]): void {
  const titles = lines.filter((line) => line.startsWith('## ')).map((line) => line.slice(3).trim());

  let previous: { title: string; index: number } | null = null;
  for (const title of titles) {
    const index = CANONICAL_INDEX.get(normalize(title)) ?? EXTRA_INDEX;
    if (previous && index < previous.index) {
      const where = index === EXTRA_INDEX ? ` (extra sections go right after '${EXTRA_SLOT_AFTER}')` : '';
      problems.push({
        level: 'error',
        message: `'${title}' is out of order: it comes after '${previous.title}'${where}`,
      });
    }
    if (!previous || index >= previous.index) previous = { title, index };
  }

  const tocStart = lines.findIndex((line) => line.startsWith('## ') && normalize(line.slice(3)) === normalize(TOC));
  const sections = titles.filter((title) => normalize(title) !== normalize(TOC));
  if (tocStart === -1) {
    if (sections.length > 0) problems.push({ level: 'error', message: `missing '${TOC}'` });
    return;
  }
  const entries: string[] = [];
  for (const line of lines.slice(tocStart + 1)) {
    if (line.startsWith('## ')) break;
    const entry = /^\s*[-*]\s+\[([^\]]+)\]/.exec(line)?.[1];
    if (entry) entries.push(entry);
  }
  const listed = new Set(entries.map(normalize));
  const present = new Set(sections.map(normalize));
  for (const title of sections) {
    if (!listed.has(normalize(title))) {
      problems.push({ level: 'error', message: `'${title}' is missing from the table of contents` });
    }
  }
  for (const entry of entries) {
    if (!present.has(normalize(entry))) {
      problems.push({ level: 'error', message: `the table of contents lists '${entry}', which has no section` });
    }
  }
}

function isRelative(target: string): boolean {
  return !/^(?:[a-z][a-z\d+.-]*:|#|\/\/)/i.test(target) && target !== '';
}

function checkLinks(lines: string[], repoDir: string, problems: Problem[]): void {
  const text = lines.join('\n');
  const targets = new Set<string>();
  for (const match of text.matchAll(/\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g)) targets.add(match[1]!);
  for (const match of text.matchAll(/\s(?:src|href)="([^"]+)"/g)) targets.add(match[1]!);

  for (const target of targets) {
    if (!isRelative(target)) continue;
    const path = decodeURIComponent(target.replace(/[?#].*$/, ''));
    if (path === '') continue;
    if (!existsSync(resolve(repoDir, path))) {
      problems.push({ level: 'error', message: `broken relative link: ${target}` });
    }
  }

  const workflows = new Set([...text.matchAll(/actions\/workflows\/([\w.-]+\.ya?ml)/g)].map((match) => match[1]!));
  for (const workflow of workflows) {
    if (!existsSync(join(repoDir, '.github', 'workflows', workflow))) {
      problems.push({ level: 'warning', message: `badge points at a workflow this repo does not have: ${workflow}` });
    }
  }
}

export function checkReadme(markdown: string, options: CheckOptions = {}): Problem[] {
  const problems: Problem[] = [];
  const lines = proseLines(markdown);
  checkHeader(lines, problems);
  checkSections(lines, problems);
  if (options.repoDir) checkLinks(lines, options.repoDir, problems);
  return problems;
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  const links = !args.includes('--no-links');
  const files = args.filter((arg) => arg !== '--no-links');
  if (files.length === 0) {
    console.error('Usage: node scripts/check-readme.ts [--no-links] <README.md>...');
    process.exit(1);
  }
  let failed = false;
  for (const file of files) {
    const problems = checkReadme(readFileSync(file, 'utf8'), links ? { repoDir: dirname(resolve(file)) } : {});
    for (const problem of problems) console.log(`${file}: ${problem.level}: ${problem.message}`);
    if (problems.some((problem) => problem.level === 'error')) failed = true;
  }
  if (!failed) console.log(`${files.length} README(s) follow the template.`);
  process.exit(failed ? 1 : 0);
}
