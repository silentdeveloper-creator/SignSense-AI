import React, { useState } from "react";
import {
  Compass,
  Languages,
  Trash2,
  Sparkles,
  Info,
  Clock,
  ChevronRight,
} from "lucide-react";
import { Language, SampleSignPreset } from "../types";
import { SAMPLE_SIGNS } from "../data/sampleSigns";

interface SidebarProps {
  language: Language;
  onLanguageChange: (lang: Language) => void;
  onSelectSample: (sample: SampleSignPreset) => void;
  onClearHistory: () => void;
  historyCount: number;
  onOpenLibrary?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  language,
  onLanguageChange,
  onSelectSample,
  onClearHistory,
  historyCount,
  onOpenLibrary,
}) => {
  const [showConfirmClear, setShowConfirmClear] = useState(false);

  const languages: { id: Language; label: string; sub: string }[] = [
    { id: "English", label: "English", sub: "Clear & simple everyday words" },
    { id: "Hindi", label: "हिंदी (Hindi)", sub: "सरल और आसान हिंदी में समझें" },
    { id: "Hinglish", label: "Hinglish", sub: "Mix of Hindi & English words" },
  ];

  return (
    <aside className="w-full lg:w-80 flex-shrink-0 flex flex-col gap-6 bg-white border-r border-slate-200 p-6">
      {/* Brand Header */}
      <div className="flex flex-col gap-2 pb-5 border-b border-slate-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-500 flex items-center justify-center text-white shadow-md shadow-indigo-500/20">
              <Compass className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 tracking-tight leading-tight">
                SignSense AI
              </h1>
              <span className="text-xs font-medium text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full border border-indigo-100">
                Gemini Vision Powered
              </span>
            </div>
          </div>
        </div>
        <p className="text-xs text-slate-600 mt-1 leading-relaxed">
          Instantly translates and decodes confusing parking rules, road signs, transit maps, and public warnings into everyday plain language.
        </p>
      </div>

      {/* Language Selector */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
            <Languages className="w-4 h-4 text-indigo-500" />
            Response Language
          </label>
        </div>

        <div className="flex flex-col gap-2">
          {languages.map((lang) => {
            const isSelected = language === lang.id;
            return (
              <button
                key={lang.id}
                onClick={() => onLanguageChange(lang.id)}
                className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-sm transition-all flex items-center justify-between ${
                  isSelected
                    ? "border-indigo-600 bg-indigo-50/80 text-indigo-950 font-medium shadow-xs"
                    : "border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-700 bg-white"
                }`}
              >
                <div>
                  <div className="font-semibold text-xs sm:text-sm">{lang.label}</div>
                  <div className="text-[11px] text-slate-500">{lang.sub}</div>
                </div>
                <div
                  className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                    isSelected
                      ? "border-indigo-600 bg-indigo-600 text-white"
                      : "border-slate-300"
                  }`}
                >
                  {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Preset Sample Signs Gallery */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-amber-500" />
            Test With Sample Signs
          </span>
          {onOpenLibrary && (
            <button
              onClick={onOpenLibrary}
              className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 hover:underline"
            >
              Browse All
            </button>
          )}
        </div>

        <div className="flex flex-col gap-2">
          {SAMPLE_SIGNS.map((sample) => (
            <button
              key={sample.id}
              onClick={() => onSelectSample(sample)}
              className="group w-full text-left p-2.5 rounded-xl border border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/40 bg-white transition-all flex items-center gap-3"
            >
              <div className="w-12 h-12 rounded-lg bg-slate-100 border border-slate-200 overflow-hidden flex-shrink-0 flex items-center justify-center p-1">
                <img
                  src={sample.imageUrl}
                  alt={sample.title}
                  className="w-full h-full object-cover rounded-md"
                  referrerPolicy="no-referrer"
                />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-semibold text-slate-800 truncate group-hover:text-indigo-600">
                    {sample.title}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 truncate mt-0.5">{sample.category}</p>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 transition-transform group-hover:translate-x-0.5" />
            </button>
          ))}
        </div>

        {onOpenLibrary && (
          <button
            onClick={onOpenLibrary}
            className="w-full py-2.5 px-3 rounded-xl border border-indigo-200 bg-indigo-50/50 hover:bg-indigo-100/70 text-indigo-700 text-xs font-semibold flex items-center justify-center gap-2 transition-colors shadow-xs"
          >
            <Compass className="w-4 h-4" />
            <span>Open Road Sign Encyclopedia</span>
          </button>
        )}
      </div>

      {/* Session History & Action */}
      <div className="mt-auto pt-5 border-t border-slate-200 flex flex-col gap-3">
        <div className="flex items-center justify-between text-xs text-slate-600">
          <span className="flex items-center gap-1.5 font-medium">
            <Clock className="w-4 h-4 text-slate-400" />
            Analysis History
          </span>
          <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded-full font-mono text-[11px] font-semibold border border-slate-200/80">
            {historyCount} {historyCount === 1 ? "item" : "items"}
          </span>
        </div>

        {showConfirmClear ? (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex flex-col gap-2 text-xs">
            <p className="text-rose-800 font-medium">Clear all saved sign analyses?</p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  onClearHistory();
                  setShowConfirmClear(false);
                }}
                className="flex-1 py-1.5 px-2 bg-rose-600 text-white rounded-lg font-medium hover:bg-rose-700 transition-colors"
              >
                Yes, Clear
              </button>
              <button
                onClick={() => setShowConfirmClear(false)}
                className="py-1.5 px-3 bg-white text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => setShowConfirmClear(true)}
            disabled={historyCount === 0}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl border border-slate-200 hover:border-rose-300 hover:bg-rose-50 text-slate-600 hover:text-rose-700 text-xs font-medium transition-colors disabled:opacity-40 disabled:pointer-events-none"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear History
          </button>
        )}

        {/* Safety Note */}
        <div className="mt-2 p-3 bg-slate-50 border border-slate-200/80 rounded-xl text-[11px] text-slate-500 leading-relaxed flex items-start gap-2">
          <Info className="w-4 h-4 text-slate-400 flex-shrink-0 mt-0.5" />
          <span>
            Always verify physical road markings, on-duty traffic officers, and temporary construction notices on site.
          </span>
        </div>
      </div>
    </aside>
  );
};
