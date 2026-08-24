import React, { useState, useRef } from "react";
import { Upload, Camera, Image as ImageIcon, Sparkles, X, ArrowRight, RefreshCw } from "lucide-react";
import { SampleSignPreset } from "../types";
import { SAMPLE_SIGNS } from "../data/sampleSigns";

interface ImageUploaderProps {
  onImageSelected: (base64Data: string, mimeType: string) => void;
  onOpenLiveCamera: () => void;
  currentImage: string | null;
  onClearImage: () => void;
  isLoading: boolean;
  onAnalyze: () => void;
}

export const ImageUploader: React.FC<ImageUploaderProps> = ({
  onImageSelected,
  onOpenLiveCamera,
  currentImage,
  onClearImage,
  isLoading,
  onAnalyze,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processFile = (file: File) => {
    if (!file.type.startsWith("image/")) {
      alert("Please upload a valid image file (JPG, PNG, WEBP, or SVG).");
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      if (result) {
        onImageSelected(result, file.type);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processFile(e.target.files[0]);
    }
  };

  return (
    <div className="w-full flex flex-col gap-4">
      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/svg+xml"
        className="hidden"
        onChange={handleFileChange}
      />

      {currentImage ? (
        /* Image Preview State */
        <div className="relative w-full rounded-2xl border border-slate-200 bg-white p-4 shadow-sm flex flex-col sm:flex-row items-center gap-4">
          <div className="relative w-full sm:w-48 h-48 rounded-xl bg-slate-950/5 border border-slate-200 overflow-hidden flex items-center justify-center">
            <img
              src={currentImage}
              alt="Selected sign"
              className="w-full h-full object-contain p-2"
              referrerPolicy="no-referrer"
            />
            <button
              onClick={onClearImage}
              disabled={isLoading}
              className="absolute top-2 right-2 p-1.5 rounded-full bg-slate-900/80 hover:bg-slate-900 text-white shadow-md transition-colors"
              title="Remove image"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 flex flex-col justify-between w-full h-full gap-4">
            <div>
              <div className="flex items-center gap-2 text-emerald-600 font-medium text-xs mb-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                Image Ready for Analysis
              </div>
              <h3 className="text-base font-semibold text-slate-800">
                Sign Image Loaded
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Gemini Vision is ready to extract text, determine official meanings, and formulate rules in simple everyday language.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                onClick={onAnalyze}
                disabled={isLoading}
                className="flex-1 sm:flex-initial flex items-center justify-center gap-2 py-2.5 px-6 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-[0.98] text-white font-medium text-sm shadow-md shadow-indigo-600/20 transition-all disabled:opacity-50"
              >
                {isLoading ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    Analyzing Sign...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 text-amber-300" />
                    Explain This Sign
                    <ArrowRight className="w-4 h-4 ml-0.5" />
                  </>
                )}
              </button>

              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={isLoading}
                className="py-2.5 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium transition-colors"
              >
                Change Image
              </button>

              <button
                onClick={onOpenLiveCamera}
                disabled={isLoading}
                className="py-2.5 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium flex items-center gap-1.5 transition-colors"
              >
                <Camera className="w-4 h-4 text-indigo-500" />
                Take Photo
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* Empty Upload Zone */
        <div
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          className={`relative w-full rounded-2xl border-2 border-dashed transition-all p-8 flex flex-col items-center justify-center text-center bg-white ${
            isDragging
              ? "border-indigo-500 bg-indigo-50/50 scale-[1.005]"
              : "border-slate-300 hover:border-indigo-400 hover:bg-slate-50/50"
          }`}
        >
          <div className="w-16 h-16 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 mb-4 shadow-sm">
            <Upload className="w-8 h-8" />
          </div>

          <h3 className="text-base font-bold text-slate-800 mb-1">
            Upload or snap any confusing sign or notice
          </h3>
          <p className="text-xs text-slate-500 max-w-md mb-6 leading-relaxed">
            Drag &amp; drop your image here, or select from your device. Works with parking signs, speed limits, transit maps, school zones, and building notices.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={() => fileInputRef.current?.click()}
              className="py-2.5 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-semibold flex items-center gap-2 shadow-xs transition-colors"
            >
              <ImageIcon className="w-4 h-4" />
              Upload Sign Photo
            </button>

            <button
              onClick={onOpenLiveCamera}
              className="py-2.5 px-5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-semibold flex items-center gap-2 shadow-xs transition-colors"
            >
              <Camera className="w-4 h-4 text-indigo-600" />
              Use Live Camera
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
