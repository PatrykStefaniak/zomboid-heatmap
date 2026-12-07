type BufferedFile = {
    name: string;
    type: string;
    size: number;
    dataView: DataView<ArrayBuffer>;
};

type CoveredCells = [number, number][];

type NonEmptyChunkCounts = Record<`${number},${number}`, number>;

type HeatmapData = {
  tilesPerChunk: number;
  chunksPerCellSide: number;
  savedZombieCount: number;
  coveredCells: CoveredCells;
  nonEmptyChunkCounts: NonEmptyChunkCounts;
}

const CHUNKS_PER_CELL_SIDE = 32;
const TILES_PER_CHUNK = 8;
const ZOMBIE_RECORD_BYTES = 22;
const NUMBERED_CELL = /^zpop_(-?\d+)_(-?\d+)\.bin$/;

function readCellCounts(file: BufferedFile) {
  const data = file.dataView;
  const version = data.getUint16(0);

  if (version !== 7) {
    throw new Error(`Unsupported zpop format ${version} (expected 7)`);
  }

  const outfitCount = data.getUint16(2);
  let offset = 4;
  for (let outfit = 0; outfit < outfitCount; outfit++) {
    offset += 2 + data.getUint16(offset);
  }
  offset += 8; // Cell metadata after the outfit table.

  const counts = [];
  for (let chunk = 0; chunk < CHUNKS_PER_CELL_SIDE ** 2; chunk++) {
    const count = data.getUint16(offset + 2);

    counts.push(count);
    // Two 16-bit header fields, the zombie records, and eight metadata bytes.
    offset += 4 + count * ZOMBIE_RECORD_BYTES + 8;
  }
  if (offset !== data.byteLength) {
    throw new Error('Chunk counts do not match the file length');
  }
  return counts;
}

async function countSavedZombies(zpopFiles: FileList): Promise<HeatmapData> {
  const report: HeatmapData = {
    tilesPerChunk: TILES_PER_CHUNK,
    chunksPerCellSide: CHUNKS_PER_CELL_SIDE,
    savedZombieCount: 0,
    coveredCells: [] as CoveredCells,
    nonEmptyChunkCounts: {} as NonEmptyChunkCounts,
  };

  const sortedFiles = Array.from(zpopFiles).sort((a, b) =>
    a.name.localeCompare(b.name),
  );
  const bufferedFiles: BufferedFile[] = await Promise.all(sortedFiles.map(async (file) => {
    return {
      name: file.name,
      type: file.type,
      size: file.size,
      dataView: new DataView(await file.arrayBuffer()),
    };
  }));

  bufferedFiles.forEach((file) => {
    const match = NUMBERED_CELL.exec(file.name);

    if (file !instanceof File || !match) {
      return;
    }

    const cellX = Number(match[1]);
    const cellY = Number(match[2]);
    let counts;

    try {
      counts = readCellCounts(file);
    } catch (error) {
      throw new Error(`${file.name}: ${error}`);
    }

    report.coveredCells.push([cellX, cellY]);
    for (const [index, count] of counts.entries()) {
      if (count === 0) continue;
      const chunkX = cellX * CHUNKS_PER_CELL_SIDE + index % CHUNKS_PER_CELL_SIDE;
      const chunkY = cellY * CHUNKS_PER_CELL_SIDE + Math.floor(index / CHUNKS_PER_CELL_SIDE);
      report.nonEmptyChunkCounts[`${chunkX},${chunkY}`] = count;
      report.savedZombieCount += count;
    }
  });

  if (report.coveredCells.length === 0) {
    throw new Error(`No numbered zpop cell files found`);
  }

  return report;
}

function fillCanvas(heatmapData: HeatmapData) {
  const canvas = document.querySelector("canvas");

  if (!canvas) {
    return;
  }

  const ctx = canvas.getContext("2d");

  heatmapData.coveredCells.forEach((cell) => {
    ctx?.fillRect(cell[0], cell[1], 1, 1)
  });
}

document
  .querySelector(".generate-heatmap-button")
  ?.addEventListener("click", async () => {
    const folder =
      document.querySelector<HTMLInputElement>(".zpop-input")?.files;

    if (!folder) {
      return;
    }

    fillCanvas(await countSavedZombies(folder));
  });
