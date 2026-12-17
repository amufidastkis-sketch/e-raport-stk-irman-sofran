import { useEffect, useRef, useState } from "react";
import cropSignature from "../utils/cropSignature";

export default function SignaturePad({ value, onChange, label }) {
  const canvasRef = useRef(null);
  const drawingRef = useRef(false);
  const lastPointRef = useRef(null);
  const fileInputRef = useRef(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [uploadError, setUploadError] = useState("");

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const context = canvas.getContext("2d");
    context.clearRect(0, 0, canvas.width, canvas.height);
    if (!value) {
      setIsProcessing(false);
      return;
    }

    let isCurrent = true;
    const drawValue = (source) => {
      const image = new Image();
      image.onload = () => {
        if (!isCurrent) return;
        const scale = Math.min(canvas.width / image.width, canvas.height / image.height);
        const width = image.width * scale;
        const height = image.height * scale;
        context.drawImage(image, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height);
      };
      image.onerror = () => {
        if (!isCurrent) return;
        console.error(`Gagal menampilkan tanda tangan ${label}.`);
        setUploadError(`Tanda tangan ${label} tidak dapat ditampilkan.`);
      };
      image.src = source;
    };

    setIsProcessing(true);
    setUploadError("");
    const normalizeValue = async () => {
      try {
        const croppedValue = await cropSignature(value);
        if (!isCurrent) return;
        if (croppedValue !== value) onChange(croppedValue);
        drawValue(croppedValue);
      } catch (error) {
        if (!isCurrent) return;
        console.error(`Gagal memproses tanda tangan ${label}:`, error);
        setUploadError(error.message || `Tanda tangan ${label} gagal diproses.`);
        drawValue(value);
      } finally {
        if (isCurrent) setIsProcessing(false);
      }
    };
    normalizeValue();

    return () => {
      isCurrent = false;
    };
  }, [value, label]);

  const getPoint = (event) => {
    const canvas = canvasRef.current;
    const bounds = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - bounds.left) / bounds.width) * canvas.width,
      y: ((event.clientY - bounds.top) / bounds.height) * canvas.height,
    };
  };

  const startDrawing = (event) => {
    if (isProcessing) return;
    const canvas = canvasRef.current;
    const context = canvas.getContext("2d");
    drawingRef.current = true;
    lastPointRef.current = getPoint(event);
    canvas.setPointerCapture(event.pointerId);
    context.lineWidth = 3;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.strokeStyle = "#172554";
  };

  const draw = (event) => {
    if (!drawingRef.current) return;
    const context = canvasRef.current.getContext("2d");
    const point = getPoint(event);
    context.beginPath();
    context.moveTo(lastPointRef.current.x, lastPointRef.current.y);
    context.lineTo(point.x, point.y);
    context.stroke();
    lastPointRef.current = point;
  };

  const finishDrawing = async () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    lastPointRef.current = null;
    setIsProcessing(true);
    setUploadError("");
    try {
      onChange(await cropSignature(canvasRef.current.toDataURL("image/png")));
    } catch (error) {
      console.error(`Gagal memproses tanda tangan ${label}:`, error);
      setUploadError(error.message || `Tanda tangan ${label} gagal diproses.`);
    } finally {
      setIsProcessing(false);
    }
  };

  const uploadSignature = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!["image/png", "image/jpeg"].includes(file.type)) {
      setUploadError(`Format tanda tangan ${label} tidak didukung. Pilih file PNG atau JPG.`);
      return;
    }

    setIsProcessing(true);
    setUploadError("");
    try {
      onChange(await cropSignature(file));
    } catch (error) {
      console.error(`Gagal memproses tanda tangan ${label}:`, error);
      setUploadError(error.message || `Tanda tangan ${label} gagal diproses. Silakan coba file lain.`);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 space-y-2">
      <div className="font-semibold text-slate-700">TTD Digital — {label}</div>
      <canvas
        ref={canvasRef}
        width={640}
        height={150}
        aria-label={`Area tanda tangan ${label}`}
        className="signature-canvas block w-full h-24 rounded border border-dashed border-slate-300 bg-white"
        onPointerDown={startDrawing}
        onPointerMove={draw}
        onPointerUp={finishDrawing}
        onPointerCancel={finishDrawing}
      />
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={isProcessing}
          className="rounded-md bg-white border border-slate-300 px-2.5 py-1 text-[11px] font-semibold hover:bg-slate-100 disabled:cursor-wait disabled:opacity-60"
        >
          {isProcessing ? "Memproses tanda tangan..." : "Unggah PNG/JPG"}
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg"
          onChange={uploadSignature}
          className="hidden"
        />
        {uploadError && (
          <p role="alert" className="basis-full text-[11px] text-rose-700">
            {uploadError}
          </p>
        )}
        <button
          type="button"
          onClick={() => {
            setUploadError("");
            onChange("");
          }}
          disabled={!value || isProcessing}
          className="rounded-md bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
        >
          Hapus TTD
        </button>
        <span className="self-center text-[10px] text-slate-500">Gambar langsung dengan mouse atau layar sentuh.</span>
      </div>
    </div>
  );
}
