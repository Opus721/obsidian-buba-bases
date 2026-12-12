# Buba Bases CLI

Use the standalone CLI to inspect a local `.bubabase`, make revision-checked edits, or export and recover data. It runs on Node.js 22 or later with access to the paths you supply. Obsidian can stay closed.

## Run the CLI

Use `buba-bases.cjs` from the release assets. To build a copy from the repository, run `npm ci` and `npm run build`. The script is written to `dist/buba-bases-agent/buba-bases.cjs`.

In the examples, run commands from the directory containing the script or replace `buba-bases.cjs` with its path. Start in a scratch directory with files you can edit. Commands write one JSON value to standard output on success. On failure they exit with a nonzero status and write a JSON object with an `error` message to standard error.

```sh
node buba-bases.cjs --help
node buba-bases.cjs create "Trail log.bubabase" "Trail log"
node buba-bases.cjs inspect "Trail log.bubabase"
node buba-bases.cjs tables "Trail log.bubabase"
node buba-bases.cjs schema "Trail log.bubabase" main
```

Supply the `.bubabase` path immediately after the command. Use `inspect` to get the document ID and current revision head, and `schema` to look up table, field, and view IDs. The initial table ID is `main`. Optional table arguments default to it.

## Plan and apply an edit

1. From `inspect`, copy `document.id` to `documentId` and `document.head` to `expectedHead` in the following request.
2. Save the request as UTF-8 JSON in `add-headland.json`. Pick a fresh `operationId` for each intended edit.
3. Run `plan`, review the result, then pass the same request to `apply`. Read the row back to verify the write.

```json
{
  "op": "row.add",
  "documentId": "<document.id>",
  "expectedHead": "<document.head>",
  "operationId": "add-headland-01",
  "tableId": "main",
  "rowId": "headland",
  "title": "Juniper Headland"
}
```

```sh
node buba-bases.cjs plan "Trail log.bubabase" add-headland.json
node buba-bases.cjs apply "Trail log.bubabase" add-headland.json
node buba-bases.cjs row "Trail log.bubabase" headland main
```

A committed edit returns a receipt with the new `head` and revision. For your next change, base the request on the new revision. If the write succeeded but you lost the response, retry the **identical** request with the same operation ID. The CLI returns the original receipt without adding a duplicate edit. Reusing an operation ID for a different request is rejected.

If `expectedHead` is stale, inspect the file again and review the current value before sending a new operation with a new ID. Updating the head alone can hide a change made by someone else. The CLI coordinates cooperating local writers. File delivery and version history across devices depend on your file transfer or sync provider.

### Common requests

Each request includes `op`, `documentId`, `expectedHead`, and `operationId`. Requests scoped to a table use `tableId`. User-chosen IDs can contain up to 80 ASCII letters, digits, underscores, and hyphens, starting with a letter or digit.

| Operation | Additional request fields |
| --- | --- |
| `row.add` | `rowId`, `title`, and optionally `viewId`, `templateId`, or initial `values` by field ID |
| `cell.set` | `rowId`, `fieldId`, and a `value` compatible with the field. Use JSON `null` to clear a writable cell. |
| `row.patch` | `rowId` and a `values` object keyed by field ID. The changes are applied together. |
| `body.set` | `rowId` and `value` containing the entire Markdown body |
| `row.archive` / `row.restore` | `rowId`. The archived row and its history remain available. |
| `field.add` | `field` with `id`, `prop`, `type`, `label`, and type-specific settings |
| `view.add` | `view` with `id`, `name`, `type` (`table`, `board`, or `list`), and ordered field IDs in `columns` |
| `view.configure` | `viewId` and a `settings` object. For example, set `columns` to `["title","amount"]` and `sort` to `[{"field":"amount","direction":"asc"}]` in a table with those field IDs. |

## Read and export data

```sh
node buba-bases.cjs search "Trail log.bubabase" "Juniper" main
node buba-bases.cjs cell "Trail log.bubabase" headland title main
node buba-bases.cjs view "Trail log.bubabase" table main
node buba-bases.cjs export-csv "Trail log.bubabase" trail.csv main table
```

`search` matches active records by title or ID. If `nextOffset` is a number, pass that offset and the returned `head` after the table ID to continue the same search. The revision must match across pages. A full `view` evaluates the saved filter, sort, and groups. For one computed value, use `cell`.

| Command and optional arguments | Purpose |
| --- | --- |
| `inspect`, `tables`, `schema [tableId]`, `capabilities [tableId]` | Inspect the document, configuration, and supported operations for its field types. |
| `rows [tableId]`, `row rowId [tableId]` | Get record IDs or read one record's properties and Markdown. This includes archived records. |
| `graph-value rowId fieldId [tableId]`, `dependencies` | Resolve a relation or rollup, or list missing and external targets. |
| `templates [tableId]`, `record-settings [tableId]`, `discussion rowId [tableId]` | Inspect templates, page settings, and discussions. |
| `history`, `field-history operationId [tableId [rowId]]` | Read saved revision receipts or inspect a field migration. |
| `export-csv output.csv [tableId [viewId]]` | Export the selected view's rows to a new CSV. |
| `export-exchange new-directory` | Export to a new structured exchange directory. It contains a checked copy in parts, along with Markdown for inspection. |
| `plan-exchange directory`, `import-exchange directory` | Check the exchange package or reconstruct a new `.bubabase` from it. The command's database path is the new destination. |

For a CSV import, prepare an `op: "csv.import"` request with the current `documentId` and `expectedHead`, a new `operationId` and `importId`, and the target `tableId`. Run `plan-csv` with the database, request JSON, and input CSV paths. If the report allows the import, add the returned `sha256` to the request and pass the same paths to `import-csv`. The input limit is 512 KiB. Exported CSV represents the view's cells. For transfer with media and history, copy the `.bubabase` itself or use the structured exchange commands.

## Embedded files

```sh
node buba-bases.cjs list-assets "Trail log.bubabase"
node buba-bases.cjs asset-uses "Trail log.bubabase" headland-photo
node buba-bases.cjs export-asset "Trail log.bubabase" headland-photo headland.jpg
```

The latter two commands require an existing asset ID from `list-assets`. Use a new output path for `export-asset`. For older binary archive members, `attachments` lists stored paths and `extract` takes a path such as `attachments/headland-photo` and a fresh output path.

To import a binary into a record's `files` field, create a request with `op: "attachment.import"` and the usual document and operation IDs. Set `tableId`, `rowId`, `fieldId`, a new `assetId`, the final filename in `name`, the byte count in `bytes`, and the lowercase SHA-256 hex digest in `sha256`. First run `plan-attachment database.bubabase request.json input.jpg`, then `import-attachment` with the same arguments. The bytes, metadata, and cell link are committed together. The source path is supplied separately from the name stored in the database.

Removing a file from a record can leave its bytes in earlier revisions. The `clean-without-asset database.bubabase assetId new.bubabase` command checks for references and creates a separate cleaned copy when the checks permit it. Review any output and its remaining data before sharing.

### Attachment size limit

The default import limit is 200 MiB per attachment. Use `attachment.configureLimit` to set it to 5 MiB (`5242880` bytes), 200 MiB (`209715200` bytes), or 512 MiB (`536870912` bytes) for the selected database. Use 512 MiB for local storage and manual transfer. A sync provider applies its own limit to the entire archive.

Use the current ID and head from `inspect` and a new operation ID. Save the request and run `plan` and `apply` as in the example above.

```json
{
  "op": "attachment.configureLimit",
  "documentId": "<document.id>",
  "expectedHead": "<document.head>",
  "operationId": "attachment-limit-01",
  "bytes": 536870912
}
```

The limit applies to subsequent imports. Reopen the database in Obsidian after setting it in the CLI. In Obsidian, files above 200 MiB are offered as file links that can save a verified copy. The `export-asset` command streams the bytes to a new destination.

## Validate, back up, and recover

```sh
node buba-bases.cjs validate-format "Trail log.bubabase"
node buba-bases.cjs backup "Trail log.bubabase" "Trail log backup.bubabase"
node buba-bases.cjs recover "Trail log.bubabase" "Trail log recovered.bubabase"
node buba-bases.cjs inspect "Trail log recovered.bubabase"
```

Use a new destination for each backup or recovery. `backup` verifies a complete saved file. After an interrupted save or damaged revision, `recover` searches for a verifiable revision and writes it to a separate file. The result preserves the source for inspection. Open the recovered file and verify the most recent records and embedded files before resuming edits. Use `upgrade-copy` to make a verified copy of a supported v1 file.

If an interrupted local writer left a lock, ensure the editor or CLI operation has ended before trying to write again. Recovery to a new path lets you keep the affected file and lock for diagnosis.

Database copies, exchange packages, and CLI output can contain personal data and earlier revisions. Keep files and command output where only intended readers can access them.
