export type BufferedFile = {
  name: string;
  type: string;
  size: number;
  dataView: DataView<ArrayBuffer>;
};

type CoveredCells = [number, number][];

type NonEmptyChunkCounts = { x: number; y: number; count: number }[];

export type HeatmapData = {
  tilesPerChunk: number;
  chunksPerCellSide: number;
  savedZombieCount: number;
  coveredCells: CoveredCells;
  nonEmptyChunkCounts: NonEmptyChunkCounts;
};