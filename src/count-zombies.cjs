// Usage: node count-zombies.cjs [zpop-directory] [report.json]
const fs = require('node:fs');
const path = require('node:path');

const CHUNKS_PER_CELL_SIDE = 32;
const TILES_PER_CHUNK = 8;
const ZOMBIE_RECORD_BYTES = 22;
const NUMBERED_CELL = /^zpop_(-?\d+)_(-?\d+)\.bin$/;

function readCellCounts(filePath) {
  const data = fs.readFileSync(filePath);
  const version = data.readUInt16BE(0);
  if (version !== 7) {
    throw new Error(`Unsupported zpop format ${version} (expected 7)`);
  }

  const outfitCount = data.readUInt16BE(2);
  let offset = 4;
  for (let outfit = 0; outfit < outfitCount; outfit++) {
    offset += 2 + data.readUInt16BE(offset);
  }
  offset += 8; // Cell metadata after the outfit table.

  const counts = [];
  for (let chunk = 0; chunk < CHUNKS_PER_CELL_SIDE ** 2; chunk++) {
    const count = data.readUInt16BE(offset + 2);
    counts.push(count);
    // Two 16-bit header fields, the zombie records, and eight metadata bytes.
    offset += 4 + count * ZOMBIE_RECORD_BYTES + 8;
  }
  if (offset !== data.length) {
    throw new Error('Chunk counts do not match the file length');
  }
  return counts;
}

function countSavedZombies(zpopDirectory) {
  const report = {
    tilesPerChunk: TILES_PER_CHUNK,
    chunksPerCellSide: CHUNKS_PER_CELL_SIDE,
    savedZombieCount: 0,
    coveredCells: [],
    nonEmptyChunkCounts: {},
  };

  for (const entry of fs.readdirSync(zpopDirectory, { withFileTypes: true })
    .sort((a, b) => a.name.localeCompare(b.name))) {
    const match = NUMBERED_CELL.exec(entry.name);
    if (!entry.isFile() || !match) continue;

    const cellX = Number(match[1]);
    const cellY = Number(match[2]);
    let counts;
    try {
      counts = readCellCounts(path.join(zpopDirectory, entry.name));
    } catch (error) {
      throw new Error(`${entry.name}: ${error.message}`);
    }

    report.coveredCells.push([cellX, cellY]);
    for (const [index, count] of counts.entries()) {
      if (count === 0) continue;
      const chunkX = cellX * CHUNKS_PER_CELL_SIDE + index % CHUNKS_PER_CELL_SIDE;
      const chunkY = cellY * CHUNKS_PER_CELL_SIDE + Math.floor(index / CHUNKS_PER_CELL_SIDE);
      report.nonEmptyChunkCounts[`${chunkX},${chunkY}`] = count;
      report.savedZombieCount += count;
    }
  }

  if (report.coveredCells.length === 0) {
    throw new Error(`No numbered zpop cell files in ${zpopDirectory}`);
  }
  return report;
}

try {
  const zpopDirectory = process.argv[2] ?? path.join(__dirname, 'zpop');
  const report = countSavedZombies(zpopDirectory);
  const json = JSON.stringify(report, null, 2) + '\n';
  if (process.argv[3]) {
    fs.writeFileSync(process.argv[3], json, 'utf8');
  } else {
    process.stdout.write(json);
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
