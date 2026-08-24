import React, { useState, useEffect } from "react";
import {
  Search,
  BookOpen,
  MessageCircle,
  AlertTriangle,
  Sparkles,
  Volume2,
  VolumeX,
  Copy,
  Check,
  Maximize2,
  HelpCircle,
  Send,
  Loader2,
  ShieldCheck,
  ShieldAlert,
  Shield,
  FileText,
} from "lucide-react";
import { AnalysisData, Language } from "../types";
import { speakText, stopSpeech } from "../utils/audio";
import { downloadSingleSignPdf } from "../utils/pdfExport";

interface AnalysisDisplayProps {
  data: AnalysisData;
  imageUrl: string;
  language: Language;
  onLanguageChange: (lang: Language) => void;
}

export const AnalysisDisplay: React.FC<AnalysisDisplayProps> = ({
  data,
  imageUrl,
  language,
  onLanguageChange,
}) => {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isZoomed, setIsZoomed] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);

  // Follow-up question state
  const [question, setQuestion] = useState("");
  const [isAnswering, setIsAnswering] = useState(false);
  const [qaAnswer, setQaAnswer] = useState<string | null>(null);

  // Quick preset questions based on sign type and language
  const getPresetQuestions = () => {
    const type = (data.signType || "").toLowerCase();
    if (language === "Hindi") {
      if (type.includes("park") || type.includes("पार्किंग")) {
        return [
          "क्या मैं अभी यहाँ 30 मिनट के लिए गाड़ी पार्क कर सकता हूँ?",
          "क्या रविवार को यहाँ पार्किंग मुफ़्त है?",
          "अगर गाड़ी यहाँ रोकी तो क्या चालान कटेगा?",
        ];
      }
      return [
        "यहाँ अधिकतम गति सीमा क्या है?",
        "इस नियम का उल्लंघन करने पर कितना जुर्माना है?",
        "क्या यह नियम 24 घंटे लागू रहता है?",
      ];
    } else if (language === "Hinglish") {
      if (type.includes("park") || type.includes("पार्किंग")) {
        return [
          "Kya main yahan abhi 30 minutes park kar sakta hoon?",
          "Kya Sunday ko parking free hai?",
          "Challan kitna katega agar park kiya toh?",
        ];
      }
      return [
        "Maximum allowed speed limit kya hai?",
        "Is rule ko todne par fine kitna hoga?",
        "Kya yeh rule 24 hours strictly active rehta hai?",
      ];
    }

    // Default English
    if (type.includes("park") || type.includes("tow")) {
      return [
        "Can I park here right now for 30 minutes?",
        "Is parking free on Sundays?",
        "What happens during street cleaning hours?",
      ];
    }
    return [
      "Can I park or stop here right now?",
      "What is the penalty or fine if violated?",
      "Who does this notice apply to?",
    ];
  };

  useEffect(() => {
    return () => {
      stopSpeech();
    };
  }, []);

  const handleToggleSpeech = () => {
    if (isSpeaking) {
      stopSpeech();
      setIsSpeaking(false);
    } else {
      setIsSpeaking(true);
      const textToRead = `${data.simpleExplanation}. Key rules: ${data.importantRules.join(". ")}`;
      speakText(textToRead, language, () => {
        setIsSpeaking(false);
      });
    }
  };

  const handleCopy = () => {
    const fullText = `🔎 WHAT I SEE:\n${data.whatISee}\n\n📖 MEANING:\n${data.meaning}\n\n🗣️ SIMPLE EXPLANATION:\n${data.simpleExplanation}\n\n⚠️ IMPORTANT RULES:\n${data.importantRules.map((r) => `• ${r}`).join("\n")}\n\n📊 DETECTION SUMMARY:\nSign Type: ${data.signType}\nDetected Text: ${data.detectedText}\nAI Confidence: ${data.confidence}`;

    navigator.clipboard.writeText(fullText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleAskQuestion = async (customQ?: string) => {
    const qToAsk = customQ || question;
    if (!qToAsk.trim()) return;

    setIsAnswering(true);
    setQaAnswer(null);

    try {
      const response = await fetch("/api/ask-question", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64: imageUrl,
          question: qToAsk,
          language,
          signContext: `Sign Type: ${data.signType}. Text: ${data.detectedText}. Meaning: ${data.meaning}`,
        }),
      });

      const result = await response.json();
      if (result.answer) {
        setQaAnswer(result.answer);
      } else {
        setQaAnswer("Unable to answer this specific question. Please check local signage.");
      }
    } catch (err) {
      console.error("Q&A error:", err);
      setQaAnswer("An error occurred while answering your question.");
    } finally {
      setIsAnswering(false);
    }
  };

  const handleExportPdf = async () => {
    try {
      setIsExportingPdf(true);
      await downloadSingleSignPdf(
        data,
        imageUrl,
        language,
        `SignSense AI - ${data.signType} Report`
      );
    } catch (err) {
      console.error("PDF export error:", err);
    } finally {
      setIsExportingPdf(false);
    }
  };

  // Confidence styling
  const getConfidenceBadge = (conf: string) => {
    switch (conf.toLowerCase()) {
      case "high":
        return {
          bg: "bg-emerald-50 text-emerald-700 border-emerald-200",
          icon: <ShieldCheck className="w-4 h-4 text-emerald-600" />,
          label: "High Confidence",
        };
      case "medium":
        return {
          bg: "bg-amber-50 text-amber-700 border-amber-200",
          icon: <Shield className="w-4 h-4 text-amber-600" />,
          label: "Medium Confidence",
        };
      case "low":
      default:
        return {
          bg: "bg-rose-50 text-rose-700 border-rose-200",
          icon: <ShieldAlert className="w-4 h-4 text-rose-600" />,
          label: "Low Confidence (Verify Sign)",
        };
    }
  };

  const confBadge = getConfidenceBadge(data.confidence);

  return (
    <div className="w-full flex flex-col gap-6">
      {/* Top Banner with Detection Summary Metrics */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">
              Detected Sign Type
            </span>
            <div className="flex items-center gap-2">
              <span className="text-base font-bold text-slate-900">{data.signType}</span>
              <span className="text-xs bg-indigo-50 text-indigo-700 font-semibold px-2.5 py-0.5 rounded-full border border-indigo-100">
                {language}
              </span>
            </div>
          </div>

          <div className="h-8 w-px bg-slate-200 hidden sm:block" />

          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">
              AI Confidence
            </span>
            <div
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-semibold ${confBadge.bg}`}
            >
              {confBadge.icon}
              <span>{data.confidence} Confidence</span>
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Download PDF button */}
          <button
            onClick={handleExportPdf}
            disabled={isExportingPdf}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 active:scale-[0.98] text-white shadow-xs transition-all disabled:opacity-75"
            title="Download sign analysis report as PDF"
          >
            {isExportingPdf ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />
                <span>Generating...</span>
              </>
            ) : (
              <>
                <FileText className="w-3.5 h-3.5 text-indigo-200" />
                <span>Download PDF</span>
              </>
            )}
          </button>

          <button
            onClick={handleToggleSpeech}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-all ${
              isSpeaking
                ? "bg-rose-50 border-rose-200 text-rose-700 animate-pulse"
                : "bg-slate-50 border-slate-200 hover:bg-indigo-50 hover:border-indigo-200 text-slate-700 hover:text-indigo-700"
            }`}
            title="Read simple explanation aloud"
          >
            {isSpeaking ? (
              <>
                <VolumeX className="w-4 h-4 text-rose-600" />
                Stop Audio
              </>
            ) : (
              <>
                <Volume2 className="w-4 h-4 text-indigo-600" />
                Listen (TTS)
              </>
            )}
          </button>

          <button
            onClick={handleCopy}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 transition-colors"
            title="Copy structured report"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-emerald-600" />
                Copied!
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 text-slate-500" />
                Copy Text
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main Two-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Image Card & Detected Text (5 cols) */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
            <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700 uppercase tracking-wide">
                Uploaded Sign Image
              </span>
              <button
                onClick={() => setIsZoomed(true)}
                className="text-xs text-indigo-600 hover:text-indigo-700 font-medium flex items-center gap-1"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                Inspect
              </button>
            </div>

            <div className="p-4 flex items-center justify-center bg-slate-900/5 min-h-[300px] max-h-[460px] overflow-hidden">
              <img
                src={imageUrl}
                alt="Uploaded Sign"
                className="max-h-[420px] w-auto object-contain rounded-lg shadow-xs cursor-pointer transition-transform hover:scale-[1.02]"
                referrerPolicy="no-referrer"
                onClick={() => setIsZoomed(true)}
              />
            </div>

            {/* Detected OCR text badge inside image card */}
            <div className="p-4 border-t border-slate-100 bg-slate-50/80">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                Extracted Text On Sign:
              </span>
              <p className="text-xs font-mono text-slate-800 bg-white p-2.5 rounded-lg border border-slate-200 break-words">
                {data.detectedText || "Standard symbols / universal road markings."}
              </p>
            </div>
          </div>

          {/* Quick Language Switcher Pill Box */}
          <div className="bg-white rounded-xl border border-slate-200 p-3.5 shadow-xs flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-600">Explain in another language:</span>
            <div className="flex items-center gap-1.5">
              {(["English", "Hindi", "Hinglish"] as Language[]).map((l) => (
                <button
                  key={l}
                  onClick={() => onLanguageChange(l)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    language === l
                      ? "bg-indigo-600 text-white shadow-xs"
                      : "bg-slate-100 hover:bg-slate-200 text-slate-700"
                  }`}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: 4 Structured Output Sections (7 cols) */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          {/* SECTION 3: Simple Explanation (Prominently featured at the top for fast comprehension) */}
          <div className="bg-gradient-to-br from-indigo-50/90 via-white to-purple-50/40 rounded-2xl border-2 border-indigo-200 p-5 shadow-xs">
            <div className="flex items-center justify-between mb-2.5">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center shadow-xs">
                  <MessageCircle className="w-4 h-4" />
                </div>
                <h3 className="text-base font-bold text-indigo-950">
                  🗣️ Simple Explanation
                </h3>
              </div>
              <span className="text-[11px] font-medium text-indigo-600 bg-indigo-100/60 px-2 py-0.5 rounded-md border border-indigo-200/50">
                Plain Everyday Words
              </span>
            </div>
            <p className="text-base text-slate-900 font-medium leading-relaxed bg-white/80 p-3.5 rounded-xl border border-indigo-100/80">
              {data.simpleExplanation}
            </p>
          </div>

          {/* SECTION 4: Important Rules (Checklist format for restrictions, timings, penalties) */}
          <div className="bg-white rounded-2xl border border-amber-200 p-5 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-amber-500 text-white flex items-center justify-center shadow-xs">
                  <AlertTriangle className="w-4 h-4" />
                </div>
                <h3 className="text-base font-bold text-slate-900">
                  ⚠️ Important Rules &amp; Restrictions
                </h3>
              </div>
              <span className="text-[11px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                Key Guidelines
              </span>
            </div>

            <div className="flex flex-col gap-2">
              {data.importantRules.map((rule, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-2.5 p-2.5 rounded-xl bg-amber-50/50 border border-amber-100/80 text-xs sm:text-sm text-slate-800"
                >
                  <span className="w-5 h-5 rounded-full bg-amber-200 text-amber-900 font-bold text-xs flex items-center justify-center flex-shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <span className="flex-1 font-medium leading-relaxed">{rule}</span>
                </div>
              ))}
            </div>
          </div>

          {/* SECTION 2: Official Meaning */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-8 h-8 rounded-lg bg-slate-800 text-white flex items-center justify-center shadow-xs">
                <BookOpen className="w-4 h-4" />
              </div>
              <h3 className="text-base font-bold text-slate-900">
                📖 Meaning (Official / Technical Interpretation)
              </h3>
            </div>
            <p className="text-sm text-slate-700 leading-relaxed pl-10">
              {data.meaning}
            </p>
          </div>

          {/* SECTION 1: What I See */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shadow-xs border border-slate-200">
                <Search className="w-4 h-4 text-indigo-600" />
              </div>
              <h3 className="text-base font-bold text-slate-900">
                🔎 What I See (Objective Description)
              </h3>
            </div>
            <p className="text-sm text-slate-700 leading-relaxed pl-10">
              {data.whatISee}
            </p>
          </div>

          {/* BONUS INTERACTIVE FEATURE: Scenario / Question Checker */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <div className="flex items-center gap-2 mb-2">
              <HelpCircle className="w-5 h-5 text-indigo-600" />
              <h4 className="font-bold text-slate-900 text-sm">
                Ask a Specific Scenario Question
              </h4>
            </div>
            <p className="text-xs text-slate-500 mb-3">
              Unsure if you can park, turn, or enter right now? Ask your exact day, time, or situation:
            </p>

            {/* Quick question pills */}
            <div className="flex flex-wrap gap-1.5 mb-3">
              {getPresetQuestions().map((preset, i) => (
                <button
                  key={i}
                  onClick={() => {
                    setQuestion(preset);
                    handleAskQuestion(preset);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 border border-slate-200 text-slate-600 text-xs transition-colors"
                >
                  💡 {preset}
                </button>
              ))}
            </div>

            {/* Question Input Form */}
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAskQuestion()}
                placeholder="e.g., Can I park here at 2 PM on Tuesday with a permit?"
                className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 text-xs sm:text-sm text-slate-800 outline-none transition-all placeholder:text-slate-400"
              />
              <button
                onClick={() => handleAskQuestion()}
                disabled={isAnswering || !question.trim()}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors disabled:opacity-50"
              >
                {isAnswering ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" />
                    Ask
                  </>
                )}
              </button>
            </div>

            {/* Q&A Answer Box */}
            {qaAnswer && (
              <div className="mt-3 p-3.5 rounded-xl bg-indigo-50/80 border border-indigo-200 text-xs sm:text-sm text-indigo-950">
                <span className="font-bold block mb-1 text-indigo-900">SignSense Verdict:</span>
                <p className="leading-relaxed">{qaAnswer}</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Fullscreen Zoom Modal */}
      {isZoomed && (
        <div
          onClick={() => setIsZoomed(false)}
          className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4 cursor-zoom-out"
        >
          <div className="relative max-w-4xl max-h-[90vh] bg-slate-900 rounded-2xl overflow-hidden p-2 border border-slate-700">
            <img
              src={imageUrl}
              alt="Zoomed sign preview"
              className="max-h-[85vh] w-auto object-contain mx-auto rounded-lg"
              referrerPolicy="no-referrer"
            />
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-black/70 px-4 py-1.5 rounded-full text-white text-xs font-medium">
              Click anywhere to close
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
