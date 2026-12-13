# Buba Bases

Create portable databases in Obsidian. A single `.bubabase` file holds your tables, views, records, Markdown, embedded attachments, and saved revision history. Copy the file into another vault with Buba Bases to keep working with the same data and views.

[Quick start](#quick-start) · [Install](#install) · [Android](#android-manual-installation) · [Backup and recovery](#backup-and-recovery) · [CLI](docs/CLI.md) · [Русский](docs/README.ru.md)

![Coastal Field Guide on a Board grouped by status with the Buba theme](docs/media/02-board.png)

The desktop screenshots show the fictional Coastal Field Guide in a manually installed Buba Bases build. The Board uses the optional Buba theme.

## Views and records

- **Table.** Edit records in a grid with typed properties. Sort, group, or filter the table and save the settings with the view.
- **Board.** Group cards by a property such as status and move records between columns.
- **List.** Scan records in a compact layout and group them by a property, such as terrain in the field guide.
- **Record pages.** Open any record to edit its properties and Markdown, add files, or continue a discussion. Attachments added to a record's **Files** property or embedded in its body travel with the database.
- **Block actions.** Use the handle next to a Markdown block to copy, cut, remove, or drag it. Removing an attachment link keeps the file in the database.
- **Templates and CSV.** Use record templates for recurring layouts and defaults. Preview a CSV import before adding rows, or export a view to CSV. Use the `.bubabase` file to keep its attachments, configuration, and history together.

![Coastal Field Guide in Table view in light mode](docs/media/01-table.png)

[Grouped List](docs/media/03-grouped-list.png) · [View filter](docs/media/04-filter.png) · [Record with an embedded image and discussion](docs/media/05-record.png)

## Quick start

1. In Obsidian's file explorer, open the [Coastal Field Guide demo](docs/examples/Coastal%20Field%20Guide.bubabase) after downloading it into your vault. To start with a blank database, choose **Buba Bases → Create portable database** in the command palette.
2. Switch between **Table**, **Board**, and **By terrain** in the demo. The demo contains 15 fictional routes. Open **Juniper Headland** to see the Markdown body, embedded image, and discussion.
3. Try editing a property. To take the database to another vault, copy just the `.bubabase` file there and open it with Buba Bases. On Android, select the file in the system picker and choose how to save your edits.

Some secondary dialogs and error messages currently use Russian.

## Install

Buba Bases requires **Obsidian 1.15.1 or later**. The Buba companion plugin and the Buba theme are optional. [Buba plugin](https://github.com/Opus721/obsidian-buba) · [Buba theme](https://github.com/Opus721/obsidian-buba-theme)

- **Manual desktop installation.** Place `main.js`, `manifest.json`, and `styles.css` from the same build in `.obsidian/plugins/buba-portable-bases/` inside your vault. Restart Obsidian, turn on community plugins if prompted, and enable **Buba Bases** under **Settings → Community plugins**. [Desktop release 1.0.5](https://github.com/Opus721/obsidian-buba-bases/releases/tag/1.0.5)
- **Build from source.** With Node.js 22 or later, run `npm ci` followed by `npm run build` in the repository. The plugin files are in `dist/buba-portable-bases/`.
- **Community directory.** On desktop, open **Settings → Community plugins → Browse** and install Buba Bases. [Buba Bases in the Obsidian Community directory](https://community.obsidian.md/plugins/buba-portable-bases)

Obsidian's core Bases plugin uses `.base` files to configure views of vault notes. Open a `.bubabase` file with Buba Bases.

## Android manual installation

Use the separate Android 1.0.5 package. Extract its `buba-portable-bases` folder into `.obsidian/plugins/` in your Android vault. Restart Obsidian and enable **Buba Bases** under **Settings → Community plugins**. To update it, replace the plugin files with those from the next Android package and reload Obsidian. [Android 1.0.5 ZIP](https://github.com/Opus721/obsidian-buba-bases/releases/download/1.0.5/Buba-Bases-Android-1.0.5.zip)

The two builds share a plugin ID. If you sync vault files, keep each build installed separately on its platform and leave the **Installed community plugin list** and **Active community plugin list** sync settings off. [Obsidian Sync settings](https://obsidian.md/help/sync/settings)

Open the database in Obsidian. Use **Open file for reading** to select the file in the system picker. Choose **Edit original file** where offered, or **Edit in a separate version**. When saving a copy or recovering a database, Obsidian may ask you to select the file again to verify the saved bytes.

These Android screenshots show a manually installed build in Obsidian on an Android 16 emulator, with the optional Buba theme.

[Table on Android](docs/media/android-table.png) · [Board on Android](docs/media/android-board.png) · [Grouped List on Android](docs/media/android-by-terrain.png) · [Record on Android](docs/media/android-record.png)

Verification covers Windows desktop and Obsidian in an Android 16 emulator. Physical iPhone and macOS checks are pending. Media playback depends on the codecs available on the device.

## Attachment previews and editing

Click a supported image or video to preview it in Obsidian. TXT files up to 2 MiB open in a text preview. Supported PDFs up to 64 MiB open page by page using Obsidian's PDF.js. On mobile, use **Save attachment** to manually export files that need an external app.

On desktop, supported files can open in the system's default app. Automatic write-back is limited to PSD, PSB, DOCX, and PPTX. While Buba Bases is running, it appends and verifies a new revision if the database is still current and editable. When the database is locked or has changed, edits stay in the working copy. Larger media and other files opened for viewing use a separate copy, and any edits stay there.

The external app can read the working copy outside the vault. On Windows, Buba Bases leaves it in a folder matching `%LOCALAPPDATA%\Temp\buba-bases-*` after handing the file to the app. Saves made while Obsidian is closed remain in that copy and must be brought back manually.

## Copies, edits, and Sync

Two files at different paths are independent databases, including copies that share a history. Rename or replace them in your file manager as you would other documents.

Before saving to an open file, Buba Bases checks that its revision still matches the one you edited. On Android, the plugin also stops an append if the storage provider reports a changed modification time, even when the file size is unchanged. The check and write are separate operations.

If the file changed, reopen it and look for your rejected input under **Unsaved edits**. The plugin can recover only input it received from the editor. Text still being entered may be missing from the draft. Copy the text while the recovery dialog is open if local draft storage is unavailable. For a rejected attachment import, select the original attachment again.

For **Obsidian Sync**, turn on **Sync all other types** on every device that should receive the database. Sync Standard has a 5 MB maximum per file and Sync Plus has a 200 MB maximum. This limit applies to the entire `.bubabase`, including its attachments and history. A successful save is local. Sync handles delivery and remote version history independently, and simultaneous editing across devices can still result in conflicts. [Sync settings](https://obsidian.md/help/sync/settings) · [Plan limits](https://obsidian.md/help/sync/plans)

## Backup and recovery

- **Make a backup.** With the database active, choose **Create backup**. Open the verified copy to check that its records and attachments are present.
- **Recover an interrupted save.** With the affected file active, choose **Recover to a separate file**. Open the resulting copy and check its latest records and attachments. Recovery copies the most recent verifiable revision it can find and preserves the original.
- **Recover a file replaced by Sync.** Look for the database itself in Obsidian Sync's version history. Review the saved copy before continuing edits. [Obsidian Sync version history](https://obsidian.md/help/sync/version-history)

## File format and privacy

The current `.bubabase` format is v1. It uses an append-only ZIP32 archive, so its size grows as it keeps history. If the plugin reports an unsupported format or required feature, use a compatible build before editing. The archive must be under 4,294,967,295 bytes, with up to 65,534 ZIP directory entries, an 8 MiB directory, and up to 2 MiB per JSON entry. Backups and separate versions need space for another complete file.

The per-attachment limit defaults to 200 MiB. The CLI can set it to 5, 200, or 512 MiB for a specific database. The 512 MiB option is for local use and manual transfer. Attachments over 200 MiB appear as file links. Open the link to save a verified copy. On desktop, enter the absolute path of a new file and select **Save attachment**. On Android, select **Prepare download** and then use **Save attachment** when the file is ready. [Set the attachment limit](docs/CLI.md#attachment-size-limit)

The database stores unencrypted records, embedded files, and revision history. Earlier text and attachments can remain in that history after removal from a record. A recipient of the file can read this data. To carry media to another vault, attach it inside the database. Links to outside resources still need access to their destinations.

Ordinary database use is local and works offline without an account or payment. The plugin reads and writes databases in the active vault and accesses files you select for import or export, including desktop export to a folder outside the vault. Following an external link opens its destination through Obsidian or the browser. Copy and paste actions use the system clipboard. Rejected edits can be stored in Obsidian's local profile, including Android's app-private storage. Desktop writes use local file locks, including a temporary socket under `/tmp` on macOS. The optional CLI works with paths you pass to it.

## Agent skill

Use [buba-bases](skills/buba-bases/SKILL.md) to let an agent inspect a local database, populate typed rows, edit record pages and import embedded files. The skill uses Node.js 22+ and the verified CLI. Obsidian can stay closed.

```sh
skills-manager-cli skills install https://github.com/Opus721/obsidian-buba-bases/tree/main/skills/buba-bases
skills-manager-cli skills deploy buba-bases --agent codex
```

Choose the target agent installed on your machine. In a new session, try “Use buba-bases to list the tables and views in Trail log.bubabase without changing the file.” The [setup instructions](skills/buba-bases/SKILL.md#run) include an offline option.

## License

Buba Bases is made by Opus721 and reuses interface components from Buba. [Opus721](https://github.com/Opus721) · [MIT license](LICENSE) · [Third-party notices](THIRD-PARTY-LICENSES.md)
