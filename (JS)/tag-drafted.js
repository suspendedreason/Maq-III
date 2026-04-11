#!/usr/bin/env node
/**
 * tag-drafted.js
 * Adds `status: drafted` to the frontmatter of specified files.
 * If no frontmatter exists, creates a minimal one.
 * Inserts status alphabetically before `tags:` and after `Related entries:`,
 * with `Notes:` always last (per vault convention).
 *
 * Usage: node tag-drafted.js
 */

const fs   = require('fs');
const path = require('path');

const VAULT = path.resolve(__dirname, '..');

const FILES = [
  'Book of Magic/Marvel Parsons, Strange Angel.md',
  'Book of Names/Abrão.md',
  'Book of Names/Awad.md',
  'Book of Names/Big Chief.md',
  'Book of Names/Lucia.md',
  'Book of Names/Dawnland.md',
  'Book of Gardens/1. Intro.md',
  'Book of Gardens/2. Walls.md',
  'Book of Gardens/6. Hybrids.md',
  'Book of Streams/11. Quabbin.md',
  'Book of Streams/The Sea/The Way of Water.md',
  'Book of Cycles/1. Intro.md',
  'Book of Names/Leary.md',
  'Book of Arrows/Energy.md',
];

function addStatusToFrontmatter(content, status) {
  const fmMatch = content.match(/^(---\r?\n)([\s\S]*?)(\r?\n---)/);

  if (!fmMatch) {
    // No frontmatter — prepend a minimal block
    return `---\nstatus: ${status}\n---\n\n${content.trimStart()}`;
  }

  const open  = fmMatch[1];
  const yaml  = fmMatch[2];
  const close = fmMatch[3];
  const rest  = content.slice(fmMatch[0].length);

  // If status already set, update it
  if (/^status:/m.test(yaml)) {
    const updated = yaml.replace(/^status:.*$/m, `status: ${status}`);
    return `${open}${updated}${close}${rest}`;
  }

  // Insert status alphabetically: after 'Related entries', before 'tags'
  // Falls back to inserting before 'Notes' (always last), or at end of block
  const lines   = yaml.split('\n');
  let insertIdx = lines.length; // default: end of frontmatter

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    // Insert before tags: or Notes:
    if (/^tags:/i.test(line) || /^Notes:/i.test(line)) {
      insertIdx = i;
      break;
    }
  }

  lines.splice(insertIdx, 0, `status: ${status}`);
  return `${open}${lines.join('\n')}${close}${rest}`;
}

let tagged = 0;
let skipped = 0;

for (const rel of FILES) {
  const fullPath = path.join(VAULT, rel);

  if (!fs.existsSync(fullPath)) {
    console.warn(`  ✗ NOT FOUND: ${rel}`);
    skipped++;
    continue;
  }

  const original = fs.readFileSync(fullPath, 'utf8');
  const updated  = addStatusToFrontmatter(original, 'drafted');

  if (original === updated) {
    console.log(`  ~ unchanged: ${rel}`);
  } else {
    fs.writeFileSync(fullPath, updated, 'utf8');
    console.log(`  ✓ tagged:    ${rel}`);
    tagged++;
  }
}

console.log(`\nDone. ${tagged} files tagged, ${skipped} not found.`);
