# Changelog

## 1.0.0

First public release of Buba Bases.

- Create and edit portable `.bubabase` databases in Obsidian. Each file carries its tables, records, saved views, embedded attachments, and revision history.
- Switch between Table, Board, and List. Set view filters, sorting, and groups. Open record pages with typed properties, Markdown, files, and discussions.
- Add records from templates, set a default status for new records, and import or export rows as CSV.
- Check the current revision before writing to an open file. Retrieve rejected input from unsaved edits. Back up a database or recover a verifiable revision into a separate file.
- Distribute a desktop build for the Community directory and a separate, manually installed Android ZIP. On Android, open the database with the system file picker and choose between editing a separate copy or the original where that option is available.
- Inspect, update, back up, and export a database with the standalone Node.js CLI. Optionally raise a local database's per-attachment limit to 512 MiB. Attachments over 200 MiB are available as file links. [CLI guide](docs/CLI.md)

Requires Obsidian 1.15.1 or later. [Install and compatibility](README.md#install)
