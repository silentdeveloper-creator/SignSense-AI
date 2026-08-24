import React, { useState } from "react";
import {
  History,
  Trash2,
  ExternalLink,
  Search,
  Download,
  ShieldCheck,
  Shield,
  ShieldAlert,
  FileText,
  Loader2,
  CheckCircle2,
} from "lucide-react";
import { HistoryItem } from "../types";
import { downloadHistoryPdf, downloadSingleSignPdf } from "../utils/pdfExport";

interface HistorySectionProps {
  history: HistoryItem[];
  onSelectHistoryItem: (item: HistoryItem) => void;
  onDeleteItem: (id: string) => void;
  onClearAll: () => void;
}

export const HistorySection: React.FC<HistorySectionProps> = ({
  history,
  onSelectHistoryItem,
  onDeleteItem,
  onClearAll,
}) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [isExporting, setIsExporting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  if (history.length === 0) {
    return (
      <div className="w-full bg-white rounded-2xl border border-slate-200 p-8 text-center">
        <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 mx-auto mb-3">
          <History className="w-6 h-6" />
        </div>
        <h3 className="text-sm font-semibold text-slate-800">No Sign Analyses Yet</h3>
        <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
          When you analyze parking notices, road signs, or transit directions, they will appear here for quick reference and PDF download.
        </p>
      </div>
    );
  }

  const filteredHistory = history.filter((item) => {
    const q = searchTerm.toLowerCase();
    return (
      item.signType.toLowerCase().includes(q) ||
      item.simpleExplanation.toLowerCase().includes(q) ||
      item.language.toLowerCase().includes(q)
    );
  });

  const handleDownloadPdf = async () => {
    const targetItems = filteredHistory.length > 0 ? filteredHistory : history;
    try {
      setIsExporting(true);
      await downloadHistoryPdf(targetItems);
      setFeedback("PDF downloaded successfully!");
      setTimeout(() => setFeedback(null), 3500);
    } catch (err) {
      console.error("PDF download error:", err);
      setFeedback("Failed to download PDF. Please try again.");
      setTimeout(() => setFeedback(null), 3500);
    } finally {
      setIsExporting(false);
    }
  };

  const handleSinglePdf = async (e: React.MouseEvent, item: HistoryItem) => {
    e.stopPropagation();
    try {
      await downloadSingleSignPdf(
        item.fullData,
        item.imageUrl,
        item.language,
        `SignSense - ${item.signType} Report`
      );
    } catch (err) {
      console.error("Single PDF export error:", err);
    }
  };

  const getConfidencePill = (conf: string) => {
    switch (conf.toLowerCase()) {
      case "high":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <ShieldCheck className="w-3 h-3 text-emerald-600" />
            High
          </span>
        );
      case "medium":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
            <Shield className="w-3 h-3 text-amber-600" />
            Med
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
            <ShieldAlert className="w-3 h-3 text-rose-600" />
            Low
          </span>
        );
    }
  };

  return (
    <div className="w-full bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-col gap-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <History className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">Analysis History</h3>
            <p className="text-xs text-slate-500">
              {history.length} saved {history.length === 1 ? "sign" : "signs"} from your current session
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {feedback && (
            <div className="flex items-center gap-1 text-xs text-emerald-700 font-medium bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>{feedback}</span>
            </div>
          )}

          {/* Download PDF button (replacing Export JSON) */}
          <button
            onClick={handleDownloadPdf}
            disabled={isExporting}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-[0.98] text-white text-xs font-bold shadow-xs transition-all disabled:opacity-75"
            title="Download complete history as formatted PDF report"
          >
            {isExporting ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />
                <span>Generating PDF...</span>
              </>
            ) : (
              <>
                <FileText className="w-3.5 h-3.5 text-indigo-200" />
                <span>Download PDF</span>
              </>
            )}
          </button>

          {/* Clear All button */}
          <button
            onClick={onClearAll}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 hover:border-rose-300 hover:bg-rose-50 text-slate-600 hover:text-rose-700 text-xs font-semibold transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear All</span>
          </button>
        </div>
      </div>

      {/* Filter / Search input */}
      <div className="relative w-full">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search through previous signs by type, language, or explanation..."
          className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 bg-slate-50/50 text-xs sm:text-sm text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none transition-all"
        />
      </div>

      {/* History Items Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {filteredHistory.map((item) => {
          const formattedDate = new Date(item.timestamp).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          });

          return (
            <div
              key={item.id}
              className="p-3.5 rounded-xl border border-slate-200 hover:border-indigo-300 bg-white transition-all flex flex-col justify-between gap-3 shadow-2xs"
            >
              <div className="flex items-start gap-3">
                {/* Thumbnail */}
                <div
                  onClick={() => onSelectHistoryItem(item)}
                  className="w-16 h-16 rounded-lg bg-slate-100 border border-slate-200 overflow-hidden flex-shrink-0 flex items-center justify-center p-1 cursor-pointer hover:opacity-90"
                >
                  <img
                    src={item.thumbnail || item.imageUrl}
                    alt={item.signType}
                    className="w-full h-full object-contain rounded"
                    referrerPolicy="no-referrer"
                  />
                </div>

                {/* Details */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <span className="text-xs font-bold text-slate-900 truncate">
                      {item.signType}
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono flex-shrink-0">
                      {formattedDate}
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed mb-2">
                    {item.simpleExplanation}
                  </p>

                  <div className="flex items-center gap-1.5 flex-wrap">
                    {getConfidencePill(item.confidence)}
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                      {item.language}
                    </span>
                  </div>
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => onSelectHistoryItem(item)}
                    className="text-indigo-600 hover:text-indigo-800 font-semibold flex items-center gap-1"
                  >
                    <span>Load into Viewer</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>

                  <button
                    onClick={(e) => handleSinglePdf(e, item)}
                    className="text-slate-600 hover:text-indigo-600 font-medium flex items-center gap-1 pl-2 border-l border-slate-200"
                    title="Download sign PDF report"
                  >
                    <FileText className="w-3 h-3 text-indigo-500" />
                    <span>PDF</span>
                  </button>
                </div>

                <button
                  onClick={() => onDeleteItem(item.id)}
                  className="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                  title="Delete this record"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
