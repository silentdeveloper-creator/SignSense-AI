import React, { useState, useEffect } from "react";
import {
  Compass,
  Sparkles,
  Camera,
  AlertCircle,
  RefreshCw,
  Menu,
  X,
} from "lucide-react";
import { AnalysisData, HistoryItem, Language, SampleSignPreset } from "./types";
import { Sidebar } from "./components/Sidebar";
import { ImageUploader } from "./components/ImageUploader";
import { AnalysisDisplay } from "./components/AnalysisDisplay";
import { HistorySection } from "./components/HistorySection";
import { CameraModal } from "./components/CameraModal";
import { RoadSignLibraryModal } from "./components/RoadSignLibraryModal";
import { CatalogRoadSign, ROAD_SIGN_DATABASE, getSignAnalysisByLanguage } from "./data/roadSignDatabase";
import { generateSignSvgDataUri } from "./utils/signSvgGenerator";
import { loadHistory, saveHistory } from "./utils/history";
import { SAMPLE_SIGNS } from "./data/sampleSigns";

export default function App() {
  const [language, setLanguage] = useState<Language>("English");
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [imageMimeType, setImageMimeType] = useState<string>("image/jpeg");
  const [analysisResult, setAnalysisResult] = useState<AnalysisData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [isCameraOpen, setIsCameraOpen] = useState<boolean>(false);
  const [isLibraryOpen, setIsLibraryOpen] = useState<boolean>(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState<boolean>(false);

  // Initialize history from localStorage
  useEffect(() => {
    const saved = loadHistory();
    setHistory(saved);

    // Pre-populate with first preset sign for instant zero-click demonstration if no history
    if (saved.length === 0 && SAMPLE_SIGNS.length > 0) {
      setSelectedImage(SAMPLE_SIGNS[0].imageUrl);
      setImageMimeType("image/jpeg");
    }
  }, []);

  const handleImageSelected = (base64Data: string, mimeType: string) => {
    setSelectedImage(base64Data);
    setImageMimeType(mimeType || "image/jpeg");
    setAnalysisResult(null);
    setErrorMessage(null);
  };

  const handleClearImage = () => {
    setSelectedImage(null);
    setAnalysisResult(null);
    setErrorMessage(null);
  };

  const handleAnalyze = async (imgToAnalyze?: string, langOverride?: Language) => {
    const targetImage = imgToAnalyze || selectedImage;
    const targetLang = langOverride || language;

    if (!targetImage) {
      setErrorMessage("Please select or upload an image first.");
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    try {
      const response = await fetch("/api/analyze-sign", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          imageBase64: targetImage,
          mimeType: imageMimeType,
          language: targetLang,
        }),
      });

      const resData = await response.json();

      if (!response.ok || !resData.success) {
        throw new Error(resData.error || "Failed to analyze sign image.");
      }

      const parsed: AnalysisData = resData.data;
      setAnalysisResult(parsed);

      // Create new history entry
      const newHistoryItem: HistoryItem = {
        id: `sign_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        timestamp: Date.now(),
        imageUrl: targetImage,
        thumbnail: targetImage,
        language: targetLang,
        signType: parsed.signType,
        simpleExplanation: parsed.simpleExplanation,
        confidence: parsed.confidence,
        fullData: parsed,
      };

      const updatedHistory = [newHistoryItem, ...history.slice(0, 49)];
      setHistory(updatedHistory);
      saveHistory(updatedHistory);
    } catch (err: any) {
      console.error("Analysis Error:", err);
      setErrorMessage(
        err.message ||
          "Unable to analyze this sign. Please ensure the image is clear and well-lit, or try another sign."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectSample = (sample: SampleSignPreset) => {
    setSelectedImage(sample.imageUrl);
    setImageMimeType(sample.imageUrl.includes(".svg") ? "image/svg+xml" : "image/jpeg");
    setAnalysisResult(null);
    setErrorMessage(null);
    const chosenLang = sample.language || language;
    if (sample.language) {
      setLanguage(sample.language);
    }
    // Auto-trigger analysis for seamless testing
    handleAnalyze(sample.imageUrl, chosenLang);
  };

  const handleLanguageChange = (newLang: Language) => {
    setLanguage(newLang);

    // If an image is selected, update or re-analyze immediately
    if (selectedImage) {
      // 1. Check if current image matches a known catalog sign
      const matchingCatalogSign = ROAD_SIGN_DATABASE.find(
        (s) => generateSignSvgDataUri(s) === selectedImage
      );

      if (matchingCatalogSign) {
        const localized = getSignAnalysisByLanguage(matchingCatalogSign, newLang);
        setAnalysisResult(localized);
      } else {
        // 2. Trigger Gemini Vision analysis in the chosen language (Hindi / Hinglish / English)
        handleAnalyze(selectedImage, newLang);
      }
    }
  };

  const handleSelectHistoryItem = (item: HistoryItem) => {
    setSelectedImage(item.imageUrl);
    setLanguage(item.language);
    setAnalysisResult(item.fullData);
    setErrorMessage(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSelectCatalogSign = (sign: CatalogRoadSign) => {
    const svgData = generateSignSvgDataUri(sign);
    setSelectedImage(svgData);
    setImageMimeType("image/svg+xml");
    const localized = getSignAnalysisByLanguage(sign, language);
    setAnalysisResult(localized);
    setErrorMessage(null);

    // Also persist to history
    const newHistoryItem: HistoryItem = {
      id: `catalog_${sign.id}_${Date.now()}`,
      timestamp: Date.now(),
      imageUrl: svgData,
      thumbnail: svgData,
      language: language,
      signType: localized.signType,
      simpleExplanation: localized.simpleExplanation,
      confidence: localized.confidence,
      fullData: localized,
    };

    const updatedHistory = [newHistoryItem, ...history.filter((h) => !h.id.startsWith(`catalog_${sign.id}`))];
    setHistory(updatedHistory);
    saveHistory(updatedHistory);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDeleteHistoryItem = (id: string) => {
    const updated = history.filter((h) => h.id !== id);
    setHistory(updated);
    saveHistory(updated);
  };

  const handleClearHistory = () => {
    setHistory([]);
    saveHistory([]);
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col font-sans text-slate-900">
      {/* Top Mobile/Desktop Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 sm:px-8 py-3.5 flex items-center justify-between shadow-xs">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsMobileSidebarOpen(!isMobileSidebarOpen)}
            className="lg:hidden p-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700"
            aria-label="Toggle Sidebar"
          >
            {isMobileSidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-500 flex items-center justify-center text-white shadow-sm">
              <Compass className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-black tracking-tight text-slate-900 flex items-center gap-1.5">
                SignSense AI
              </h1>
              <span className="text-[10px] text-slate-500 font-medium hidden sm:inline">
                Understand confusing signs &amp; parking notices simply
              </span>
            </div>
          </div>
        </div>

        {/* Quick Controls: Encyclopedia, Language Toggle & Camera */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          <button
            onClick={() => setIsLibraryOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 hover:border-indigo-300 bg-white hover:bg-indigo-50/50 text-indigo-700 text-xs font-semibold shadow-xs transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span className="hidden sm:inline">Road Sign Encyclopedia</span>
            <span className="sm:hidden">Library</span>
          </button>

          {/* Language Switcher in Header */}
          <div className="hidden sm:flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
            {(["English", "Hindi", "Hinglish"] as Language[]).map((l) => (
              <button
                key={l}
                onClick={() => handleLanguageChange(l)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                  language === l
                    ? "bg-white text-indigo-700 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {l}
              </button>
            ))}
          </div>

          {/* Snap Sign with Camera */}
          <button
            onClick={() => setIsCameraOpen(true)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-xs transition-colors"
          >
            <Camera className="w-4 h-4" />
            <span className="hidden sm:inline">Snap Sign</span>
          </button>
        </div>
      </header>

      {/* Main Container Layout */}
      <div className="flex-1 flex flex-col lg:flex-row w-full max-w-[1600px] mx-auto">
        {/* Left Sidebar (Desktop & Mobile Drawer) */}
        <div
          className={`lg:block ${
            isMobileSidebarOpen ? "fixed inset-0 z-50 bg-white flex" : "hidden"
          }`}
        >
          <div className="w-full flex flex-col h-full overflow-y-auto">
            {isMobileSidebarOpen && (
              <div className="p-4 border-b border-slate-200 flex justify-end items-center lg:hidden bg-white">
                <button
                  onClick={() => setIsMobileSidebarOpen(false)}
                  className="p-2 rounded-xl bg-slate-100 text-slate-700"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            )}
            <Sidebar
              language={language}
              onLanguageChange={(l) => {
                handleLanguageChange(l);
                setIsMobileSidebarOpen(false);
              }}
              onSelectSample={(sample) => {
                handleSelectSample(sample);
                setIsMobileSidebarOpen(false);
              }}
              onOpenLibrary={() => {
                setIsLibraryOpen(true);
                setIsMobileSidebarOpen(false);
              }}
              onClearHistory={handleClearHistory}
              historyCount={history.length}
            />
          </div>
        </div>

        {/* Main Content Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 flex flex-col gap-6 max-w-6xl">
          {/* Error Banner */}
          {errorMessage && (
            <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-rose-800 dark:text-rose-200 flex items-start gap-3 shadow-xs">
              <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 flex-shrink-0 mt-0.5" />
              <div className="flex-1 text-xs sm:text-sm">
                <span className="font-bold block mb-0.5">Could not complete sign analysis</span>
                <p>{errorMessage}</p>
              </div>
              <button
                onClick={() => setErrorMessage(null)}
                className="p-1 rounded-lg text-rose-500 hover:bg-rose-100 dark:hover:bg-rose-900/60"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Image Uploader & Live Camera Area */}
          <section>
            <ImageUploader
              onImageSelected={handleImageSelected}
              onOpenLiveCamera={() => setIsCameraOpen(true)}
              currentImage={selectedImage}
              onClearImage={handleClearImage}
              isLoading={isLoading}
              onAnalyze={() => handleAnalyze()}
            />
          </section>

          {/* Loading Indicator */}
          {isLoading && (
            <div className="w-full bg-white dark:bg-slate-900 rounded-2xl border border-indigo-200 dark:border-indigo-900/60 p-8 text-center flex flex-col items-center justify-center gap-3 shadow-sm transition-colors">
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-100 dark:border-indigo-900/50 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                <RefreshCw className="w-6 h-6 animate-spin text-indigo-600 dark:text-indigo-400" />
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Analyzing Sign with Gemini Vision...
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md">
                Extracting symbols, checking official regulatory rules, and formulating a 3-sentence plain language explanation in <strong className="text-indigo-600 dark:text-indigo-400">{language}</strong>.
              </p>
            </div>
          )}

          {/* Two-Column Structured Results Display */}
          {analysisResult && selectedImage && !isLoading && (
            <section>
              <AnalysisDisplay
                data={analysisResult}
                imageUrl={selectedImage}
                language={language}
                onLanguageChange={handleLanguageChange}
              />
            </section>
          )}

          {/* Analysis History Section */}
          <section className="mt-4">
            <HistorySection
              history={history}
              onSelectHistoryItem={handleSelectHistoryItem}
              onDeleteItem={handleDeleteHistoryItem}
              onClearAll={handleClearHistory}
            />
          </section>
        </main>
      </div>

      {/* Live Camera Snapshot Modal */}
      <CameraModal
        isOpen={isCameraOpen}
        onClose={() => setIsCameraOpen(false)}
        onCapture={(imgData) => {
          handleImageSelected(imgData, "image/jpeg");
          handleAnalyze(imgData, language);
        }}
      />

      {/* Road Sign Reference Library Modal */}
      <RoadSignLibraryModal
        isOpen={isLibraryOpen}
        onClose={() => setIsLibraryOpen(false)}
        onSelectSign={handleSelectCatalogSign}
        currentLanguage={language}
      />
    </div>
  );
}
