# Buba Bases recipes

Run these examples in a new scratch directory. `bb` stands for `node "<skill-dir>/scripts/buba-bases.mjs"`. Run `bb --help` for the CLI commands. [Buba Bases CLI 1.0.4](https://github.com/Opus721/obsidian-buba-bases/blob/1.0.4/docs/CLI.md)

## Create a base and add a typed record

```sh
bb create "Trail log.bubabase" "Trail log"
bb inspect "Trail log.bubabase"
bb schema "Trail log.bubabase" main
```

For each JSON request below, use the current `document.id` and `document.head` from `inspect` in place of `<id>` and `<head>`. Save requests as UTF-8 JSON. Run the plan before applying each request, and proceed only when it succeeds and the proposed change matches the intent. Use a fresh `operationId` for each distinct write.

Save as `distance.json`.

```json
{
  "op": "field.add", "documentId": "<id>", "expectedHead": "<head>", "operationId": "field-distance",
  "tableId": "main",
  "field": {"id": "distance", "prop": "note.distance", "type": "number", "label": "Distance"}
}
```

```sh
bb plan "Trail log.bubabase" distance.json
bb apply "Trail log.bubabase" distance.json
```

Use the same `plan` and `apply` sequence for `surveyed.json`, then `add.json`, refreshing the revision between writes.

```json
{
  "op": "field.add", "documentId": "<id>", "expectedHead": "<head>", "operationId": "field-surveyed",
  "tableId": "main",
  "field": {"id": "surveyed", "prop": "note.surveyed", "type": "checkbox", "label": "Surveyed"}
}
```

```json
{
  "op": "row.add", "documentId": "<id>", "expectedHead": "<head>", "operationId": "add-ridge",
  "tableId": "main", "rowId": "ridge", "title": "Juniper Ridge",
  "values": {"distance": 5.2, "surveyed": false}
}
```

To show the new fields in the scratch base's table view, plan and apply `view.json`.

```json
{
  "op": "view.configure", "documentId": "<id>", "expectedHead": "<head>", "operationId": "view-trails",
  "tableId": "main", "viewId": "table", "settings": {"columns": ["title", "distance", "surveyed"]}
}
```

Changing columns is optional for record edits. For an existing base, read the view's columns with `schema`, keep the existing IDs in order, and add the new IDs. Set only `settings.columns` to preserve other view settings.

```sh
bb search "Trail log.bubabase" "Juniper" main
bb row "Trail log.bubabase" ridge main
bb cell "Trail log.bubabase" ridge distance main
bb view "Trail log.bubabase" table main
```

`search` finds active rows by title or ID. Use `row` for the full record and its Markdown body, `cell` for one field, and `view` for the saved filter, sort, and groups. Confirm the view shows `title`, `distance`, and `surveyed` in that order.

## Update a body and a single cell

Read the row at the current revision before changing it. Plan and apply `body.json` first. `body.set` replaces the whole Markdown body, so preserve any text you still want in `value`.

```json
{
  "op": "body.set", "documentId": "<id>", "expectedHead": "<head>", "operationId": "notes-ridge",
  "tableId": "main", "rowId": "ridge", "value": "## Field notes\n\nFollow the north trail."
}
```

Plan and apply `cell.json` at the resulting revision. This updates only `distance`.

```json
{
  "op": "cell.set", "documentId": "<id>", "expectedHead": "<head>", "operationId": "measure-ridge",
  "tableId": "main", "rowId": "ridge", "fieldId": "distance", "value": 5.7
}
```

Read `ridge` again. Expect distance `5.7`, surveyed `false`, and the Markdown from `body.json`. After a lost response, retry the identical request with the same operation ID. On a revision conflict, inspect the base and read the affected values again before deciding on a fresh request with a new operation ID.

## Import new rows from CSV

Use CSV for flat row data. Save the following as `trails.csv`. Put the title first and match other headers to the field labels you intend to fill.

```csv
Title,Distance
Cedar Loop,3.4
```

Save as `csv.json`.

```json
{
  "op": "csv.import", "documentId": "<id>", "expectedHead": "<head>", "operationId": "csv-cedar",
  "tableId": "main", "importId": "cedar-batch"
}
```

```sh
bb plan-csv "Trail log.bubabase" csv.json trails.csv
```

Check `report.allowed`, `report.rows`, and any new fields or options. If the plan is right, add its top-level `sha256` to `csv.json` and keep the CSV bytes unchanged. Fresh import IDs can create more rows from the same CSV. Use the identical finalized request and input to retry a lost response.

```sh
bb import-csv "Trail log.bubabase" csv.json trails.csv
bb search "Trail log.bubabase" "Cedar Loop" main
```

Read the result by its returned row ID and confirm the distance is the number `3.4`.

## Embed an attachment and verify a portable copy

Plan and apply `files.json` to add a file field.

```json
{
  "op": "field.add", "documentId": "<id>", "expectedHead": "<head>", "operationId": "field-files",
  "tableId": "main", "field": {"id": "files", "prop": "note.files", "type": "files", "label": "Files"}
}
```

With a small local `photo.png`, get the byte count and lowercase SHA-256 for `photo.json`.

```sh
node -e "const b=require('node:fs').readFileSync(process.argv[1]); console.log(JSON.stringify({bytes:b.length,sha256:require('node:crypto').createHash('sha256').update(b).digest('hex')}))" photo.png
```

Replace `69` with the measured byte count and `<sha256>` with the measured digest.

```json
{
  "op": "attachment.import", "documentId": "<id>", "expectedHead": "<head>", "operationId": "import-ridge-photo",
  "tableId": "main", "rowId": "ridge", "fieldId": "files", "assetId": "ridge-photo",
  "name": "photo.png", "bytes": 69, "sha256": "<sha256>"
}
```

```sh
bb plan-attachment "Trail log.bubabase" photo.json photo.png
bb import-attachment "Trail log.bubabase" photo.json photo.png
```

The import adds bytes to the base and links `ridge-photo` in the file field. Repeat the scratch `view.json` recipe with a fresh head and operation ID, setting `settings.columns` to `["title", "distance", "surveyed", "files"]`. Run `bb view "Trail log.bubabase" table main` and confirm `ridge` has `["ridge-photo"]` in `values.files`.

To show the same image in the record body, append `\n\n![Ridge photo](attachments/ridge-photo)` to the JSON `value` in a new `body.set` request using the latest head and a new operation ID. Plan and apply it. Use fresh output paths for the copy and export.

```sh
bb backup "Trail log.bubabase" "Portable copy.bubabase"
bb validate-format "Portable copy.bubabase"
bb row "Portable copy.bubabase" ridge main
bb list-assets "Portable copy.bubabase"
bb asset-uses "Portable copy.bubabase" ridge-photo
bb export-asset "Portable copy.bubabase" ridge-photo exported-photo.png
```

Confirm the row has the file ID and Markdown image, `asset-uses` reports both locations, and the exported photo's SHA-256 matches the original. Transfer just the verified `.bubabase` to retain embedded media and revision history. To confirm it is editable, repeat the cell recipe using the copy's current revision and read it back from the copy.
