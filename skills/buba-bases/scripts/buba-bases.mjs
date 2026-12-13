import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { constants } from "node:fs";
import { copyFile, link, mkdir, mkdtemp, open, rm, rmdir, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, isAbsolute, join, parse } from "node:path";

const version = "1.0.4";
const filename = "buba-bases.cjs";
const releaseUrl = `https://github.com/Opus721/obsidian-buba-bases/releases/download/${version}/${filename}`;
const expectedSize = 3_332_250;
const expectedHash = "0a8228a1964f3dcfff2e0e79ffb071eb67500c1730965458751926037cbf4b34";

function verifyCli(bytes, source) {
  if (bytes.length !== expectedSize) {
    throw new Error(`Expected ${expectedSize} bytes for Buba Bases CLI ${version} at ${source}`);
  }
  if (createHash("sha256").update(bytes).digest("hex") !== expectedHash) {
    throw new Error(`SHA-256 mismatch for Buba Bases CLI ${version} at ${source}`);
  }
  return bytes;
}

async function readCli(path) {
  const file = await open(path, "r");
  try {
    if (!(await file.stat()).isFile()) {
      throw new Error(`Expected a regular file at ${path}`);
    }
    const bytes = Buffer.alloc(expectedSize + 1);
    let size = 0;
    while (size < bytes.length) {
      const { bytesRead } = await file.read(bytes, size, bytes.length - size, null);
      if (bytesRead === 0) break;
      size += bytesRead;
    }
    return verifyCli(bytes.subarray(0, size), path);
  } finally {
    await file.close();
  }
}

async function downloadCli() {
  const response = await fetch(releaseUrl, { signal: AbortSignal.timeout(60_000) });
  if (!response.ok || !response.body) {
    await response.body?.cancel();
    throw new Error(`Buba Bases CLI download failed with HTTP ${response.status}`);
  }
  const bytes = Buffer.alloc(expectedSize);
  let size = 0;
  for await (const chunk of response.body) {
    if (size + chunk.length > expectedSize) {
      throw new Error(`Buba Bases CLI download exceeds ${expectedSize} bytes`);
    }
    bytes.set(chunk, size);
    size += chunk.length;
  }
  return verifyCli(bytes.subarray(0, size), releaseUrl);
}

async function publishCli(stagedFile, cachePath) {
  try {
    await link(stagedFile, cachePath);
  } catch (error) {
    if (!["EACCES", "EMLINK", "ENOSYS", "ENOTSUP", "EOPNOTSUPP", "EPERM", "EXDEV"].includes(error.code)) {
      throw error;
    }
    await copyFile(stagedFile, cachePath, constants.COPYFILE_EXCL);
  }
}

async function setup(cachePath, localPath) {
  const localBytes = localPath === undefined ? undefined : await readCli(localPath);
  try {
    await readCli(cachePath);
    return;
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }

  const bytes = localBytes ?? await downloadCli();
  const cacheDir = dirname(cachePath);
  await mkdir(cacheDir, { recursive: true, mode: 0o700 });
  const stagingDir = await mkdtemp(join(cacheDir, ".setup-"));
  const stagedFile = join(stagingDir, filename);
  try {
    await writeFile(stagedFile, bytes, { flag: "wx", mode: 0o600, flush: true });
    // Keep any existing entry even if another setup just finished.
    try {
      await publishCli(stagedFile, cachePath);
    } catch (error) {
      if (error.code !== "EEXIST") throw error;
      await readCli(cachePath);
    }
  } finally {
    await rm(stagedFile, { force: true });
    await rmdir(stagingDir);
  }
}

async function main(args) {
  if (Number(process.versions.node.split(".")[0]) < 22) {
    throw new Error("Buba Bases CLI requires Node.js 22 or later");
  }

  const cachePath = join(homedir(), ".cache", "buba-bases", version, filename);
  if (args[0] === "--setup") {
    if (args.length > 2 || args[1]?.startsWith("--")) {
      throw new Error("Usage: node buba-bases.mjs --setup [path-to-buba-bases.cjs]");
    }
    await setup(cachePath, args[1]);
    console.log(JSON.stringify({ version, path: cachePath }));
    return;
  }

  const override = process.env.BUBA_BASES_CLI;
  if (override !== undefined &&
      (!isAbsolute(override) || (process.platform === "win32" && parse(override).root.length === 1))) {
    throw new Error("BUBA_BASES_CLI must be an absolute path to buba-bases.cjs");
  }
  const cliPath = override ?? cachePath;
  let bytes;
  try {
    bytes = await readCli(cliPath);
  } catch (error) {
    if (error.code !== "ENOENT" || override !== undefined) throw error;
    throw new Error(`Buba Bases CLI is missing at ${cliPath}. Run this wrapper with --setup [path-to-buba-bases.cjs].`);
  }

  // Execute the bytes we verified so replacing the on-disk file cannot change this run.
  const result = spawnSync(process.execPath, ["--input-type=commonjs", "-", ...args], {
    input: bytes,
    stdio: ["pipe", "inherit", "inherit"],
    shell: false,
  });
  if (result.error) throw result.error;
  if (result.signal) process.kill(process.pid, result.signal);
  process.exitCode = result.status ?? 1;
}

try {
  await main(process.argv.slice(2));
} catch (error) {
  console.error(JSON.stringify({ error: error.message }));
  process.exitCode = 1;
}
