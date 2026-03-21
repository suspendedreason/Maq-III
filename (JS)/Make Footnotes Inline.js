module.exports = async (params) => {
  const { app, obsidian } = params;
  const Notice = obsidian?.Notice;

  const editor = app.workspace.activeEditor?.editor;
  if (!editor) {
    if (Notice) new Notice("No active editor found.");
    return;
  }

  let text = editor.getValue();

  // Match footnote definitions, including simple indented continuation lines.
  const defRegex =
    /^\[\^([^\]]+)\]:\s*(.*(?:\n(?!\[\^[^\]]+\]:)(?:[ \t]{4}.*|\s*$))*)/gm;

  const footnotes = new Map();
  let match;

  while ((match = defRegex.exec(text)) !== null) {
    const id = match[1];
    const content = match[2]
      .replace(/\n[ \t]{4}/g, "\n")
      .replace(/\n+/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      // Inline footnotes don't safely tolerate nested square brackets.
      // Convert them to parens rather than escaping them.
      .replace(/\[/g, "(")
      .replace(/\]/g, ")");

    footnotes.set(id, content);
  }

  if (footnotes.size === 0) {
    if (Notice) new Notice("No footnotes found.");
    return;
  }

  // First remove all definition blocks from the text.
  text = text.replace(defRegex, "");

  // Then replace remaining references in the main body only.
  text = text.replace(/\[\^([^\]]+)\]/g, (full, id) => {
    const content = footnotes.get(id);
    return content ? `^[${content}]` : full;
  });

  // Clean up excess blank lines
  text = text
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]+\n/g, "\n")
    .trimEnd();

  editor.setValue(text);

  if (Notice) new Notice("Converted footnotes to inline footnotes.");
};