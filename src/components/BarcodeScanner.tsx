"use client";

import { useEffect, useRef, useState } from "react";
import { normalizeBarcode } from "@/lib/barcode";

const FORMATS = ["ean_13", "ean_8", "upc_a", "upc_e"];

type Detector = {
  detect: (source: HTMLVideoElement) => Promise<{ rawValue?: string }[]>;
};

export function BarcodeScanner({
  open,
  onClose,
  onDetected,
}: {
  open: boolean;
  onClose: () => void;
  onDetected: (code: string) => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const onDetectedRef = useRef(onDetected);
  const [error, setError] = useState("");
  const [manual, setManual] = useState("");
  const seen = useRef("");

  useEffect(() => {
    onDetectedRef.current = onDetected;
  }, [onDetected]);

  useEffect(() => {
    if (!open) return;
    const video = videoRef.current;
    let stream: MediaStream | null = null;
    let frame = 0;
    let stopped = false;
    let zxingStop: { stop: () => void } | null = null;

    async function start() {
      if (!video) return;
      if (!navigator.mediaDevices?.getUserMedia) {
        setError("This browser cannot open the camera. Type the barcode instead.");
        return;
      }
      if (!window.isSecureContext) {
        setError("The scanner needs a secure page (HTTPS). Type the barcode instead.");
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: { ideal: "environment" } },
        });
      } catch (caught) {
        const name = caught instanceof DOMException ? caught.name : "";
        if (name === "NotAllowedError" || name === "SecurityError") {
          setError("Camera access was blocked. Allow the camera for this site, or type the barcode.");
        } else if (name === "NotFoundError" || name === "OverconstrainedError") {
          setError("No camera was found on this device. Type the barcode instead.");
        } else {
          setError("The camera did not start. Type the barcode instead.");
        }
        return;
      }
      video.srcObject = stream;
      await video.play();
      const Native = (globalThis as { BarcodeDetector?: new (options?: { formats?: string[] }) => Detector }).BarcodeDetector;
      if (Native) {
        const detector = new Native({ formats: FORMATS });
        const tick = async () => {
          if (stopped) return;
          try {
            const codes = await detector.detect(video);
            const value = codes[0]?.rawValue;
            if (value && value !== seen.current) {
              seen.current = value;
              onDetectedRef.current(value);
              return;
            }
          } catch {
            // A single frame can fail while the camera is still starting.
          }
          frame = window.requestAnimationFrame(() => void tick());
        };
        frame = window.requestAnimationFrame(() => void tick());
        return;
      }
      try {
      const { BrowserMultiFormatReader, BarcodeFormat } = await import("@zxing/browser");
      const { DecodeHintType } = await import("@zxing/library");
      const hints = new Map();
      hints.set(DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.UPC_A, BarcodeFormat.UPC_E]);
        const reader = new BrowserMultiFormatReader(hints);
        zxingStop = await reader.decodeFromVideoElement(video, (result) => {
          const value = result?.getText();
          if (!value || value === seen.current) return;
          seen.current = value;
          onDetectedRef.current(value);
        });
      } catch {
        setError("This browser could not read barcodes from the camera. Type the barcode instead.");
      }
    }

    void start();
    return () => {
      stopped = true;
      if (frame) window.cancelAnimationFrame(frame);
      zxingStop?.stop();
      stream?.getTracks().forEach((track) => track.stop());
      if (video) video.srcObject = null;
    };
  }, [open]);

  function submitManual() {
    if (!normalizeBarcode(manual)) {
      setError("Enter a 6, 7, 8, 12, or 13 digit barcode.");
      return;
    }
    onDetectedRef.current(manual);
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-40 flex items-end bg-ink/40" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="barcode-title"
        className="max-h-[90vh] w-full overflow-auto border-t-2 border-ink bg-paper p-4"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3">
          <h2 id="barcode-title" className="font-display text-2xl font-bold">
            Scan barcode
          </h2>
          <button type="button" onClick={onClose} className="border-2 border-ink bg-lime px-3 py-2 text-sm font-semibold">
            Close
          </button>
        </div>
        <p className="mt-2 text-sm text-muted">Point the camera at the barcode. EAN and UPC codes work.</p>
        <video ref={videoRef} className="mt-3 aspect-[4/3] w-full border-2 border-ink bg-ink object-cover" autoPlay muted playsInline />
        {error ? <p className="mt-3 text-sm text-coral">{error}</p> : <p className="mt-3 text-sm">Looking for a barcode…</p>}
        <div className="mt-4 flex gap-2">
          <label className="sr-only" htmlFor="manual-barcode">
            Barcode
          </label>
          <input
            id="manual-barcode"
            inputMode="numeric"
            value={manual}
            onChange={(event) => setManual(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                submitManual();
              }
            }}
            placeholder="Type the barcode"
            className="min-w-0 flex-1 border-2 border-ink bg-card px-3 py-3"
          />
          <button type="button" onClick={submitManual} className="border-2 border-ink bg-lime px-3 py-3 text-sm font-semibold">
            Look up
          </button>
        </div>
      </div>
    </div>
  );
}
