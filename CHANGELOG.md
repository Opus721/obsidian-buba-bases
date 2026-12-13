# Changelog

## 1.0.5

- Both groups in a view grouped by a Checkbox property show the current property name. Checked and unchecked icons identify the two states.
- Status, Select, and Multi-select pickers keep the option list and selected values in sync after an option is edited. Renaming a selected option preserves the selection.

Existing databases continue to use the same file format. These changes follow Buba Obsidian 1.7.6. [Source details](vendor/README.md)

[Release 1.0.5](https://github.com/Opus721/obsidian-buba-bases/releases/tag/1.0.5) · [Android 1.0.5 manual package](https://github.com/Opus721/obsidian-buba-bases/releases/download/1.0.5/Buba-Bases-Android-1.0.5.zip)

## 1.0.4

- Cut, copy, or remove supported Markdown blocks from the block menu. On desktop, drag the block handle to reorder blocks. On mobile, the menu offers **Move up** and **Move down** for supported blocks.
- Compact links for the record's own attachments align the block handle with the file icon and use the editor background. **Remove from page** removes that occurrence and keeps the file in the database.
- Reorder Select and Multi-select choices from the record page in the field settings or the picker with an empty search.

These editor changes follow Buba Obsidian 1.7.5. [Source details](vendor/README.md)

[Android 1.0.4 manual package](https://github.com/Opus721/obsidian-buba-bases/releases/download/1.0.4/Buba-Bases-Android-1.0.4.zip)

## 1.0.3

- Preview supported images, videos, TXT files, and PDFs in Obsidian. Browse PDFs up to 64 MiB using Obsidian's PDF.js. On mobile, export files manually to use them in an external app.
- On desktop, open supported attachments in the system's default app. Only PSD, PSB, DOCX, and PPTX support automatic write-back while Buba Bases is running and the database is current and editable. Other external opens are for viewing. Edits that cannot be written back stay in the working copy outside the vault.

[Android 1.0.3 manual package](https://github.com/Opus721/obsidian-buba-bases/releases/download/1.0.3/Buba-Bases-Android-1.0.3.zip)

## 1.0.2

- On Android, stop a stale save before appending when the file has the same size but the storage provider reports a changed modification time.
- Adjust the editor height when the phone keyboard opens.
- Use the local author when the default author is archived.
- Keep the plugin's main.js under 5 MB.

The database format is unchanged. Existing databases need no migration. [Android 1.0.2 manual package](https://github.com/Opus721/obsidian-buba-bases/releases/download/1.0.2/Buba-Bases-Android-1.0.2.zip)

## 1.0.1

- Fixed saving large attachments to a new file on desktop.
- Fixed exporting a database to a folder containing JSON, Markdown, and attachments on desktop.

Update the three desktop plugin files together. You can keep using your existing databases. [Android 1.0.1 manual package](https://github.com/Opus721/obsidian-buba-bases/releases/download/1.0.1/Buba-Bases-Android-1.0.1.zip)

## 1.0.0

First public release of Buba Bases.

- Create and edit portable `.bubabase` databases in Obsidian. Each file carries its tables, records, saved views, embedded attachments, and revision history.
- Switch between Table, Board, and List. Set view filters, sorting, and groups. Open record pages with typed properties, Markdown, files, and discussions.
- Add records from templates, set a default status for new records, and import or export rows as CSV.
- Check the current revision before writing to an open file. Retrieve rejected input from unsaved edits. Back up a database or recover a verifiable revision into a separate file.
- Distribute a desktop build for the Community directory and a separate, manually installed Android ZIP. On Android, open the database with the system file picker and choose between editing a separate copy or the original where that option is available.
- Inspect, update, back up, and export a database with the standalone Node.js CLI. Optionally raise a local database's per-attachment limit to 512 MiB. Attachments over 200 MiB are available as file links. [CLI guide](docs/CLI.md)

Requires Obsidian 1.15.1 or later. [Install and compatibility](README.md#install)
