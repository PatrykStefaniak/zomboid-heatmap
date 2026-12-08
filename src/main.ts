import countSavedZombies from "./count-zombies";
import { InteractiveCanvas } from "./InteractiveCanvas";

const MAP_ASPECT_RATIO_TO_ONE = 1.0238;
let interactiveCanvas: InteractiveCanvas | null = null;

function startInteractiveCanvas() {
  const canvas = getCanvas();
  const ctx = canvas?.getContext("2d");

  if (!canvas || !ctx) {
    return;
  }

  interactiveCanvas = new InteractiveCanvas(canvas, ctx);
}

function initListeners() {
  document
    .querySelector(".generate-heatmap-button")
    ?.addEventListener("click", async () => {
      const folder =
        document.querySelector<HTMLInputElement>(".zpop-input")?.files;

      if (!folder) {
        return;
      }

      interactiveCanvas?.setHeatmapData(await countSavedZombies(folder));
    });

  const canvas = getCanvas();

  if (!canvas) {
    return;
  }

  const updateCanvasDimentions = () => {
    canvas.height = window.innerHeight - 150;
    canvas.width = canvas.height * MAP_ASPECT_RATIO_TO_ONE;
  }

  window.addEventListener("resize", updateCanvasDimentions);

  updateCanvasDimentions();
}

function getCanvas() {
  return document.querySelector("canvas");
}

document.addEventListener("readystatechange", () => {
  if (document.readyState !== "complete") {
    return;
  }

  startInteractiveCanvas();
  initListeners();
});
