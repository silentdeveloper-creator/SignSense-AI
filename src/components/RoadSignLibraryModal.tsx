import React, { useState } from "react";
import {
  X,
  BookOpen,
  Search,
  ArrowRight,
} from "lucide-react";
import { ROAD_SIGN_DATABASE, CatalogRoadSign, getSignAnalysisByLanguage } from "../data/roadSignDatabase";
import { Language } from "../types";

interface RoadSignLibraryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectSign: (sign: CatalogRoadSign) => void;
  currentLanguage: Language;
}

export const RoadSignLibraryModal: React.FC<RoadSignLibraryModalProps> = ({
  isOpen,
  onClose,
  onSelectSign,
  currentLanguage,
}) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");

  if (!isOpen) return null;

  const categories = [
    "All",
    "Mandatory / Regulatory",
    "Cautionary / Warning",
    "Speed & Dimension Limits",
  ];

  const filteredSigns = ROAD_SIGN_DATABASE.filter((sign) => {
    const localized = getSignAnalysisByLanguage(sign, currentLanguage);
    const matchesCategory =
      selectedCategory === "All" || sign.category === selectedCategory;
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      sign.name.toLowerCase().includes(q) ||
      localized.simpleExplanation.toLowerCase().includes(q) ||
      localized.detectedText.toLowerCase().includes(q) ||
      sign.shape.toLowerCase().includes(q);
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="p-5 sm:p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-xs">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-slate-900">
                  Official Road Sign Reference Library
                </h2>
                <span className="text-[11px] font-semibold bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-full border border-indigo-100">
                  {currentLanguage}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Standard international road signs, traffic symbols &amp; safety regulations analyzed and stored
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filter & Search Bar */}
        <div className="p-4 sm:p-5 border-b border-slate-100 bg-white flex flex-col sm:flex-row gap-3 items-center justify-between">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search signs, rules, keywords..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 bg-slate-50/50 text-xs sm:text-sm text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500"
            />
          </div>

          <div className="flex flex-wrap gap-1.5 w-full sm:w-auto">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  selectedCategory === cat
                    ? "bg-indigo-600 text-white shadow-xs"
                    : "bg-slate-100 hover:bg-slate-200 text-slate-600"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Sign Grid */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50/50">
          {filteredSigns.map((sign) => {
            const localized = getSignAnalysisByLanguage(sign, currentLanguage);
            return (
              <div
                key={sign.id}
                className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs hover:border-indigo-300 hover:shadow-md transition-all flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-100">
                      {sign.category}
                    </span>
                    <span className="text-[11px] text-slate-400 font-medium">
                      {sign.shape}
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-slate-900 mb-1">
                    {sign.name}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                    {localized.simpleExplanation}
                  </p>
                </div>

                {/* Key Rules Snippet */}
                <div className="bg-amber-50/60 border border-amber-100/80 rounded-xl p-2.5">
                  <span className="text-[10px] font-bold text-amber-900 block mb-1 uppercase tracking-wider">
                    ⚠️ Key Rules:
                  </span>
                  <ul className="text-[11px] text-slate-700 space-y-0.5">
                    {localized.importantRules.slice(0, 2).map((rule, idx) => (
                      <li key={idx} className="line-clamp-1">
                        • {rule}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[11px] font-mono text-slate-500 truncate max-w-[150px]">
                    Text: {localized.detectedText}
                  </span>
                  <button
                    onClick={() => {
                      onSelectSign(sign);
                      onClose();
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-xs transition-colors"
                  >
                    <span>Inspect in App</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}

          {filteredSigns.length === 0 && (
            <div className="col-span-full text-center py-12">
              <p className="text-sm text-slate-500 font-medium">
                No signs match your search criteria.
              </p>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-slate-200 bg-white flex items-center justify-between text-xs text-slate-500">
          <span>{filteredSigns.length} road signs cataloged &amp; stored in dataset</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-medium"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
