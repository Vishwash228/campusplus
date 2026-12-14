"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import jsQR from "jsqr";
import { Camera, CameraOff, ImageUp, Loader2 } from "lucide-react";
import { extractRoomCodeFromText } from "@/lib/utils";

export function QrScanner({
  onDetected,
}: {
  onDetected: (code: string) => void;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const detectedRef = useRef(false);

  const [status, setStatus] = useState<"idle" | "starting" | "scanning" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  }, []);

  const startCamera = useCallback(async () => {
    setErrorMsg(null);
    detectedRef.current = false;

    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setStatus("error");
      setErrorMsg(
        "Camera access is not available in this browser. Upload a QR screenshot or enter the 6-digit code instead."
      );
      return;
    }

    setStatus("starting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false,
      });
      streamRef.current = stream;
      const video = videoRef.current;
      if (!video) {
        stopCamera();
        return;
      }
      video.srcObject = stream;
      await video.play();
      setStatus("scanning");

      const scanFrame = () => {
        if (detectedRef.current || !videoRef.current || !canvasRef.current) return;
        const v = videoRef.current;
        const c = canvasRef.current;
        if (v.readyState === v.HAVE_ENOUGH_DATA && v.videoWidth > 0) {
          const ctx = c.getContext("2d", { willReadFrequently: true });
          if (ctx) {
            c.width = v.videoWidth;
            c.height = v.videoHeight;
            ctx.drawImage(v, 0, 0, c.width, c.height);
            const img = ctx.getImageData(0, 0, c.width, c.height);
            const result = jsQR(img.data, img.width, img.height, {
              inversionAttempts: "dontInvert",
            });
            if (result?.data) {
              const code = extractRoomCodeFromText(result.data);
              if (code) {
                detectedRef.current = true;
                stopCamera();
                onDetected(code);
                return;
              }
            }
          }
        }
        rafRef.current = requestAnimationFrame(scanFrame);
      };
      rafRef.current = requestAnimationFrame(scanFrame);
    } catch {
      stopCamera();
      setStatus("error");
      setErrorMsg(
        "Camera permission was denied or no camera was found. You can upload a QR image below or type the 6-digit code."
      );
    }
  }, [onDetected, stopCamera]);

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  const handleFileUpload = (file: File | undefined) => {
    if (!file) return;
    setErrorMsg(null);
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const result = jsQR(imageData.data, imageData.width, imageData.height);
        if (result?.data) {
          const code = extractRoomCodeFromText(result.data);
          if (code) {
            stopCamera();
            onDetected(code);
            return;
          }
        }
        setErrorMsg("No valid CampusPulse QR code found in that image.");
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-4">
      <div className="relative flex aspect-square max-h-72 w-full items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-slate-950">
        <video
          ref={videoRef}
          playsInline
          muted
          className={status === "scanning" ? "h-full w-full object-cover" : "hidden"}
        />
        <canvas ref={canvasRef} className="hidden" />

        {status === "scanning" && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="h-44 w-44 rounded-2xl border-2 border-white/90 shadow-[0_0_0_9999px_rgba(15,23,42,0.42)]" />
            <span className="absolute bottom-3 rounded-full bg-slate-900/80 px-3 py-1 text-xs font-medium text-white backdrop-blur-sm">
              Point camera at the room QR code
            </span>
          </div>
        )}

        {status === "starting" && (
          <div className="flex flex-col items-center gap-2 text-slate-200">
            <Loader2 className="h-7 w-7 animate-spin text-indigo-400" />
            <span className="text-sm font-medium">Starting camera…</span>
          </div>
        )}

        {(status === "idle" || status === "error") && (
          <div className="flex flex-col items-center gap-3 px-6 text-center text-slate-200">
            {status === "error" ? (
              <CameraOff className="h-9 w-9 text-rose-400" />
            ) : (
              <Camera className="h-9 w-9 text-indigo-400" />
            )}
            <p className="text-sm text-slate-300">
              {status === "error"
                ? "Camera unavailable right now."
                : "Scan the QR code projected on the host’s screen."}
            </p>
            <button
              type="button"
              onClick={startCamera}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500"
            >
              <Camera className="h-4 w-4" />
              {status === "error" ? "Try Camera Again" : "Enable Camera"}
            </button>
          </div>
        )}
      </div>

      {errorMsg && (
        <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
          {errorMsg}
        </p>
      )}

      <div className="flex items-center justify-between gap-3">
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50">
          <ImageUp className="h-4 w-4 text-indigo-600" />
          Upload QR image
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => handleFileUpload(e.target.files?.[0])}
          />
        </label>
        {status === "scanning" && (
          <button
            type="button"
            onClick={() => {
              stopCamera();
              setStatus("idle");
            }}
            className="text-xs font-semibold text-slate-500 hover:text-slate-800"
          >
            Stop camera
          </button>
        )}
      </div>
    </div>
  );
}
