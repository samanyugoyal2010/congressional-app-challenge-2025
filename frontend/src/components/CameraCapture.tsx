"use client";

import clsx from "clsx";
import { Camera, CameraOff, Loader2, Video } from "lucide-react";
import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import { Glass } from "@/components/os/Glass";

interface CameraCaptureProps {
  onCapture: (file: File) => void;
  onCancel: () => void;
  onStreamReady?: (stream: MediaStream | null) => void;
  onCaptureStart?: () => void;
  onCaptureEnd?: () => void;
  variant?: "full" | "chrome";
}

interface CaptureState {
  status: "idle" | "initialising" | "ready" | "error";
  message?: string;
}

export type CameraCaptureHandle = {
  capture: () => Promise<void>;
  isReady: boolean;
};

export const CameraCapture = forwardRef<CameraCaptureHandle, CameraCaptureProps>(function CameraCapture(
  { onCapture, onCancel, onStreamReady, onCaptureStart, onCaptureEnd, variant = "full" }: CameraCaptureProps,
  ref,
) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [captureState, setCaptureState] = useState<CaptureState>({
    status: "initialising",
    message: "Requesting camera access...",
  });
  const [internalCapturePending, setInternalCapturePending] = useState(false);
  const isChrome = variant === "chrome";

  useEffect(() => {
    let isMounted = true;

    async function startStream() {
      try {
        setCaptureState({ status: "initialising", message: "Requesting camera access..." });
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: "user" },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });
        if (!isMounted) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;
        onStreamReady?.(stream);
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
        setCaptureState({ status: "ready" });
      } catch (error) {
        console.error("Unable to access camera", error);
        setCaptureState({
          status: "error",
          message:
            "We couldn't access your camera. Please grant permission or ensure another application isn't using it.",
        });
      }
    }

    startStream();

    return () => {
      isMounted = false;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
      onStreamReady?.(null);
    };
  }, [onStreamReady]);

  useEffect(() => {
    const video = videoRef.current;
    const stream = streamRef.current;
    if (video && stream && video.srcObject !== stream) {
      video.srcObject = stream;
      void video.play();
    }
  }, [captureState.status, isChrome]);

  const handleCapture = useCallback(async () => {
    if (!videoRef.current) return;

    try {
      const video = videoRef.current;
      const canvas = document.createElement("canvas");
      const width = video.videoWidth || 1280;
      const height = video.videoHeight || 720;
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d");
      if (!context) {
        throw new Error("Unable to access drawing context");
      }
      context.drawImage(video, 0, 0, width, height);

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((result) => resolve(result), "image/jpeg", 0.92),
      );

      if (!blob) {
        throw new Error("Unable to process captured frame");
      }

      const capturedFile = new File([blob], `dermasense-capture-${Date.now()}.jpg`, {
        type: "image/jpeg",
        lastModified: Date.now(),
      });

      onCapture(capturedFile);
    } catch (error) {
      console.error("Failed to capture frame", error);
      setCaptureState({
        status: "error",
        message: "Unable to capture image. Please retry or fall back to manual upload.",
      });
      throw error;
    }
  }, [onCapture]);

  const capture = useCallback(async () => {
    onCaptureStart?.();
    try {
      await handleCapture();
    } finally {
      onCaptureEnd?.();
    }
  }, [handleCapture, onCaptureEnd, onCaptureStart]);

  useImperativeHandle(
    ref,
    () => ({
      capture,
      isReady: captureState.status === "ready",
    }),
    [capture, captureState.status],
  );

  const handleCancel = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    onStreamReady?.(null);
    onCancel();
  }, [onCancel, onStreamReady]);

  const isReady = captureState.status === "ready";

  const videoElement = (
    <video
      ref={videoRef}
      className={clsx(
        "object-cover [transform:scaleX(-1)]",
        isChrome ? "h-[360px] w-[640px] max-w-none" : "absolute inset-0 h-full w-full",
      )}
      playsInline
      muted
      autoPlay
    />
  );

  return (
    <Glass material="regular" className={clsx("overflow-hidden rounded-[1.75rem] p-5", !isChrome && "p-6")}>
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-full border border-white/80 bg-white/70 text-ink shadow-sm">
          <Camera className="h-5 w-5" />
        </div>
        <div>
          <p className="text-base font-semibold text-ink">Live dermatoscopic capture</p>
          <p className="text-sm text-ink-muted">
            {isChrome
              ? "The clinical lens shows the live feed. Capture when the lesion is centred."
              : "The mirrored preview helps you centre the lesion before capturing a frame."}
          </p>
        </div>
      </div>

      {isChrome && (
        <div className="relative h-0 overflow-hidden" aria-hidden>
          {videoElement}
        </div>
      )}

      <div className={clsx("space-y-4", isChrome ? "mt-4" : "mt-5")}>
        {!isChrome && (
          <div className="relative min-h-[240px] overflow-hidden rounded-[22px] border border-white/80 bg-stone-100/80">
            {isReady && (
              <div className="absolute left-4 top-4 z-10 inline-flex items-center gap-1 rounded-full border border-teal/20 bg-teal/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-teal-deep">
                <Video className="h-3 w-3" /> Live
              </div>
            )}
            {videoElement}
            {!isReady && (
              <div className="absolute inset-0 z-10 flex min-h-[240px] w-full flex-col items-center justify-center gap-3 p-8 text-center text-sm text-ink-muted">
                {captureState.status === "error" ? (
                  <>
                    <CameraOff className="h-8 w-8 text-rose-500" />
                    <p role="alert">{captureState.message}</p>
                  </>
                ) : (
                  <>
                    <Loader2 className="h-8 w-8 animate-spin text-ink-muted" />
                    <p>{captureState.message}</p>
                  </>
                )}
              </div>
            )}
          </div>
        )}

        <div className="space-y-4 rounded-[22px] border border-white/70 bg-white/45 p-4 text-sm text-ink">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <p className="font-medium text-ink">Capture tips</p>
              {isChrome && isReady && (
                <span className="inline-flex items-center gap-1 rounded-full border border-teal/20 bg-teal/10 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-teal-deep">
                  <Video className="h-3 w-3" /> Live
                </span>
              )}
            </div>
            <ul className="space-y-1 text-ink-muted">
              <li>Keep the lesion centred and fill most of the frame.</li>
              <li>Use soft, even lighting to minimise glare.</li>
              <li>Retake if the preview looks blurred or shadowed.</li>
            </ul>
          </div>

          {isChrome && !isReady && (
            <div className="flex items-center gap-2 text-ink-muted">
              {captureState.status === "error" ? (
                <CameraOff className="h-4 w-4 text-rose-500" />
              ) : (
                <Loader2 className="h-4 w-4 animate-spin" />
              )}
              <p className={captureState.status === "error" ? "text-rose-700" : undefined}>{captureState.message}</p>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              onClick={async () => {
                if (internalCapturePending || !isReady) return;
                setInternalCapturePending(true);
                try {
                  await capture();
                } catch (error) {
                  console.error("Capture failed", error);
                } finally {
                  setInternalCapturePending(false);
                }
              }}
              disabled={!isReady || internalCapturePending}
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-porcelain transition hover:bg-teal-deep disabled:cursor-not-allowed disabled:bg-ink/20 disabled:text-ink-muted"
              type="button"
            >
              {internalCapturePending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Capturing
                </>
              ) : (
                <>
                  Capture frame
                  <Camera className="h-4 w-4" />
                </>
              )}
            </button>
            <button
              onClick={handleCancel}
              className="inline-flex min-h-11 items-center px-3 text-sm font-medium text-ink-muted transition hover:text-ink"
              type="button"
            >
              Cancel
            </button>
          </div>

          {captureState.status === "error" && captureState.message && (
            <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
              {captureState.message}
            </p>
          )}
        </div>
      </div>
    </Glass>
  );
});

CameraCapture.displayName = "CameraCapture";
