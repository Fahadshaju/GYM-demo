export function getStudioWallQrPayload(gymId: string): string {
  return `GYMPULSE_WALL_QR:${gymId}`;
}

export function isValidStudioWallQr(code: string, gymId: string): boolean {
  const normalized = code.trim();
  return (
    normalized === getStudioWallQrPayload(gymId) ||
    normalized === "GYMPULSE_WALL_QR"
  );
}

export function playGateChime(kind: "success" | "warning" | "error") {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const playTone = (
      freq: number,
      start: number,
      duration: number,
      type: OscillatorType = "sine"
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.14, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + duration);
    };

    if (kind === "success") {
      playTone(660, now, 0.14);
      playTone(880, now + 0.12, 0.2);
    } else if (kind === "warning") {
      playTone(523.25, now, 0.14);
      playTone(587.33, now + 0.14, 0.18);
    } else {
      playTone(260, now, 0.18, "triangle");
      playTone(196, now + 0.16, 0.24, "triangle");
    }

    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 800);
  } catch {
    // Ignore audio context blocks
  }
}
