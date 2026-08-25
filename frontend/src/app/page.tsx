"use client";

import clsx from "clsx";
import { motion, type Transition } from "framer-motion";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Camera,
  ClipboardList,
  FileText,
  Info,
  Loader2,
  Microscope,
  ShieldCheck,
  Sparkles,
  Upload,
} from "lucide-react";
import { CameraCapture, type CameraCaptureHandle } from "@/components/CameraCapture";
import { Accordion } from "@/components/os/Accordion";
import { CapsuleNav } from "@/components/os/CapsuleNav";
import { ClinicalLens } from "@/components/os/ClinicalLens";
import { Glass } from "@/components/os/Glass";
import { LiquidGauge } from "@/components/os/LiquidGauge";
import { NotificationStack } from "@/components/os/NotificationStack";
import { OsStage } from "@/components/os/OsStage";

type Prediction = {
  label: string;
  confidence: number;
  probabilities?: Record<string, number>;
  inference_ms?: number;
};

type ConfidenceDescriptor = {
  range: [number, number];
  label: string;
  description: string;
};

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "/api";

const fadeInInitial = { opacity: 0, y: 16 } as const;
const fadeInWhileInView = { opacity: 1, y: 0 } as const;
const fadeInViewport = { once: true, amount: 0.18 } as const;

const baseTransition: Transition = {
  duration: 0.45,
  ease: [0.22, 1, 0.36, 1],
};

const confidenceCopy: ConfidenceDescriptor[] = [
  {
    range: [0, 0.4] as [number, number],
    label: "Low confidence",
    description:
      "Retake the image in brighter lighting and ensure the lesion is centered for a clearer result.",
  },
  {
    range: [0.4, 0.7] as [number, number],
    label: "Moderate confidence",
    description:
      "Consider capturing multiple angles to give the model richer context during review.",
  },
  {
    range: [0.7, 1] as [number, number],
    label: "High confidence",
    description:
      "The AI is confident in its assessment. Forward results to the dermatologist for final review.",
  },
];

const workflowSteps = [
  {
    title: "Capture",
    description:
      "Dermatology assistants photograph the lesion with a calibrated mobile dermatoscope.",
    icon: <Microscope className="h-5 w-5" />,
  },
  {
    title: "Analyze",
    description:
      "DermaSense benchmarks the lesion against thousands of benign and malignant exemplars.",
    icon: <Sparkles className="h-5 w-5" />,
  },
  {
    title: "Review",
    description:
      "Clinicians receive a structured report, risk stratification, and follow-up guidance.",
    icon: <ClipboardList className="h-5 w-5" />,
  },
  {
    title: "Decide",
    description:
      "Point-of-care decisions are validated with AI confidence, reducing unnecessary biopsies.",
    icon: <ShieldCheck className="h-5 w-5" />,
  },
];

const faqItems = [
  {
    question: "Is the prediction a medical diagnosis?",
    answer:
      "No. DermaSense offers decision support. A certified dermatologist must make the final diagnosis.",
  },
  {
    question: "What image quality is required?",
    answer:
      "Use a dermatoscope or a 12MP+ smartphone camera in bright, diffused light. Avoid motion blur and glare.",
  },
  {
    question: "Who trained the model?",
    answer:
      "The ResNet50 backbone was fine-tuned on curated datasets from ISIC, HAM10000, and partner dermatology clinics under IRB approval.",
  },
  {
    question: "How is data privacy handled?",
    answer:
      "Images remain encrypted in transit and at rest. No patient identifiers are stored alongside inference data.",
  },
];

const resourceCards = [
  {
    title: "Skin Cancer 101",
    description:
      "Understand the hallmarks of melanoma, basal cell carcinoma, and squamous cell carcinoma with clinician-approved infographics.",
    href: "https://www.skincancer.org/skin-cancer-information/",
    icon: <Info className="h-5 w-5" />,
  },
  {
    title: "ABCDE Self-Check Guide",
    description:
      "Teach patients how to self-screen using the asymmetry, border, color, diameter, and evolution framework.",
    href: "https://www.aad.org/public/diseases/skin-cancer/find/check-skin",
    icon: <FileText className="h-5 w-5" />,
  },
  {
    title: "Clinical Protocol Templates",
    description:
      "Download biopsy decision pathways and patient handouts tailored for primary care and dermatology triage.",
    href: "https://isic-archive.com/",
    icon: <ClipboardList className="h-5 w-5" />,
  },
];

const safetyHighlights = [
  {
    title: "Bias-tested",
    description:
      "Benchmarked across Fitzpatrick skin types I–VI to catch underrepresented phenotypes early.",
    icon: <Activity className="h-5 w-5" />,
  },
  {
    title: "Clinician-in-the-loop",
    description:
      "Every algorithmic decision is paired with documentation for medical record systems.",
    icon: <ShieldCheck className="h-5 w-5" />,
  },
  {
    title: "Alerting",
    description:
      "Escalation triggers when malignant probability exceeds critical thresholds or image quality is insufficient.",
    icon: <AlertTriangle className="h-5 w-5" />,
  },
];

const insightStats = [
  { label: "Validated lesions", value: "82k+" },
  { label: "False positive reduction", value: "38%" },
  { label: "Avg. triage time saved", value: "12 min" },
];

const performanceMetrics = [
  { label: "Sensitivity (Malignant)", value: "94%" },
  { label: "Specificity (Benign)", value: "88%" },
  { label: "AUC ROC", value: "0.95" },
  { label: "Clinician adoption", value: "67 clinics" },
];

export default function Home() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [prediction, setPrediction] = useState<Prediction | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [canUseCamera, setCanUseCamera] = useState(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);

  const cameraRef = useRef<CameraCaptureHandle | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [recommendations, setRecommendations] = useState<string | null>(null);
  const [recommendationError, setRecommendationError] = useState<string | null>(null);
  const [isRecommendationsLoading, setIsRecommendationsLoading] = useState(false);

  const stopCameraStream = useCallback(() => {
    setCameraStream((stream) => {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
      return null;
    });
  }, []);

  const hasPreviewAsset = useMemo(() => Boolean(previewUrl || cameraStream), [previewUrl, cameraStream]);

  useEffect(() => {
    if (
      typeof navigator !== "undefined" &&
      navigator.mediaDevices &&
      typeof navigator.mediaDevices.getUserMedia === "function"
    ) {
      setCanUseCamera(true);
    }
  }, []);

  useEffect(() => {
    if (!selectedFile) {
      setPreviewUrl(null);
      return;
    }

    const url = URL.createObjectURL(selectedFile);
    setPreviewUrl(url);

    return () => URL.revokeObjectURL(url);
  }, [selectedFile]);

  useEffect(() => {
    if (!isCameraOpen) {
      stopCameraStream();
      setIsCapturing(false);
      setRecommendations(null);
      setRecommendationError(null);
      setIsRecommendationsLoading(false);
    }
  }, [isCameraOpen, stopCameraStream]);

  const confidenceDescriptor = useMemo<ConfidenceDescriptor | null>(() => {
    if (!prediction) return null;
    return (
      confidenceCopy.find(({ range }) => {
        const [start, end] = range;
        if (end === 1) {
          return prediction.confidence >= start && prediction.confidence <= end;
        }
        return prediction.confidence >= start && prediction.confidence < end;
      }) ?? null
    );
  }, [prediction]);

  const severity = useMemo<"benign" | "suspicious" | "malignant" | null>(() => {
    if (!prediction) return null;
    if (prediction.label.toLowerCase().includes("benign")) return "benign";
    if (prediction.confidence < 0.65) return "suspicious";
    return "malignant";
  }, [prediction]);

  async function handleAnalyze() {
    if (!selectedFile) return;
    setIsLoading(true);
    setError(null);
    setPrediction(null);
    setRecommendations(null);
    setRecommendationError(null);
    setIsRecommendationsLoading(false);

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);

      const response = await fetch(`${API_URL}/predict`, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        throw new Error("Unable to analyze image. Please try again.");
      }

      const data: Prediction = await response.json();
      setPrediction(data);
      void fetchRecommendations(data);
    } catch (err) {
      setError((err as Error).message ?? "Unexpected error occurred.");
    } finally {
      setIsLoading(false);
    }
  }

  async function fetchRecommendations(predictionResult: Prediction) {
    setIsRecommendationsLoading(true);
    setRecommendationError(null);
    try {
      const response = await fetch("/api/recommendations", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          label: predictionResult.label,
          confidence: predictionResult.confidence,
        }),
      });

      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as { detail?: string } | null;
        throw new Error(payload?.detail ?? "Unable to generate recommendations.");
      }

      const json = (await response.json()) as { recommendations?: string };
      setRecommendations(json.recommendations ?? null);
    } catch (err) {
      setRecommendationError((err as Error).message ?? "Recommendation service unavailable.");
    } finally {
      setIsRecommendationsLoading(false);
    }
  }

  function handleCameraCapture(file: File) {
    setSelectedFile(file);
    setPrediction(null);
    setError(null);
    setIsCameraOpen(false);
    stopCameraStream();
    setRecommendations(null);
    setRecommendationError(null);
    setIsRecommendationsLoading(false);
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    setPrediction(null);
    setError(null);
    setIsCameraOpen(false);
    stopCameraStream();
    setRecommendations(null);
    setRecommendationError(null);
    setIsRecommendationsLoading(false);
  }

  function handleReset() {
    setSelectedFile(null);
    setPrediction(null);
    setError(null);
    setIsCameraOpen(false);
    stopCameraStream();
    setIsCapturing(false);
    setRecommendations(null);
    setRecommendationError(null);
    setIsRecommendationsLoading(false);
  }

  const displayFont = "font-display";

  return (
    <OsStage stage={isCameraOpen || isLoading ? "dusk" : "day"}>
      <CapsuleNav />

      <main className="mx-auto flex min-h-screen max-w-6xl flex-col gap-16 px-5 pb-24 pt-8 sm:px-8 lg:px-10">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl space-y-2">
            <p className={clsx(displayFont, "text-sm font-medium tracking-[0.22em] text-ink-muted uppercase")}>
              DermaSense
            </p>
            <h1 className={clsx(displayFont, "text-balance text-3xl tracking-tight text-ink sm:text-4xl")}>
              Clinical lens OS for dermatoscopic decision support.
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-ink-muted sm:text-base">
              DermaSense pairs your clinical expertise with a fine-tuned ResNet50 model trained on multi-institution dermatoscopic datasets, reducing false positives while keeping patient safety at the forefront.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => document.getElementById("dermasense-uploader")?.scrollIntoView({ behavior: "smooth" })}
              className="group inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-porcelain transition hover:bg-teal-deep"
            >
              Launch Analyzer
              <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
            </button>
            <Link
              href="#clinical-resources"
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-ink/10 bg-white/40 px-5 py-2.5 text-sm font-semibold text-ink backdrop-blur-md transition hover:border-teal/40"
            >
              Clinical Resources
            </Link>
          </div>
        </header>

        <motion.section
          id="capture"
          initial={fadeInInitial}
          whileInView={fadeInWhileInView}
          viewport={fadeInViewport}
          transition={baseTransition}
          className="scroll-mt-24"
        >
          <div id="dermasense-uploader" className="space-y-6">
            <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
              <div className="flex flex-col items-center">
                <label
                  htmlFor="lesion-upload"
                  className={clsx(
                    "relative block w-full max-w-[440px]",
                    isCameraOpen ? "pointer-events-none cursor-default" : "cursor-pointer",
                  )}
                >
                  <input
                    id="lesion-upload"
                    name="lesion"
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={handleFileChange}
                    tabIndex={isCameraOpen ? -1 : 0}
                  />
                  <ClinicalLens
                    previewUrl={previewUrl}
                    cameraStream={cameraStream}
                    severity={severity}
                    confidence={prediction?.confidence ?? 0}
                    isLoading={isLoading}
                  >
                    {!previewUrl && !cameraStream && (
                      <div className="flex flex-col items-center justify-center gap-3 px-8 text-center">
                        <div className="flex h-12 w-12 items-center justify-center rounded-full border border-white/80 bg-white/70 text-ink shadow-sm">
                          <Upload className="h-5 w-5" />
                        </div>
                        <div>
                          <p className="text-base font-medium text-ink">
                            {selectedFile ? selectedFile.name : "Drop your dermatoscopic image here"}
                          </p>
                          <p className="mt-1 text-sm text-ink-muted">
                            High-resolution JPEG/PNG · Clinic-authorised devices only
                          </p>
                        </div>
                      </div>
                    )}
                  </ClinicalLens>
                </label>
                <p className="mt-4 max-w-sm text-center text-xs leading-relaxed text-ink-muted">
                  Upload a dermatoscopic photo or capture one live. Keep the lesion centred, evenly lit, and within clinic-approved guidelines.
                </p>
              </div>

              <Glass material="regular" className="space-y-6 rounded-[1.75rem] p-6 sm:p-7">
                <header className="space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ink-muted">Analyzer</p>
                  <h2 className={clsx(displayFont, "text-2xl text-ink")}>Dermatoscopic upload</h2>
                </header>

                <div className="flex flex-wrap gap-2 text-xs text-ink-muted">
                  <span className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/70 bg-white/50 px-3 py-2">
                    <ShieldCheck className="h-3.5 w-3.5 text-teal" /> Encrypted upload
                  </span>
                  <span className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/70 bg-white/50 px-3 py-2">
                    <Sparkles className="h-3.5 w-3.5 text-ink" /> Clinician oversight
                  </span>
                  {hasPreviewAsset && (
                    <span className="inline-flex min-h-11 items-center gap-2 rounded-full border border-teal/20 bg-teal/10 px-3 py-2 text-teal-deep">
                      <Camera className="h-3.5 w-3.5" /> Preview ready
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap gap-3">
                  {canUseCamera && (
                    <button
                      type="button"
                      onClick={() => setIsCameraOpen((prev) => !prev)}
                      className="inline-flex min-h-11 items-center gap-2 rounded-full border border-ink/10 bg-white/60 px-4 py-2 text-sm font-semibold text-ink transition hover:border-teal/40"
                    >
                      <Camera className="h-4 w-4" />
                      {isCameraOpen ? "Hide live capture" : "Use device camera"}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleAnalyze}
                    disabled={!selectedFile || isLoading}
                    className={clsx(
                      "inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-6 py-2.5 text-sm font-semibold text-porcelain shadow-sm transition hover:bg-teal-deep disabled:cursor-not-allowed disabled:bg-ink/20 disabled:text-ink-muted",
                      isLoading && "animate-pulse",
                    )}
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Analyzing
                      </>
                    ) : (
                      <>
                        Run Analysis
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </button>
                  {isCameraOpen && cameraRef.current?.isReady && (
                    <button
                      type="button"
                      onClick={() => cameraRef.current?.capture()}
                      disabled={isCapturing}
                      className={clsx(
                        "inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-6 py-2.5 text-sm font-semibold text-porcelain shadow-sm transition hover:bg-teal-deep disabled:cursor-not-allowed disabled:bg-ink/20 disabled:text-ink-muted",
                        isCapturing && "animate-pulse",
                      )}
                    >
                      {isCapturing ? (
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
                  )}
                  <button
                    type="button"
                    onClick={handleReset}
                    className="inline-flex min-h-11 items-center rounded-full border border-ink/10 px-6 py-2.5 text-sm font-semibold text-ink transition hover:border-teal/40"
                  >
                    Reset
                  </button>
                </div>

                {error && (
                  <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
                    {error}
                  </div>
                )}

                <div className="grid gap-5 lg:grid-cols-[auto_1fr] lg:items-center">
                  <LiquidGauge
                    confidence={prediction?.confidence ?? null}
                    severity={severity}
                    label="Malignancy probability"
                  />
                  <div className="space-y-3 text-sm text-ink">
                    {prediction ? (
                      <>
                        <p className={clsx(displayFont, "text-xl text-ink")}>{prediction.label}</p>
                        <p className="text-xs uppercase tracking-wide text-ink-muted">
                          Confidence interval · {prediction.confidence.toFixed(2)}
                        </p>
                        {confidenceDescriptor && (
                          <div>
                            <p className="font-medium text-ink">{confidenceDescriptor.label}</p>
                            <p className="mt-1 text-ink-muted">{confidenceDescriptor.description}</p>
                          </div>
                        )}
                        {prediction.inference_ms && (
                          <p className="text-xs text-ink-muted">
                            Inference latency: {Math.round(prediction.inference_ms)} ms
                          </p>
                        )}
                      </>
                    ) : (
                      <p className="text-ink-muted">Awaiting analysis. Upload an image to view AI guidance.</p>
                    )}
                  </div>
                </div>

                <NotificationStack
                  recommendations={recommendations}
                  error={recommendationError}
                  isLoading={isRecommendationsLoading}
                  empty="Run an analysis to receive clinician-ready recommendations."
                  predictionReady={Boolean(prediction)}
                />

                <div className="grid gap-3 sm:grid-cols-2">
                  {safetyHighlights.map((highlight) => (
                    <div key={highlight.title} className="flex items-start gap-3 rounded-2xl border border-white/70 bg-white/40 p-4 text-sm">
                      <div className="mt-0.5 text-teal">{highlight.icon}</div>
                      <div>
                        <p className="font-semibold text-ink">{highlight.title}</p>
                        <p className="text-ink-muted">{highlight.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </Glass>
            </div>

            {isCameraOpen && canUseCamera && (
              <CameraCapture
                ref={cameraRef}
                variant="chrome"
                onCapture={handleCameraCapture}
                onCancel={() => setIsCameraOpen(false)}
                onStreamReady={setCameraStream}
                onCaptureStart={() => setIsCapturing(true)}
                onCaptureEnd={() => setIsCapturing(false)}
              />
            )}
          </div>
        </motion.section>

        <motion.section
          id="insights"
          initial={fadeInInitial}
          whileInView={fadeInWhileInView}
          viewport={fadeInViewport}
          transition={baseTransition}
          className="scroll-mt-24 space-y-6"
        >
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ink-muted">Insights</p>
            <h2 className={clsx(displayFont, "text-3xl text-ink")}>Transparent performance metrics</h2>
            <p className="max-w-2xl text-ink-muted">
              Our audit dashboards track sensitivity, specificity, and false positive ratios across demographics and acquisition devices.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            {insightStats.map((stat) => (
              <Glass key={stat.label} material="clear" className="rounded-[1.5rem] p-5">
                <p className="text-xs uppercase tracking-wide text-ink-muted">{stat.label}</p>
                <p className={clsx(displayFont, "mt-2 text-3xl text-ink")}>{stat.value}</p>
              </Glass>
            ))}
          </div>

          <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
            <Glass material="regular" className="rounded-[1.75rem] p-6">
              <h3 className={clsx(displayFont, "text-xl text-ink")}>Clinical performance</h3>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                {performanceMetrics.map((metric) => (
                  <div key={metric.label} className="rounded-2xl border border-white/70 bg-white/40 p-4">
                    <p className="text-xs uppercase tracking-wide text-ink-muted">{metric.label}</p>
                    <p className={clsx(displayFont, "mt-2 text-2xl text-ink")}>{metric.value}</p>
                  </div>
                ))}
              </div>
            </Glass>

            <Glass material="thick" className="space-y-4 rounded-[1.75rem] p-6 text-sm text-ink">
              <div className="flex items-center gap-3">
                <ShieldCheck className="h-5 w-5 text-teal" />
                <p className={clsx(displayFont, "text-lg text-ink")}>Clinical assurances</p>
              </div>
              <ul className="space-y-3">
                <li>✔ FDA SaMD Class II filing underway with QMS documentation.</li>
                <li>✔ Bias monitoring on quarterly telemetry with clinician feedback loop.</li>
                <li>✔ Audit trail export compatible with major EHRs.</li>
                <li>✔ Encryption: TLS 1.3 in transit · AES-256 at rest.</li>
              </ul>
              <p className="rounded-xl border border-teal/20 bg-teal/10 p-4 text-sm text-teal-deep">
                Clinical partners report a 38% reduction in unnecessary excisions among low-risk cohorts when DermaSense is used during triage.
              </p>
            </Glass>
          </div>
        </motion.section>

        <motion.section
          id="protocol"
          initial={fadeInInitial}
          whileInView={fadeInWhileInView}
          viewport={fadeInViewport}
          transition={baseTransition}
          className="scroll-mt-24 space-y-8"
        >
          <Glass material="ultra" className="rounded-[1.75rem] p-6 sm:p-8">
            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ink-muted">Protocol</p>
              <h2 className={clsx(displayFont, "text-3xl text-ink")}>Clinical workflow harmony</h2>
              <p className="max-w-2xl text-ink-muted">
                Seamlessly integrate DermaSense within triage, teledermatology, and research contexts. Our orchestrated workflow keeps clinicians in control while expediting critical decisions.
              </p>
            </div>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {workflowSteps.map((step) => (
                <div key={step.title} className="rounded-2xl border border-white/70 bg-white/40 p-4">
                  <div className="flex items-center gap-3 text-teal">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full border border-white/80 bg-white/70">
                      {step.icon}
                    </div>
                    <p className="text-sm font-semibold text-ink">{step.title}</p>
                  </div>
                  <p className="mt-3 text-sm text-ink-muted">{step.description}</p>
                </div>
              ))}
            </div>
          </Glass>

          <div id="clinical-resources" className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
            <Glass material="regular" className="space-y-5 rounded-[1.75rem] p-6 sm:p-8">
              <span className="inline-flex items-center gap-2 rounded-full border border-teal/20 bg-teal/10 px-3 py-1 text-xs font-medium uppercase tracking-wide text-teal-deep">
                <Info className="h-3.5 w-3.5" /> Patient education
              </span>
              <h2 className={clsx(displayFont, "text-3xl text-ink")}>
                Everything clinicians and patients need to stay informed.
              </h2>
              <p className="text-ink-muted">
                Equip your practice with evidence-backed knowledge modules, lifestyle guidance, and printable resources to ensure patients understand their treatment plans and follow-up cadence.
              </p>
              <div className="grid gap-4 text-sm text-ink">
                <div className="rounded-2xl border border-white/70 bg-white/40 p-4">
                  <p className="font-semibold text-ink">Melanoma indicators</p>
                  <p className="mt-1 text-ink-muted">Irregular asymmetry · Ragged borders · Multi-tonal pigmentation · Evolution over 6 weeks</p>
                </div>
                <div className="rounded-2xl border border-white/70 bg-white/40 p-4">
                  <p className="font-semibold text-ink">Low-risk lesion tips</p>
                  <p className="mt-1 text-ink-muted">Encourage SPF 30+ application, periodic skin self-exams, and teledermatology check-ins every 3–6 months.</p>
                </div>
                <div className="rounded-2xl border border-white/70 bg-white/40 p-4">
                  <p className="font-semibold text-ink">Urgent referral triggers</p>
                  <p className="mt-1 text-ink-muted">Lesions that bleed spontaneously, exhibit satellite spots, or exceed 6mm with rapid color changes warrant escalated care.</p>
                </div>
              </div>
            </Glass>

            <div className="grid gap-4">
              {resourceCards.map((resource) => (
                <Link
                  key={resource.title}
                  href={resource.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group"
                >
                  <Glass material="clear" className="flex h-full flex-col gap-3 rounded-[1.5rem] p-5 transition group-hover:bg-white/70">
                    <div className="flex items-center gap-3 text-teal">
                      <span className="flex h-10 w-10 items-center justify-center rounded-full border border-white/80 bg-white/70">
                        {resource.icon}
                      </span>
                      <p className={clsx(displayFont, "text-lg text-ink")}>{resource.title}</p>
                    </div>
                    <p className="text-sm text-ink-muted">{resource.description}</p>
                    <div className="mt-auto flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-teal-deep">
                      Open resource
                      <ArrowRight className="h-3 w-3 transition group-hover:translate-x-1" />
                    </div>
                  </Glass>
                </Link>
              ))}
            </div>
          </div>
        </motion.section>

        <motion.section
          id="faq"
          initial={fadeInInitial}
          whileInView={fadeInWhileInView}
          viewport={fadeInViewport}
          transition={baseTransition}
          className="scroll-mt-24 space-y-8"
        >
          <div className="mb-6 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ink-muted">FAQ</p>
            <h2 className={clsx(displayFont, "text-3xl text-ink")}>Frequently asked questions</h2>
            <p className="text-ink-muted">All responses are reviewed by medical advisors to ensure clinical accuracy.</p>
          </div>
          <div>
            <Accordion
              items={faqItems.map((faq, index) => ({
                id: `faq-${index + 1}`,
                title: faq.question,
                children: <p className="text-sm leading-relaxed text-ink-muted">{faq.answer}</p>,
              }))}
            />
          </div>

          <footer>
            <Glass material="thick" className="flex flex-col gap-6 rounded-[1.75rem] p-8 text-sm text-ink-muted md:flex-row md:items-center md:justify-between">
              <div>
                <p className={clsx(displayFont, "text-lg text-ink")}>Ready to deploy DermaSense to your clinic?</p>
                <p>Book a compliance review or request sandbox credentials for IT integration.</p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link
                  href="mailto:clinical@dermasense.ai"
                  className="inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-porcelain transition hover:bg-teal-deep"
                >
                  Contact Clinical Team
                </Link>
                <Link
                  href="https://vercel.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-2 rounded-full border border-ink/10 px-5 py-2.5 text-sm font-semibold text-ink transition hover:border-teal/40"
                >
                  View Deployment Guide
                </Link>
              </div>
            </Glass>
          </footer>
        </motion.section>
      </main>
    </OsStage>
  );
}
