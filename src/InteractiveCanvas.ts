import type { HeatmapData } from "./types";

export class InteractiveCanvas {
  private MAX_ZOOM = 1;
  private MIN_ZOOM = 50;

  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;

  private cameraOffset = { x: 0, y: 0 };
  private cameraZoom = 1;
  private isDragging = false;
  private dragStart = { x: 0, y: 0 };
  private heatmapData: HeatmapData | null = null;

  constructor(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D) {
    this.canvas = canvas;
    this.ctx = ctx;

    this.initPannableCanvas();
  }

  setHeatmapData(heatmapData: HeatmapData) {
    this.heatmapData = heatmapData;
  }

  private initPannableCanvas() {
    this.canvas.addEventListener("mousedown", (e) => this.onPointerDown(e));
    document.addEventListener("mouseup", () => this.onPointerUp());
    document.addEventListener("mousemove", (e) => this.onPointerMove(e));
    this.canvas.addEventListener("wheel", (e) => {
      this.onScroll(e);
    });

    const img = new Image();
    img.addEventListener("load", () => {
      this.startAnimation(this.canvas, this.ctx, img);
    });

    img.src = "/knox-county.png";
  }

  private startAnimation(
    canvas: HTMLCanvasElement,
    ctx: CanvasRenderingContext2D,
    img: HTMLImageElement,
  ) {
    const draw = () => {
      ctx.resetTransform();
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Translate to the canvas centre before zooming - so you'll always zoom on what you're looking directly at
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.scale(this.cameraZoom, this.cameraZoom);
      ctx.translate(
        -canvas.width / 2 + this.cameraOffset.x,
        -canvas.height / 2 + this.cameraOffset.y,
      );

      // draw image
      const scale = Math.min(
        canvas.width / img.naturalWidth,
        canvas.height / img.naturalHeight,
      );
      const width = img.naturalWidth * scale;
      const height = img.naturalHeight * scale;
      ctx.drawImage(img, 0, 0, width, height);

      const pixelsPerChunkX = width / 2020;
      const pixelsPerChunkY = height / 1984;

      // draw heatmap
      this.heatmapData?.nonEmptyChunkCounts.forEach((chunk) => {
        const x = (chunk.x - 6) * pixelsPerChunkX;
        const y = (chunk.y - 95) * pixelsPerChunkY;

        ctx.fillStyle = `rgba(255, 0, 0, ${Math.min(1, 0.1 + chunk.count / 20)})`;
        ctx.fillRect(x, y, pixelsPerChunkX, pixelsPerChunkY);
      });

      requestAnimationFrame(draw);
    };

    draw();
  }

  private onPointerDown(e: MouseEvent) {
    const camOffset = this.cameraOffset;
    const camZoom = this.cameraZoom;

    this.isDragging = true;
    this.dragStart.x = e.clientX / camZoom - camOffset.x;
    this.dragStart.y = e.clientY / camZoom - camOffset.y;
  }

  private onPointerUp() {
    this.isDragging = false;
  }

  private onPointerMove(e: MouseEvent) {
    if (!this.isDragging) {
      return;
    }

    const dragStart = this.dragStart;
    const camZoom = this.cameraZoom;

    this.cameraOffset.x = e.clientX / camZoom - dragStart.x;
    this.cameraOffset.y = e.clientY / camZoom - dragStart.y;
  }

  private onScroll(e: WheelEvent) {
    if (this.isDragging) {
      return;
    }

    const zoomAmout = this.cameraZoom / 3;
    const camZoom = this.cameraZoom + (e.deltaY > 0 ? -zoomAmout : zoomAmout);

    if (camZoom > this.MIN_ZOOM) {
      this.cameraZoom = this.MIN_ZOOM;
    } else if (camZoom < this.MAX_ZOOM) {
      this.cameraZoom = this.MAX_ZOOM;
    } else {
      this.cameraZoom = camZoom;
    }

    console.log(this.cameraZoom)
  }
}
