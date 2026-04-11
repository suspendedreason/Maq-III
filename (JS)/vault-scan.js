#!/usr/bin/env node
/**
 * vault-scan.js
 * Recursively scans the Maq III vault, parses frontmatter,
 * counts words per file, and aggregates by folder.
 *
 * Usage:
 *   node vault-scan.js                        # uses parent dir as vault root
 *   node vault-scan.js /path/to/vault         # explicit vault path
 *   node vault-scan.js /path/to/vault out.json  # explicit output path
 *
 * Output: vault-stats.json (in same folder as this script)
 */

const fs   = require('fs');
const path = require('path');

// ─── Config ──────────────────────────────────────────────────────────────────

const VAULT_PATH  = process.argv[2] || path.resolve(__dirname, '..');
const OUTPUT_PATH = process.argv[3] || path.join(__dirname, 'vault-stats.json');

// Directories to skip entirely
const SKIP_DIRS = new Set([
  '.git', '.obsidian', '.claude', 'Assets', '(JS)', 'Recordings'
]);

// File name prefixes that indicate Insert/Notes — these get no status tag
const INSERT_NOTE_PREFIXES = [
  '(Insert)', '(Notes)', '(Transcript)', '(Pseudojourno)'
];

function isInsertOrNote(filename) {
  return INSERT_NOTE_PREFIXES.some(p => filename.startsWith(p));
}

// ─── Frontmatter Parser ───────────────────────────────────────────────────────
// Handles: key: value, key: (empty), list items (- value), quoted values

function parseFrontmatter(content) {
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return { frontmatter: {}, body: content };

  const yaml = match[1];
  const body = content.slice(match[0].length);
  const frontmatter = {};

  let currentKey  = null;
  let currentList = null;

  for (const rawLine of yaml.split('\n')) {
    const line = rawLine.trimEnd();
    if (!line) continue;

    // List item (indented dash)
    const listMatch = line.match(/^\s+-\s*(.*)$/);
    if (listMatch && currentKey) {
      if (!Array.isArray(frontmatter[currentKey])) {
        frontmatter[currentKey] = [];
      }
      const val = listMatch[1].replace(/^['"]|['"]$/g, '').trim();
      if (val) frontmatter[currentKey].push(val);
      continue;
    }

    // Key: value
    const kvMatch = line.match(/^([A-Za-z_][^:]*):\s*(.*)$/);
    if (kvMatch) {
      currentKey  = kvMatch[1].trim();
      currentList = null;
      const raw   = kvMatch[2].trim();
      if (raw === '' || raw === '~' || raw === 'null') {
        frontmatter[currentKey] = null;
      } else {
        frontmatter[currentKey] = raw.replace(/^['"]|['"]$/g, '');
      }
    }
  }

  return { frontmatter, body };
}

// ─── Word Counter ─────────────────────────────────────────────────────────────
// Strips common markdown syntax before splitting on whitespace.

function countWords(body) {
  return body
    .replace(/```[\s\S]*?```/g, ' ')   // fenced code blocks
    .replace(/`[^`]*`/g, ' ')          // inline code
    .replace(/!\[\[.*?\]\]/g, ' ')     // embedded images/files
    .replace(/\[\[.*?\]\]/g, ' ')      // wikilinks
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1') // markdown links (keep text)
    .replace(/^#{1,6}\s+/gm, '')       // headings
    .replace(/^[-*+]\s+/gm, '')        // list bullets
    .replace(/^>\s*/gm, '')            // blockquotes
    .replace(/[*_~^=]/g, '')           // inline formatting chars
    .replace(/---/g, '')               // hr
    .split(/\s+/)
    .filter(w => w.length > 0)
    .length;
}

// ─── Directory Walker ─────────────────────────────────────────────────────────

function walkDir(dirPath, vaultRoot, results = []) {
  let entries;
  try {
    entries = fs.readdirSync(dirPath, { withFileTypes: true });
  } catch {
    return results;
  }

  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue;
    if (SKIP_DIRS.has(entry.name))  continue;

    const fullPath = path.join(dirPath, entry.name);

    if (entry.isDirectory()) {
      walkDir(fullPath, vaultRoot, results);
    } else if (entry.isFile() && entry.name.endsWith('.md')) {
      const relativePath = path.relative(vaultRoot, fullPath);
      const folder       = path.relative(vaultRoot, dirPath) || '/';

      let content = '';
      try {
        content = fs.readFileSync(fullPath, 'utf8');
      } catch {
        continue;
      }

      const { frontmatter, body } = parseFrontmatter(content);
      const wordCount = countWords(body);

      let stat;
      try { stat = fs.statSync(fullPath); } catch { continue; }

      results.push({
        path:          relativePath,
        folder,
        filename:      entry.name,
        isInsertOrNote: isInsertOrNote(entry.name),
        wordCount,
        lastModified:  stat.mtime.toISOString(),
        frontmatter,
      });
    }
  }

  return results;
}

// ─── Folder Aggregator ────────────────────────────────────────────────────────

function aggregateFolders(files) {
  const map = {};

  for (const file of files) {
    const f = file.folder;
    if (!map[f]) {
      map[f] = {
        path:             f,
        fileCount:        0,
        wordCount:        0,
        chapterFileCount: 0,
        statusCounts:     {},
      };
    }

    map[f].fileCount++;
    map[f].wordCount += file.wordCount;

    if (!file.isInsertOrNote) {
      map[f].chapterFileCount++;
      const status = file.frontmatter?.status || 'untagged';
      map[f].statusCounts[status] = (map[f].statusCounts[status] || 0) + 1;
    }
  }

  return Object.values(map).sort((a, b) => a.path.localeCompare(b.path));
}

// ─── Main ─────────────────────────────────────────────────────────────────────

function main() {
  console.log(`Scanning vault: ${VAULT_PATH}`);
  const t0 = Date.now();

  const files       = walkDir(VAULT_PATH, VAULT_PATH);
  const folderStats = aggregateFolders(files);

  const totalWordCount  = files.reduce((s, f) => s + f.wordCount, 0);
  const chapterFiles    = files.filter(f => !f.isInsertOrNote);
  const statusCounts    = {};

  for (const f of chapterFiles) {
    const s = f.frontmatter?.status || 'untagged';
    statusCounts[s] = (statusCounts[s] || 0) + 1;
  }

  const output = {
    generated:  new Date().toISOString(),
    vaultPath:  VAULT_PATH,
    summary: {
      totalFiles:      files.length,
      totalWordCount,
      chapterFiles:    chapterFiles.length,
      insertNoteFiles: files.length - chapterFiles.length,
      statusCounts,
    },
    folders: folderStats,
    files:   files.map(f => ({
      path:          f.path,
      folder:        f.folder,
      filename:      f.filename,
      isInsertOrNote: f.isInsertOrNote,
      wordCount:     f.wordCount,
      lastModified:  f.lastModified,
      frontmatter:   f.frontmatter,
    })),
  };

  fs.writeFileSync(OUTPUT_PATH, JSON.stringify(output, null, 2));

  const elapsed = ((Date.now() - t0) / 1000).toFixed(2);
  console.log(`✓ ${files.length} files scanned in ${elapsed}s`);
  console.log(`  Total words:   ${totalWordCount.toLocaleString()}`);
  console.log(`  Chapter files: ${chapterFiles.length}`);
  console.log(`  Status breakdown:`, statusCounts);
  console.log(`  Output: ${OUTPUT_PATH}`);
}

main();
