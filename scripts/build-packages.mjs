// Zips each accepted task's Harbor package (data/tessera/samples/<task>/) into
// public/packages/<task>.zip, so the task pages can offer it as a download.
// Runs before `next dev` and `next build` (predev / prebuild in package.json).
// Rejected tasks are never packaged by Tessera, so they get no zip.
//
// No dependency: a small ZIP writer on Node's zlib (deflate + crc32). Entries
// carry a fixed timestamp so the same files always give the same zip, and
// shell scripts keep their executable bit.
import { mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { crc32, deflateRawSync } from "node:zlib";

const root = resolve("data/tessera");
const out = resolve("public/packages");
const summary = JSON.parse(readFileSync(join(root, "evidence/runs/batch3/run_summary.json"), "utf8"));

function walk(dir) {
  return readdirSync(dir)
    .sort()
    .flatMap((name) => {
      const path = join(dir, name);
      return statSync(path).isDirectory() ? walk(path) : [path];
    });
}

// 1980-01-01 00:00, the earliest DOS date: fixed so builds are reproducible.
const DOS_TIME = 0;
const DOS_DATE = (0 << 9) | (1 << 5) | 1;

function zip(entries) {
  const local = [];
  const central = [];
  let offset = 0;
  for (const { name, data, executable } of entries) {
    const nameBuf = Buffer.from(name, "utf8");
    const packed = deflateRawSync(data);
    const crc = crc32(data);
    const head = Buffer.alloc(30);
    head.writeUInt32LE(0x04034b50, 0);
    head.writeUInt16LE(20, 4); // version needed
    head.writeUInt16LE(0x0800, 6); // UTF-8 names
    head.writeUInt16LE(8, 8); // deflate
    head.writeUInt16LE(DOS_TIME, 10);
    head.writeUInt16LE(DOS_DATE, 12);
    head.writeUInt32LE(crc, 14);
    head.writeUInt32LE(packed.length, 18);
    head.writeUInt32LE(data.length, 22);
    head.writeUInt16LE(nameBuf.length, 26);
    head.writeUInt16LE(0, 28);
    local.push(head, nameBuf, packed);

    const dir = Buffer.alloc(46);
    dir.writeUInt32LE(0x02014b50, 0);
    dir.writeUInt16LE((3 << 8) | 20, 4); // made by: Unix, so the mode below is read
    dir.writeUInt16LE(20, 6);
    dir.writeUInt16LE(0x0800, 8);
    dir.writeUInt16LE(8, 10);
    dir.writeUInt16LE(DOS_TIME, 12);
    dir.writeUInt16LE(DOS_DATE, 14);
    dir.writeUInt32LE(crc, 16);
    dir.writeUInt32LE(packed.length, 20);
    dir.writeUInt32LE(data.length, 24);
    dir.writeUInt16LE(nameBuf.length, 28);
    dir.writeUInt32LE(((executable ? 0o100755 : 0o100644) << 16) >>> 0, 38);
    dir.writeUInt32LE(offset, 42);
    central.push(dir, nameBuf);
    offset += head.length + nameBuf.length + packed.length;
  }
  const centralBuf = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(centralBuf.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...local, centralBuf, end]);
}

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

for (const task of summary.accepted_tasks) {
  const dir = join(root, "samples", task);
  const entries = walk(dir).map((path) => ({
    name: `${task}/${relative(dir, path).split("\\").join("/")}`,
    data: readFileSync(path),
    executable: path.endsWith(".sh"),
  }));
  writeFileSync(join(out, `${task}.zip`), zip(entries));
  console.log(`public/packages/${task}.zip: ${entries.length} files`);
}
