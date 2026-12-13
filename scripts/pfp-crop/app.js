// Local crop picker: drag to pan, zoom to tighten the square, save to bake it.
const stage = document.getElementById("stage");
const photo = document.getElementById("photo");
const zoomInput = document.getElementById("zoom");
const sizeLabel = document.getElementById("sizeLabel");
const zoomLabel = document.getElementById("zoomLabel");
const resetButton = document.getElementById("reset");
const saveButton = document.getElementById("save");
const status = document.getElementById("status");

const MAX_ZOOM = 2;

let image = { width: 0, height: 0 };
let crop = { left: 0, top: 0, size: 0 };
let maxSide = 0;
let drag = null;
let ready = false;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const minSize = () => Math.ceil(maxSide / MAX_ZOOM);

function render() {
    if (!ready) return;

    const scale = stage.clientWidth / crop.size;
    photo.style.width = `${image.width * scale}px`;
    photo.style.height = `${image.height * scale}px`;
    photo.style.transform = `translate3d(${-crop.left * scale}px, ${
        -crop.top * scale
    }px, 0)`;

    const zoom = maxSide / crop.size;
    zoomInput.value = String(Math.round(zoom * 100));
    sizeLabel.textContent = `${crop.size} × ${crop.size} px`;
    zoomLabel.textContent = `${zoom.toFixed(2)}×`;
}

function setCrop(next) {
    const size = clamp(Math.round(next.size), minSize(), maxSide);
    crop = {
        size,
        left: clamp(Math.round(next.left), 0, image.width - size),
        top: clamp(Math.round(next.top), 0, image.height - size),
    };
    render();
}

function setZoom(zoom) {
    const next = clamp(zoom, 1, MAX_ZOOM);
    const size = Math.round(maxSide / next);
    const centerX = crop.left + crop.size / 2;
    const centerY = crop.top + crop.size / 2;

    setCrop({
        size,
        left: centerX - size / 2,
        top: centerY - size / 2,
    });
}

function normalize(next) {
    const size = clamp(
        Math.round(Number(next.size) || maxSide),
        minSize(),
        maxSide
    );
    return {
        size,
        left: clamp(Math.round(Number(next.left) || 0), 0, image.width - size),
        top: clamp(Math.round(Number(next.top) || 0), 0, image.height - size),
    };
}

async function init() {
    try {
        const response = await fetch("/state");
        if (!response.ok) throw new Error("Could not load the crop state.");

        const data = await response.json();
        image = data.image;
        maxSide = Math.min(image.width, image.height);
        crop = normalize(data.crop);

        photo.addEventListener(
            "load",
            () => {
                ready = true;
                render();
            },
            { once: true }
        );
        photo.src = "/image";
    } catch (error) {
        status.textContent = error.message;
    }
}

stage.addEventListener("pointerdown", (event) => {
    if (!ready) return;
    event.preventDefault();
    stage.setPointerCapture(event.pointerId);
    drag = {
        x: event.clientX,
        y: event.clientY,
        left: crop.left,
        top: crop.top,
    };
    stage.classList.add("Dragging");
});

stage.addEventListener("pointermove", (event) => {
    if (!drag) return;

    const scale = stage.clientWidth / crop.size;
    setCrop({
        size: crop.size,
        left: drag.left - (event.clientX - drag.x) / scale,
        top: drag.top - (event.clientY - drag.y) / scale,
    });
});

function endDrag() {
    drag = null;
    stage.classList.remove("Dragging");
}

stage.addEventListener("pointerup", endDrag);
stage.addEventListener("pointercancel", endDrag);
stage.addEventListener("lostpointercapture", endDrag);

stage.addEventListener(
    "wheel",
    (event) => {
        if (!ready) return;
        event.preventDefault();
        const zoom = maxSide / crop.size;
        setZoom(zoom * Math.exp(-event.deltaY * 0.0015));
    },
    { passive: false }
);

zoomInput.addEventListener("input", () => {
    setZoom(Number(zoomInput.value) / 100);
});

window.addEventListener("keydown", (event) => {
    if (!ready || event.target === zoomInput) return;

    const step = event.shiftKey ? 10 : 1;
    const moves = {
        ArrowLeft: [-step, 0],
        ArrowRight: [step, 0],
        ArrowUp: [0, -step],
        ArrowDown: [0, step],
    };
    const move = moves[event.key];
    if (!move) return;

    event.preventDefault();
    setCrop({
        size: crop.size,
        left: crop.left + move[0],
        top: crop.top + move[1],
    });
});

resetButton.addEventListener("click", () => {
    if (!ready) return;
    const size = maxSide;
    setCrop({
        size,
        left: (image.width - size) / 2,
        top: (image.height - size) / 2,
    });
});

saveButton.addEventListener("click", async () => {
    if (!ready) return;

    saveButton.disabled = true;
    status.textContent = "Saving…";

    try {
        const response = await fetch("/save", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(crop),
        });
        const result = await response.json();

        if (!response.ok) throw new Error(result.error || "Save failed.");
        status.textContent = `Saved ${result.size} × ${result.size} to ${result.output}.`;
    } catch (error) {
        status.textContent = error.message;
    } finally {
        saveButton.disabled = false;
    }
});

window.addEventListener("resize", render);

init();
