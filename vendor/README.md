# Reused Buba Obsidian source

The plugin build combines the portable file implementation in `src/` with a dependency subset of the MIT-licensed Buba Obsidian 1.7.1 renderer. The renderer files come from the public source tag. The original build snapshot was recorded as commit `34ff2046fb9f5aead99b8a97de643680f0b9a65b`. [Buba Obsidian 1.7.1](https://github.com/Opus721/obsidian-buba/tree/1.7.1). The original license accompanies the files under [buba-obsidian/](buba-obsidian/). This source is part of the repository and is resolved alongside dependencies installed by `npm ci`.

The loaders under `tools/` connect the renderer to portable storage, scope styles to the plugin, and apply the selected status changes from Buba Obsidian commit `600e194028e7835dd2c61aa8f1c08a623fc2ced5`. The patch is based on the published 1.7.1 source files. The build verifies the patch and the affected files before applying it.

Buba Bases 1.0.4 uses Buba Obsidian 1.7.5 as the behavior reference for these editor adaptations. The adaptation source is commit `90d5703bcc54f56485a985e0b75e0186093f78d8`. Its `src` tree `f827863d9439f0c2ac876f1b809e5140ffe892eb` is identical to the tree at tag `1.7.5`, which resolves to commit `9feceb4a42f9dc1a93f97d3cb034c7b9d114c9c2`.

The adaptation covers the Markdown block-handle actions, compact links for the record's own attachments, and Select and Multi-select choice reordering in record-page field settings and unfiltered pickers. The attachment handle aligns with the file icon, and the compact row has a transparent background. Compact icons for child pages and nested bases, the child tree, and child-object management belong to the upstream page editor.

Buba Bases 1.0.5 adapts the checkbox group labels and the Status, Select, and Multi-select option and selection fixes from Buba Obsidian 1.7.6. [Source commit `d9c7711a7d06bcc8da6928889d57a3a3fdcd671c`](https://github.com/Opus721/obsidian-buba/commit/d9c7711a7d06bcc8da6928889d57a3a3fdcd671c)

The pre-extracted JavaScript and CSS in `src/model` and `src/ui` are checked in as build inputs. Their headers identify their original sources.

| Inputs | Origin |
| --- | --- |
| `buba-fields.mjs` and `released-records.mjs` | Field codec and record rules extracted from commit `77ef54ea6e71208c0523509fcd59f57fb977bdd0`. |
| `released-record-editor.mjs`, `released-records-editor.css`, `released-markdown-blocks.mjs` | Markdown editor helpers extracted from Buba Obsidian 1.7.1 with portable-record adapters. |
| `released-column-popover.*`, `released-field-controls.mjs`, `field-controls.css`, `released-record-ui.*` | Components extracted from Buba Obsidian 1.7.1 with the status updates and portable storage adapters. |
| Other `released-*` sources | Buba Obsidian 1.7.1 view settings, styles, row commands, and pure value rules. |

`npm run build` compiles these sources and the vendored renderer into separate desktop and Android-manual plugin bundles and a Node.js CLI. Both plugin bundles use the same JavaScript and CSS. The build also places the licenses in the distributed bundles. See [third-party notices](../THIRD-PARTY-LICENSES.md) for the licenses of dependencies.

