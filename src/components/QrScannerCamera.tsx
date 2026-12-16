"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";
import { Camera, CameraOff } from "lucide-react";

export function QrScannerCamera({
  onScanSuccess,
  onClose,
}: {
  onScanSuccess: (decodedText: string) => void;
  onClose?: () => void;
}) {
  const rawId = useId();
  const regionId = `qr-reader-${rawId.replace(/[^a-zA-Z0-9]/g, "")}`;
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const onScanRef = useRef(onScanSuccess);
  onScanRef.current = onScanSuccess;

  const [cameraError, setCameraError] = useState<string | null>(null);
  const [starting, setStarting] = useState(true);

  useEffect(() => {
    let mounted = true;
    const html5Qr = new Html5Qrcode(regionId);
    scannerRef.current = html5Qr;

    html5Qr
      .start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        (decodedText) => {
          onScanRef.current(decodedText);
        },
        () => {}
      )
      .then(() => {
        if (mounted) setStarting(false);
      })
      .catch(() => {
        if (mounted) {
          setStarting(false);
          setCameraError(
            "Camera unavailable or permission denied. Use manual QR/phone entry or quick simulation below."
          );
        }
      });

    return () => {
      mounted = false;
      if (scannerRef.current?.isScanning) {
        scannerRef.current
          .stop()
          .then(() => scannerRef.current?.clear())
          .catch(() => {});
      }
    };
  }, [regionId]);

  return (
    <div className="gp-surface rounded-2xl p-4">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-bold">
          <Camera className="h-4 w-4 text-[var(--accent-lime)]" />
          <span>Live Camera QR Scanner</span>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="gp-btn-ghost px-3 py-1 text-xs"
          >
            Close
          </button>
        )}
      </div>

      {starting && !cameraError && (
        <p className="mb-2 text-xs text-[var(--text-muted)]">
          Initializing camera viewfinder...
        </p>
      )}

      {cameraError ? (
        <div className="flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2.5 text-xs text-amber-300">
          <CameraOff className="h-4 w-4 shrink-0" />
          <span>{cameraError}</span>
        </div>
      ) : (
        <div
          id={regionId}
          className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-black"
        />
      )}
    </div>
  );
}
