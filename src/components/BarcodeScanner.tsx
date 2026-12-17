"use client";

import { Camera, CameraOff, ScanBarcode } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { validateBarcode } from "@/utils/barcode";

type ScannerStatus = "idle" | "starting" | "scanning" | "denied" | "unavailable";

const FORMATS = ["ean_13", "ean_8", "upc_a", "upc_e"];

interface NativeDetector {
  detect(source: CanvasImageSource): Promise<{ rawValue: string }[]>;
}
type NativeDetectorCtor = {
  new (opts: { formats: string[] }): NativeDetector;
  getSupportedFormats?: () => Promise<string[]>;
};

function cameraErrorStatus(err: unknown): ScannerStatus {
  const name = err instanceof DOMException || err instanceof Error ? err.name : "";
  if (name === "NotAllowedError" || name === "SecurityError") return "denied";
  return "unavailable";
}

/**
 * Camera barcode scanner. Uses the browser's BarcodeDetector when it supports
 * retail barcodes (Chrome on Android), otherwise ZXing (loaded on demand).
 * Only reads that pass GTIN check-digit validation are reported.
 */
export function BarcodeScanner({ onDetected }: { onDetected: (code: string) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const stopRef = useRef<(() => void) | null>(null);
  const [status, setStatus] = useState<ScannerStatus>("idle");

  const stop = useCallback(() => {
    stopRef.current?.();
    stopRef.current = null;
  }, []);

  useEffect(() => stop, [stop]);

  const report = useCallback(
    (raw: string) => {
      const check = validateBarcode(raw);
      if (!check.valid) return false;
      stop();
      setStatus("idle");
      navigator.vibrate?.(60);
      onDetected(check.code);
      return true;
    },
    [onDetected, stop],
  );

  async function startNative(Detector: NativeDetectorCtor, video: HTMLVideoElement) {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: "environment" } },
      audio: false,
    });
    video.srcObject = stream;
    await video.play();
    const detector = new Detector({ formats: FORMATS });
    let running = true;
    let timer: ReturnType<typeof setTimeout>;
    const tick = async () => {
      if (!running) return;
      try {
        if (video.readyState >= 2) {
          const codes = await detector.detect(video);
          for (const c of codes) if (report(c.rawValue)) return;
        }
      } catch {
        // a frame failed to decode; keep going
      }
      timer = setTimeout(tick, 200);
    };
    stopRef.current = () => {
      running = false;
      clearTimeout(timer);
      stream.getTracks().forEach((t) => t.stop());
      video.srcObject = null;
    };
    void tick();
  }

  async function startZxing(video: HTMLVideoElement) {
    const [{ BrowserMultiFormatReader }, { BarcodeFormat, DecodeHintType }] = await Promise.all([
      import("@zxing/browser"),
      import("@zxing/library"),
    ]);
    const hints = new Map();
    hints.set(DecodeHintType.POSSIBLE_FORMATS, [
      BarcodeFormat.EAN_13,
      BarcodeFormat.EAN_8,
      BarcodeFormat.UPC_A,
      BarcodeFormat.UPC_E,
    ]);
    const reader = new BrowserMultiFormatReader(hints);
    const controls = await reader.decodeFromConstraints(
      { video: { facingMode: { ideal: "environment" } }, audio: false },
      video,
      (result) => {
        if (result) report(result.getText());
      },
    );
    stopRef.current = () => controls.stop();
  }

  async function start() {
    const video = videoRef.current;
    if (!video) return;
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      setStatus("unavailable");
      return;
    }
    setStatus("starting");
    try {
      const Detector = (window as unknown as { BarcodeDetector?: NativeDetectorCtor }).BarcodeDetector;
      const supported = Detector?.getSupportedFormats ? await Detector.getSupportedFormats() : [];
      if (Detector && supported.includes("ean_13")) await startNative(Detector, video);
      else await startZxing(video);
      setStatus("scanning");
    } catch (err) {
      stop();
      setStatus(cameraErrorStatus(err));
    }
  }

  function cancel() {
    stop();
    setStatus("idle");
  }

  const live = status === "scanning" || status === "starting";

  return (
    <div className="overflow-hidden rounded-[28px] bg-ink text-white">
      <div className="relative aspect-[4/3] w-full sm:aspect-video">
        <video
          ref={videoRef}
          className={cn("absolute inset-0 size-full object-cover", !live && "invisible")}
          muted
          playsInline
          aria-label="Camera preview"
        />
        {/* viewfinder, only while the camera is live */}
        <div className={cn("pointer-events-none absolute inset-0 place-items-center", live ? "grid" : "hidden")}>
          <div className="relative h-[42%] w-[72%]">
            {(["left-0 top-0 border-l-4 border-t-4 rounded-tl-2xl", "right-0 top-0 border-r-4 border-t-4 rounded-tr-2xl", "left-0 bottom-0 border-l-4 border-b-4 rounded-bl-2xl", "right-0 bottom-0 border-r-4 border-b-4 rounded-br-2xl"] as const).map(
              (c) => (
                <span key={c} className={cn("absolute size-8 border-[#8fe0ad]", c)} />
              ),
            )}
            {status === "scanning" && (
              <span className="absolute inset-x-3 top-1/2 h-0.5 animate-pulse rounded-full bg-[#8fe0ad] shadow-[0_0_12px_#8fe0ad]" />
            )}
          </div>
        </div>
        {!live && (
          <div className="absolute inset-0 grid place-content-center gap-3 px-6 text-center">
            {status === "denied" ? (
              <>
                <CameraOff className="mx-auto size-9 text-white/80" aria-hidden />
                <p className="font-heading text-lg font-semibold">Camera access is blocked</p>
                <p className="max-w-xs text-sm text-white/75">
                  Allow camera access for this site in your browser settings, or enter the barcode below.
                </p>
              </>
            ) : status === "unavailable" ? (
              <>
                <CameraOff className="mx-auto size-9 text-white/80" aria-hidden />
                <p className="font-heading text-lg font-semibold">No camera available</p>
                <p className="max-w-xs text-sm text-white/75">
                  This device or browser can&apos;t open a camera here. Enter the barcode below instead.
                </p>
              </>
            ) : (
              <>
                <ScanBarcode className="mx-auto size-10 text-[#8fe0ad]" aria-hidden />
                <p className="font-heading text-lg font-semibold">Point your camera at a barcode</p>
                <p className="text-sm text-white/75">Hold it steady inside the frame.</p>
              </>
            )}
          </div>
        )}
      </div>
      <div className="flex items-center justify-between gap-3 p-4">
        <p className="text-sm text-white/75" role="status" aria-live="polite">
          {status === "starting" ? "Opening camera…" : status === "scanning" ? "Looking for a barcode…" : "Camera is off"}
        </p>
        {live ? (
          <Button variant="secondary" onClick={cancel}>
            Stop
          </Button>
        ) : (
          <Button onClick={start} className="bg-[#8fe0ad] text-ink hover:bg-[#8fe0ad]/85">
            <Camera aria-hidden />
            {status === "idle" ? "Scan barcode" : "Try camera again"}
          </Button>
        )}
      </div>
    </div>
  );
}
