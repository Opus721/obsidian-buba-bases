import { copyFile, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { builtinModules } from 'node:module';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, transform } from 'esbuild';

import { requireFrozenBubaSource } from './buba-source.mjs';
import { bubaStatusSources, verifyBubaStatusSources } from './buba-status-source.mjs';
import { portableShellSources } from './portable-shell-sources.mjs';
import { portableSettingsSources } from './portable-settings-sources.mjs';
import { portableRowDataSources } from './portable-row-data-hooks.mjs';
import { scopeReleasedStyles } from './scope-released-styles.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const pluginDir = join(root, 'dist/buba-portable-bases');
const mobileDir = join(root, 'dist/mobile/buba-portable-bases');
const cliDir = join(root, 'dist/buba-bases-agent');

const readText = path => readFile(join(root, path), 'utf8');
const [manifest, pkg, versions] = await Promise.all(
  ['manifest.json', 'package.json', 'versions.json'].map(async path => JSON.parse(await readText(path)))
);
if (manifest.version !== pkg.version || versions[manifest.version] !== manifest.minAppVersion) {
  throw new Error('Release version and compatibility metadata must agree.');
}

if (manifest.isDesktopOnly !== true) {
  throw new Error('The Community release manifest must be desktop-only.');
}

const upstream = await requireFrozenBubaSource();
await verifyBubaStatusSources(upstream);

const [license, notices] = await Promise.all([
  readText('LICENSE'),
  readText('THIRD-PARTY-LICENSES.md')
]);
// The Obsidian plugin installer and the standalone CLI ship individual bundles.
const comment = text => '/*!\n' + text.trim().replaceAll('*/', '* /') + '\n*/\n';
const bundleLicense = comment(license + '\n' + notices);

await Promise.all([pluginDir, mobileDir, cliDir].map(dir => mkdir(dir, { recursive: true })));
const [plugin, cli] = await Promise.all([
  build({
    absWorkingDir: root,
    entryPoints: { main: 'src/ui/main.mjs' },
    bundle: true,
    write: false,
    format: 'cjs',
    platform: 'browser',
    target: 'es2020',
    outdir: pluginDir,
    external: ['obsidian', 'electron', 'node:*', '@codemirror/*', '@lezer/*', ...builtinModules],
    plugins: [
      portableShellSources(),
      portableSettingsSources(upstream),
      portableRowDataSources(upstream),
      bubaStatusSources(upstream)
    ],
    footer: { js: 'module.exports=module.exports.default;' }
  }),
  build({
    absWorkingDir: root,
    entryPoints: ['tools/buba-bases.mjs'],
    bundle: true,
    write: false,
    format: 'cjs',
    platform: 'node',
    target: 'node22',
    outfile: join(cliDir, 'buba-bases.cjs')
  })
]);

const main = plugin.outputFiles.find(file => file.path.endsWith('main.js'));
const released = plugin.outputFiles.find(file => file.path.endsWith('main.css'));
if (!main || !released) throw new Error('Buba renderer or stylesheet missing');

const uiDir = join(root, 'src/ui');
const cssFiles = (await readdir(uiDir))
  .filter(name => name.endsWith('-controls.css') || /^released-record.*\.css$/.test(name))
  .sort();
const scoped = await Promise.all(cssFiles.map(async name => {
  const source = await readFile(join(uiDir, name), 'utf8');
  const scope = source.match(/@scope \((\.[a-z-]+)\)\s*\{/);
  if (!scope) return source;

  // Flatten authoring scope to ordinary prefixes for older WKWebView.
  const css = source.replace(/(?<![\w.#-])body(?=[.:\s{)])/g, '&')
    .replace(/^\s*\.buba-portable-view\s*\{/gm, '& {')
    .replaceAll(':scope', '&')
    .replace(scope[0], ':where(' + scope[1] + ') {');
  const result = await transform(css, { loader: 'css', target: 'safari15.6', supported: { nesting: false } });
  return result.code;
}));

const compactedMain = await transform(main.text, {
  loader: 'js',
  target: 'es2020',
  charset: 'utf8',
  minifyWhitespace: true,
  minifySyntax: true,
  minifyIdentifiers: false,
  legalComments: 'inline'
});
const mainJs = bundleLicense + compactedMain.code;
const mainJsBytes = Buffer.byteLength(mainJs, 'utf8');
const maxMainJsBytes = 5_000_000;
if (mainJsBytes > maxMainJsBytes) {
  throw new Error(`Plugin main.js is ${mainJsBytes} bytes and exceeds the ${maxMainJsBytes}-byte Sync Standard budget.`);
}

const styles = comment(license) + scoped.join('\n') + '\n' + scopeReleasedStyles(released.text);
const androidManifest = JSON.stringify({ ...manifest, isDesktopOnly: false }, null, 2) + '\n';

await Promise.all([
  writeFile(join(pluginDir, 'main.js'), mainJs),
  writeFile(join(pluginDir, 'styles.css'), styles),
  copyFile(join(root, 'manifest.json'), join(pluginDir, 'manifest.json')),
  writeFile(join(mobileDir, 'main.js'), mainJs),
  writeFile(join(mobileDir, 'styles.css'), styles),
  writeFile(join(mobileDir, 'manifest.json'), androidManifest),
  writeFile(join(cliDir, 'buba-bases.cjs'), bundleLicense + cli.outputFiles[0].text)
]);

