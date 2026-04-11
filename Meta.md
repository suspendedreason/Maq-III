## Technical specs

1. The `wordcount` alias can be called from within any folder to recursively fetch total words nested within all that folder's MD files.

As of 260128, it appears, on consultation with Cristóbal, that the best technological approach for the Maqamat is to build it out of Markdown files, with custom code to demarcate links (wormholes, campaigns, and so on), and then building a MD to TEX compiler.
- Some system for managing keywords (==stream==, ==pearl==) and a glossary
- Some system for indexing

## Custom Markdown Syntax

### `==term==` — Keyword flagging
Double equals marks flag a keyword or term for the glossary and/or index. Obsidian renders this as highlight; in the LaTeX compiler it will resolve to an index entry or styled term. Used for recurring conceptual vocabulary (e.g. ==stream==, ==pearl==, ==wormhole==).

### `[[wikilink]]` — Internal hypertext (wormholes)
Standard Obsidian wikilink syntax. Used for direct navigational links between notes — the "wormholes" described in the project's hypertext structure. These are hard links: one specific file pointing to another.

### Thematic echo links — TBD syntax
Distinct from wormholes. A softer link indicating that a passage *rhymes with* or *resonates structurally with* another section, without being a direct reference. More like a marginal annotation: "this section is doing the same move as X." Syntax to be developed; candidate: `{~ [[target]] }` or a dedicated frontmatter `echoes:` field.

### Inline placement-TBD fragments — TBD syntax
The inline equivalent of `(Insert)` files: a block of finished or near-finished prose that belongs somewhere in the book but whose exact placement is undecided. Syntax to be developed; candidate: `{? fragment text ?}` or a fenced block with `type: insert`.

## Relationship to Maqamat ecosystem

Obsidian is the single source of truth.

Updates to other versions (e.g. published versions) must also be added to Obsidian versions.

Each Obsidian entry should be at least a page or text-frame "cut-out."

## Page Types

### Inserts

### Pseudojourno

## Metadata

Metadata is organized alphabetically, except for "Notes" which always comes last.

Tags are always lowercase and hyphenated, e.g. `los-angeles`.

## Campaigns

Open Q: How do campaigns differ from index entries, e.g. 'California entries.'

### By experience

- Hikes
- Drives
- Screenings