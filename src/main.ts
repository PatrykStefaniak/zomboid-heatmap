import countSavedZombies from "./count-zombies";
import { InteractiveCanvas } from "./InteractiveCanvas";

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

  const canvas = getCanvas()

  const observer = new ResizeObserver(function(mutations) {
    // console.log(mutations[0].contentRect);
    // console.log(canvas?.width);
    // console.log(canvas?.height);
    // canvas.width = mutations[0].contentRect.width;
    // canvas.height = mutations[0].contentRect.height;
  });
  
  observer.observe(document.querySelector(".canvas-container"));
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
