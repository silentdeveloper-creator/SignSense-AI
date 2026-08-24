// Browser speech synthesis helper for reading explanations aloud
export function speakText(text: string, language: string, onEnd?: () => void): () => void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    console.warn("Web Speech API is not supported in this browser.");
    if (onEnd) onEnd();
    return () => {};
  }

  window.speechSynthesis.cancel();

  // Strip emojis and excessive symbols for cleaner speech
  const cleanText = text
    .replace(/[🔎📖🗣️⚠️📊💡🛡️🧹🚆🚗⚡]/g, "")
    .replace(/\*\*/g, "")
    .replace(/\*/g, "")
    .trim();

  const utterance = new SpeechSynthesisUtterance(cleanText);
  utterance.rate = 0.95;
  utterance.pitch = 1.0;

  // Language mapping
  if (language === "Hindi") {
    utterance.lang = "hi-IN";
  } else if (language === "Hinglish") {
    utterance.lang = "hi-IN";
  } else {
    utterance.lang = "en-US";
  }

  // Pick suitable voice if available
  const voices = window.speechSynthesis.getVoices();
  if (voices.length > 0) {
    if (language === "Hindi" || language === "Hinglish") {
      const hiVoice = voices.find((v) => v.lang.startsWith("hi") || v.name.toLowerCase().includes("india"));
      if (hiVoice) utterance.voice = hiVoice;
    } else {
      const enVoice = voices.find((v) => v.lang.startsWith("en-US") || v.lang.startsWith("en-GB"));
      if (enVoice) utterance.voice = enVoice;
    }
  }

  if (onEnd) {
    utterance.onend = onEnd;
    utterance.onerror = onEnd;
  }

  window.speechSynthesis.speak(utterance);

  return () => {
    window.speechSynthesis.cancel();
  };
}

export function stopSpeech() {
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}
