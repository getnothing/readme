// Checks that a README follows the getnothing template: header, section order, table of contents, links.
// Usage: node scripts/check-readme.ts [--no-links] <README.md>... (exits 1 on any error). No dependency, Node 26.
import { existsSync, readFileSync } from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';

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

/** Lines outside fenced code blocks (CommonMark: ≤3 spaces of indent, a closing fence of the same character, at least
 * as long, with no info string), blanked so line numbers are kept. */
function proseLines(markdown: string): string[] {
  const lines: string[] = [];
  let fence: { char: string; length: number } | null = null;
  for (const line of markdown.split('\n')) {
    const marker = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
    if (fence === null) {
      if (marker && !(marker[1]![0] === '`' && marker[2]!.includes('`'))) {
        fence = { char: marker[1]![0]!, length: marker[1]!.length };
        lines.push('');
      } else {
        lines.push(line);
      }
      continue;
    }
    if (marker && marker[1]![0] === fence.char && marker[1]!.length >= fence.length && marker[2]!.trim() === '') {
      fence = null;
    }
    lines.push('');
  }
  return lines;
}

/** The anchor GitHub gives a heading (github-slugger rules), with U+FE0F percent-encoded as in our tables of contents. */
export function githubAnchor(title: string): string {
  return title
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\p{Pc} -]/gu, '')
    .replaceAll(' ', '-')
    .replaceAll('\uFE0F', '%EF%B8%8F');
}

function safeDecode(value: string): string | null {
  try {
    return decodeURIComponent(value);
  } catch {
    return null;
  }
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

/** Indexes of the longest non-decreasing subsequence: every section outside it is the one out of place. */
function inOrder(values: number[]): Set<number> {
  const tails: number[] = [];
  const previous: number[] = Array.from({ length: values.length }, () => -1);
  for (let i = 0; i < values.length; i++) {
    let low = 0;
    let high = tails.length;
    while (low < high) {
      const mid = (low + high) >> 1;
      if (values[tails[mid]!]! <= values[i]!) low = mid + 1;
      else high = mid;
    }
    if (low > 0) previous[i] = tails[low - 1]!;
    tails[low] = i;
  }
  const kept = new Set<number>();
  for (let i = tails.at(-1) ?? -1; i !== -1; i = previous[i]!) kept.add(i);
  return kept;
}

const EMOJI = /^\P{L}+/u;

function checkSections(lines: string[], problems: Problem[]): void {
  const titles = lines.filter((line) => line.startsWith('## ')).map((line) => line.slice(3).trim());
  const indexes = titles.map((title) => CANONICAL_INDEX.get(normalize(title)) ?? EXTRA_INDEX);

  for (const [position, title] of titles.entries()) {
    if (indexes[position] !== EXTRA_INDEX) continue;
    const emoji = EMOJI.exec(normalize(title))?.[0].trim();
    const twin = CANONICAL_SECTIONS.find((canonical) => EMOJI.exec(normalize(canonical))?.[0].trim() === emoji);
    if (emoji && twin) problems.push({ level: 'error', message: `unknown section '${title}': did you mean '${twin}'?` });
  }

  const kept = inOrder(indexes);
  for (const [position, title] of titles.entries()) {
    if (kept.has(position)) continue;
    const where = indexes[position] === EXTRA_INDEX ? ` (extra sections go right after '${EXTRA_SLOT_AFTER}')` : '';
    problems.push({ level: 'error', message: `'${title}' is out of order${where}` });
  }

  const tocStart = lines.findIndex((line) => line.startsWith('## ') && normalize(line.slice(3)) === normalize(TOC));
  const sections = titles.filter((title) => normalize(title) !== normalize(TOC));
  if (tocStart === -1) {
    if (sections.length > 0) problems.push({ level: 'error', message: `missing '${TOC}'` });
    return;
  }
  const entries: Array<{ text: string; target: string }> = [];
  for (const line of lines.slice(tocStart + 1)) {
    if (line.startsWith('## ')) break;
    const entry = /^\s*(?:[-*+]|\d+\.)\s+\[([^\]]+)\]\(#([^)]*)\)/.exec(line);
    if (entry) entries.push({ text: entry[1]!, target: entry[2]! });
  }
  const listed = new Set(entries.map((entry) => normalize(entry.text)));
  const present = new Set(sections.map(normalize));
  for (const title of sections) {
    if (!listed.has(normalize(title))) {
      problems.push({ level: 'error', message: `'${title}' is missing from the table of contents` });
    }
  }
  for (const entry of entries) {
    if (!present.has(normalize(entry.text))) {
      problems.push({ level: 'error', message: `the table of contents lists '${entry.text}', which has no section` });
      continue;
    }
    const heading = sections.find((title) => normalize(title) === normalize(entry.text))!;
    if (safeDecode(entry.target) !== safeDecode(githubAnchor(heading))) {
      problems.push({
        level: 'error',
        message: `the table of contents anchor of '${entry.text}' is #${entry.target}, GitHub's is #${githubAnchor(heading)}`,
      });
    }
  }
  const tocOrder = entries.map((entry) => normalize(entry.text)).filter((text) => present.has(text));
  const sectionOrder = sections.map(normalize).filter((text) => listed.has(text));
  if (tocOrder.join('\n') !== sectionOrder.join('\n')) {
    problems.push({ level: 'error', message: 'the table of contents is not in the order of the sections' });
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
    const path = safeDecode(target.replace(/[?#].*$/, ''));
    if (path === null) {
      problems.push({ level: 'error', message: `malformed link: ${target}` });
      continue;
    }
    if (path === '') continue;
    const file = resolve(repoDir, path);
    if (relative(repoDir, file).startsWith('..') || isAbsolute(relative(repoDir, file))) {
      problems.push({ level: 'error', message: `relative link points outside the repository: ${target}` });
      continue;
    }
    if (!existsSync(file)) {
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
  if (files.length === 0 || args.includes('--help') || args.includes('-h')) {
    console.error('Usage: node scripts/check-readme.ts [--no-links] <README.md>...');
    process.exit(1);
  }
  let failed = false;
  for (const file of files) {
    if (!existsSync(file)) {
      console.log(`${file}: error: file not found`);
      failed = true;
      continue;
    }
    const problems = checkReadme(readFileSync(file, 'utf8'), links ? { repoDir: dirname(resolve(file)) } : {});
    for (const problem of problems) console.log(`${file}: ${problem.level}: ${problem.message}`);
    if (problems.some((problem) => problem.level === 'error')) failed = true;
  }
  if (!failed) console.log(`${files.length} README(s) follow the template.`);
  process.exit(failed ? 1 : 0);
}
