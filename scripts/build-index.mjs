import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const CONTENT_DIR = path.join(ROOT, 'public', 'content');
const MANIFEST_OUT = path.join(ROOT, 'src', 'data', 'manifest.json');
const SEARCH_OUT = path.join(ROOT, 'public', 'search-index.json');

const SECTION_LABELS = {
  '00-interview-prep': '00 · Interview Prep',
  '01-foundations': '01 · Foundations',
  '02-model-landscape': '02 · Model Landscape',
  '03-training-and-adaptation': '03 · Training & Adaptation',
  '04-inference-optimization': '04 · Inference Optimization',
  '05-prompting-and-context': '05 · Prompting & Context',
  '06-retrieval-systems': '06 · Retrieval Systems',
  '07-agentic-systems': '07 · Agentic Systems',
  '08-memory-and-state': '08 · Memory & State',
  '09-frameworks-and-tools': '09 · Frameworks & Tools',
  '10-document-processing': '10 · Document Processing',
  '11-infrastructure-and-mlops': '11 · Infrastructure & MLOps',
  '12-security-and-access': '12 · Security & Access',
  '13-reliability-and-safety': '13 · Reliability & Safety',
  '14-evaluation-and-observability': '14 · Evaluation & Observability',
  '15-ai-design-patterns': '15 · AI Design Patterns',
  '16-case-studies': '16 · Case Studies',
  '17-tool-use-and-computer-agents': '17 · Tool Use & Computer Agents',
  '18-voice-and-audio-agents': '18 · Voice & Audio Agents',
  '19-multimodal-generation': '19 · Multimodal Generation',
};

const ROOT_DOC_ORDER = [
  'README.md',
  'GLOSSARY.md',
  'PATTERNS.md',
  'RESEARCH-RADAR.md',
  'COURSES.md',
  'TRANSITION_GUIDE.md',
  'ai_evals_comprehensive_study_guide.md',
  'ai_evals_complete_guide_langwatch_langfuse.md',
  'CONTRIBUTING.md',
];

function formatFilename(filename) {
  const base = filename.replace(/\.md$/i, '');
  if (base.toLowerCase() === 'readme') return 'Overview';
  return base
    .replace(/^\d+-/, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function extractTitle(content, filename) {
  const lines = content.split(/\r?\n/);
  for (const line of lines) {
    const match = line.match(/^#\s+(.+)$/);
    if (match) {
      return match[1].replace(/[*_`]/g, '').trim();
    }
  }
  return formatFilename(filename);
}

function stripMarkdown(md) {
  return md
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[#>*_~|-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function buildDoc(relPath, sectionId, sectionTitle) {
  const fullPath = path.join(CONTENT_DIR, relPath);
  const raw = fs.readFileSync(fullPath, 'utf-8');
  const filename = path.basename(relPath);
  const title = extractTitle(raw, filename);
  const plain = stripMarkdown(raw);
  const words = plain ? plain.split(/\s+/).length : 0;
  const readingMinutes = Math.max(1, Math.ceil(words / 220));
  const slug = relPath === 'README.md' ? '' : relPath.replace(/\.md$/i, '');

  return {
    slug,
    filePath: relPath.replace(/\\/g, '/'),
    title,
    sectionId,
    sectionTitle,
    words,
    readingMinutes,
    plain,
  };
}

function main() {
  if (!fs.existsSync(CONTENT_DIR)) {
    console.error('Content directory not found:', CONTENT_DIR);
    process.exit(1);
  }

  const entries = fs.readdirSync(CONTENT_DIR, { withFileTypes: true });
  const dirs = entries
    .filter((e) => e.isDirectory() && !e.name.startsWith('.'))
    .map((e) => e.name)
    .sort();

  const rootMdFiles = entries
    .filter((e) => e.isFile() && e.name.endsWith('.md'))
    .map((e) => e.name);

  rootMdFiles.sort((a, b) => {
    const ia = ROOT_DOC_ORDER.indexOf(a);
    const ib = ROOT_DOC_ORDER.indexOf(b);
    if (ia !== -1 && ib !== -1) return ia - ib;
    if (ia !== -1) return -1;
    if (ib !== -1) return 1;
    return a.localeCompare(b);
  });

  const sections = [];

  // Overview (README.md)
  if (rootMdFiles.includes('README.md')) {
    const doc = buildDoc('README.md', 'overview', 'Start Here');
    sections.push({
      id: 'overview',
      title: 'Start Here',
      items: [doc],
    });
  }

  // Numbered chapters
  for (const dir of dirs) {
    const dirPath = path.join(CONTENT_DIR, dir);
    const files = fs
      .readdirSync(dirPath, { withFileTypes: true })
      .filter((e) => e.isFile() && e.name.endsWith('.md'))
      .map((e) => e.name)
      .sort((a, b) => {
        if (a.toLowerCase() === 'readme.md') return -1;
        if (b.toLowerCase() === 'readme.md') return 1;
        return a.localeCompare(b);
      });

    if (files.length === 0) continue;

    const sectionTitle = SECTION_LABELS[dir] || formatFilename(dir);
    const items = files.map((f) => buildDoc(path.join(dir, f), dir, sectionTitle));
    sections.push({
      id: dir,
      title: sectionTitle,
      items,
    });
  }

  // Companion & Reference Guides (other root .md files)
  const otherRoot = rootMdFiles.filter((f) => f !== 'README.md');
  if (otherRoot.length > 0) {
    const items = otherRoot.map((f) =>
      buildDoc(f, 'reference-guides', 'Reference & Deep-Dive Guides')
    );
    sections.push({
      id: 'reference-guides',
      title: 'Reference & Deep-Dive Guides',
      items,
    });
  }

  const allDocs = sections.flatMap((s) =>
    s.items.map(({ plain, ...meta }) => meta)
  );

  const searchIndex = sections.flatMap((s) =>
    s.items.map((item) => ({
      slug: item.slug,
      filePath: item.filePath,
      title: item.title,
      sectionTitle: item.sectionTitle,
      text: item.plain.slice(0, 12000),
    }))
  );

  const manifestSections = sections.map((s) => ({
    id: s.id,
    title: s.title,
    items: s.items.map(({ plain, ...meta }) => meta),
  }));

  const totalWords = allDocs.reduce((acc, d) => acc + d.words, 0);

  fs.mkdirSync(path.dirname(MANIFEST_OUT), { recursive: true });
  fs.writeFileSync(
    MANIFEST_OUT,
    JSON.stringify(
      {
        stats: {
          totalDocs: allDocs.length,
          totalChapters: dirs.length,
          totalWords,
        },
        sections: manifestSections,
        docs: allDocs,
      },
      null,
      2
    )
  );

  fs.writeFileSync(SEARCH_OUT, JSON.stringify(searchIndex));
  console.log(
    `Indexed ${allDocs.length} markdown files across ${sections.length} sections (${totalWords.toLocaleString()} words).`
  );
}

main();
