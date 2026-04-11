#!/usr/bin/env node
/**
 * generate-stats.js
 * Scans the Maqāmāt III vault and outputs vault-stats.json.
 *
 * JSON structure mirrors the directory tree:
 *   {
 *     name, path, type: "folder"|"file",
 *     wordCount,          // cumulative for folders, own count for files
 *     fileCount,          // cumulative chapter files (excludes Inserts/Notes)
 *     status,             // files only — from frontmatter, or null
 *     isChapter,          // true if file should be tracked for status
 *     children: [...]     // folders only
 *   }
 *
 * Wordcounts for folders are the sum of all descendant files (recursive).
 *
 * Usage:  node generate-stats.js
 * Output: vault-stats.json  (next to this script in (JS)/)
 *         ../vault-stats.json is also written to vault root for the dashboard
 */

const fs   = require('fs');
const path = require('path');

// ─── Config ──────────────────────────────────────────────────────────────────

const VAULT   = path.resolve(__dirname, '..');
const OUT     = path.resolve(VAULT, 'vault-stats.json');

// Top-level directories to skip entirely
const SKIP_DIRS = new Set(['.git', '.obsidian', '.claude', '(JS)', 'Assets']);

// File-name prefixes that mark non-chapter files (no status tracking)
const NON_CHAPTER_PREFIXES = ['(Insert)', '(Notes)', '(Transcript)', '(Note)'];

// Frontmatter parsing ─────────────────────────────────────────────────────────

function parseFrontmatter(content) {
  const m = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) return {};
  const yaml = m[1];
  const result = {};
  for (const line of yaml.split('\n')) {
    const kv = line.match(/^(\w[\w -]*):\s*(.*)$/);
    if (kv) result[kv[1].trim()] = kv[2].trim();
  }
  return result;
}

function countWords(content) {
  // Strip frontmatter
  const stripped = content.replace(/^---[\s\S]*?---\n/, '');
  // Strip markdown syntax
  const plain = stripped
    .replace(/```[\s\S]*?```/g, '')   // code blocks
    .replace(/`[^`]+`/g, '')          // inline code
    .replace(/!\[.*?\]\(.*?\)/g, '')  // images
    .replace(/\[.*?\]\(.*?\)/g, '')   // links
    .replace(/[#*_~>|]/g, '')         // md characters
    .trim();
  if (!plain) return 0;
  return plain.split(/\s+/).filter(Boolean).length;
}

function isChapterFile(filename) {
  const base = path.basename(filename);
  return !NON_CHAPTER_PREFIXES.some(p => base.startsWith(p));
}

// ─── Tree builder ─────────────────────────────────────────────────────────────

function buildTree(dirPath, relativePath) {
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  const children = [];

  for (const entry of entries) {
    const childRel  = relativePath ? `${relativePath}/${entry.name}` : entry.name;
    const childFull = path.join(dirPath, entry.name);

    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      const subtree = buildTree(childFull, childRel);
      if (subtree) children.push(subtree);

    } else if (entry.isFile() && entry.name.endsWith('.md')) {
      const content   = fs.readFileSync(childFull, 'utf8');
      const fm        = parseFrontmatter(content);
      const words     = countWords(content);
      const chapter   = isChapterFile(entry.name);

      children.push({
        name:      entry.name,
        path:      childRel,
        type:      'file',
        wordCount: words,
        fileCount: chapter ? 1 : 0,
        status:    chapter ? (fm.status || null) : undefined,
        isChapter: chapter,
      });
    }
  }

  if (!children.length) return null;

  // Cumulative stats
  const wordCount = children.reduce((s, c) => s + c.wordCount, 0);
  const fileCount = children.reduce((s, c) => s + c.fileCount, 0);

  // Status breakdown (chapters only)
  const statusCounts = { placeholder: 0, stub: 0, rough: 0, drafted: 0, unset: 0 };
  function tally(nodes) {
    for (const n of nodes) {
      if (n.type === 'file' && n.isChapter) {
        const s = n.status || 'unset';
        if (s in statusCounts) statusCounts[s]++;
        else statusCounts.unset++;
      }
      if (n.children) tally(n.children);
    }
  }
  tally(children);

  return {
    name:         path.basename(dirPath),
    path:         relativePath || '.',
    type:         'folder',
    wordCount,
    fileCount,
    statusCounts,
    children,
  };
}

// ─── Run ──────────────────────────────────────────────────────────────────────

console.log('Scanning vault...');
const tree = buildTree(VAULT, '');

// Top-level summary
const totalWords = tree.wordCount;
const totalFiles = tree.fileCount;
const totalStatus = tree.statusCounts;

const output = {
  generated:   new Date().toISOString(),
  totalWords,
  totalFiles,
  totalStatus,
  tree,
};

fs.writeFileSync(OUT, JSON.stringify(output, null, 2));
console.log(`✓ vault-stats.json written`);
console.log(`  Total words:  ${totalWords.toLocaleString()}`);
console.log(`  Total files:  ${totalFiles}`);
console.log(`  Status breakdown:`, totalStatus);
