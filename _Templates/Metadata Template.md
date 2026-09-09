_Written by Claude._

Reference sheet of every YAML frontmatter field currently in use across the vault, compiled 2026-08-21 from a scan of all 420 markdown files (148 had frontmatter). Copy the block below into a new doc and delete whichever fields don't apply — per [[Meta]], fields stay alphabetical except `Notes`, which always comes last.

In VSCode, type `maqfm` at the start of a new `.md` file and press Tab to insert this same block with cursor stops through each field, instead of copy-pasting — see `.vscode/maqamat.code-snippets`.

```yaml
---
aliases:
  - 
book candidates:
  - 
campaigns:
  - 
related entries:
  - "[[]]"
status: 
tags:
  - 
notes: 
---
```

## Field notes

- **aliases** — lowercase key (Obsidian-reserved). Alternate names/titles for the entry, used for search and link resolution. Plain strings, no wikilink brackets. e.g. `Force & Communication.md` → `aliases: [Star Wars]`.
- **book candidates** — which of the sixteen Books this entry might belong in. Values are the "Book of ___" name only, no prefix: Arrows, Coins, Cycles, Divination, Games, Gardens, Journeys, Magic, Names, Pearls, Proverbs, Provinces, Right-On, Streams, Tunnels, the Wilderness. A file can list multiple candidates before it's placed.
- **campaigns** — cross-cutting experiential threads (e.g. `California Dreamin'`, `Wild West`, `Apocalypse`, `Big Now`, `Dioramas`) distinct from Book placement. Some entries use a wikilink (`"[[California Dreamin']]"`), others a bare name (`Big Now`) — both patterns are in live use; bare name is more common for single-word/short campaign names.
- **related entries** — wikilinks to other notes this one connects to. Always quoted wikilinks: `"[[Note Name]]"`.
- **status** — drafting stage. One of: `placeholder` | `stub` | `rough` | `drafted`. Omit the field entirely for untouched/unset entries — that's what the stats script (`_Code/generate-stats.js`) counts as "unset," not a fifth value.
- **tags** — lowercase key (Obsidian-reserved). Always lowercase and hyphenated per [[Meta]], e.g. `los-angeles`, `james-c-scott`, `the-zapotec`.
- **Notes** — freeform scratch/meta commentary about the entry itself (open questions, provenance, "why is this here" reasoning). Always last, regardless of the alphabetical rule. Can be a single quoted string or, for short notes, unquoted plain text.
