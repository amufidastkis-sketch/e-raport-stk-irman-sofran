const DEFAULT_PADDING = 8;
const ALPHA_THRESHOLD = 8;

function readSourceAsDataUrl(source) {
  if (typeof source === "string") return Promise.resolve(source);

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("File tanda tangan gagal dibaca."));
    reader.readAsDataURL(source);
  });
}

function loadImage(source) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Gambar tanda tangan tidak dapat diproses."));
    image.src = source;
  });
}

export default async function cropSignature(input, padding = DEFAULT_PADDING) {
  const source = await readSourceAsDataUrl(input);
  if (!source) throw new Error("Gambar tanda tangan tidak ditemukan.");
  const image = await loadImage(source);
  const canvas = document.createElement("canvas");
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;

  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) {
    throw new Error("Browser tidak mendukung pemrosesan gambar tanda tangan.");
  }

  context.drawImage(image, 0, 0);
  const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
  let left = canvas.width;
  let top = canvas.height;
  let right = -1;
  let bottom = -1;

  for (let y = 0; y < canvas.height; y += 1) {
    for (let x = 0; x < canvas.width; x += 1) {
      if (data[(y * canvas.width + x) * 4 + 3] <= ALPHA_THRESHOLD) continue;
      left = Math.min(left, x);
      top = Math.min(top, y);
      right = Math.max(right, x);
      bottom = Math.max(bottom, y);
    }
  }

  if (right < left || bottom < top) {
    throw new Error("Gambar tidak memiliki goresan tanda tangan yang terlihat.");
  }

  const safePadding = Number.isFinite(padding)
    ? Math.max(0, Math.round(padding))
    : DEFAULT_PADDING;
  const cropLeft = Math.max(0, left - safePadding);
  const cropTop = Math.max(0, top - safePadding);
  const cropRight = Math.min(canvas.width, right + safePadding + 1);
  const cropBottom = Math.min(canvas.height, bottom + safePadding + 1);
  const croppedCanvas = document.createElement("canvas");
  croppedCanvas.width = cropRight - cropLeft;
  croppedCanvas.height = cropBottom - cropTop;

  const croppedContext = croppedCanvas.getContext("2d");
  if (!croppedContext) {
    throw new Error("Browser tidak mendukung pemotongan gambar tanda tangan.");
  }

  croppedContext.drawImage(
    image,
    cropLeft,
    cropTop,
    croppedCanvas.width,
    croppedCanvas.height,
    0,
    0,
    croppedCanvas.width,
    croppedCanvas.height
  );
  return croppedCanvas.toDataURL("image/png");
}
