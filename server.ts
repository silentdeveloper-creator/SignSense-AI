import express from "express";
import path from "path";
import fs from "fs";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const app = express();
const PORT = 3000;

// Middleware for parsing JSON with large image payloads (up to 25MB)
app.use(express.json({ limit: "25mb" }));
app.use(express.urlencoded({ extended: true, limit: "25mb" }));

// Helper to resolve any incoming image (Base64 data URI, raw base64, local asset file path, or remote URL)
async function resolveImageToData(
  input: string,
  fallbackMime = "image/jpeg"
): Promise<{ base64Data: string; mimeType: string }> {
  if (!input) {
    throw new Error("No image data provided");
  }

  // 1. If it's a data URI (e.g., data:image/jpeg;base64,... or data:image/svg+xml;...)
  if (input.startsWith("data:")) {
    const match = input.match(/^data:([^;,]+)(?:;charset=[^;,]+)?(;base64)?,(.*)$/s);
    if (match) {
      const detectedMime = match[1] || fallbackMime;
      const isBase64 = !!match[2];
      const rawData = match[3];

      if (isBase64) {
        return { base64Data: rawData, mimeType: detectedMime };
      } else {
        // Encoded SVG or text URI
        const decoded = decodeURIComponent(rawData);
        const b64 = Buffer.from(decoded, "utf-8").toString("base64");
        return { base64Data: b64, mimeType: detectedMime };
      }
    }
  }

  // 2. If it's an HTTP/HTTPS URL
  if (input.startsWith("http://") || input.startsWith("https://")) {
    const response = await fetch(input);
    if (!response.ok) {
      throw new Error(`Failed to fetch image from URL: ${response.statusText}`);
    }
    const contentType = response.headers.get("content-type") || fallbackMime;
    const arrayBuf = await response.arrayBuffer();
    const b64 = Buffer.from(arrayBuf).toString("base64");
    return { base64Data: b64, mimeType: contentType };
  }

  // 3. If it's a local file path (e.g. /src/assets/images/..., src/assets/images/...)
  const cleanPath = input.replace(/^[/\\]+/, "");
  const candidates = [
    path.resolve(process.cwd(), cleanPath),
    path.resolve(process.cwd(), "src", cleanPath),
    path.resolve(process.cwd(), "dist", cleanPath),
  ];

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      const fileBuffer = await fs.promises.readFile(candidate);
      const ext = path.extname(candidate).toLowerCase();
      let mime = fallbackMime;
      if (ext === ".jpg" || ext === ".jpeg") mime = "image/jpeg";
      else if (ext === ".png") mime = "image/png";
      else if (ext === ".webp") mime = "image/webp";
      else if (ext === ".svg") mime = "image/svg+xml";

      return {
        base64Data: fileBuffer.toString("base64"),
        mimeType: mime,
      };
    }
  }

  // 4. Fallback: treat as raw base64 string (remove whitespace/newlines)
  const sanitized = input.replace(/\s/g, "");
  return { base64Data: sanitized, mimeType: fallbackMime };
}

// Lazy initializer for Gemini client
let genAIClient: GoogleGenAI | null = null;
function getGenAI(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured in the environment.");
  }
  if (!genAIClient) {
    genAIClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return genAIClient;
}

// Helper to run generateContent with automatic retry and model fallback
const MODEL_CANDIDATES = [
  "gemini-3.7-flash",
  "gemini-flash-latest",
  "gemini-3.1-flash-lite",
];

async function generateContentWithFallback(ai: GoogleGenAI, contents: any): Promise<string> {
  let lastError: any = null;

  for (const model of MODEL_CANDIDATES) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents,
      });
      if (response.text) {
        return response.text;
      }
    } catch (err: any) {
      lastError = err;
      const errMsg = err?.message || "";
      const isTransient =
        errMsg.includes("503") ||
        errMsg.includes("high demand") ||
        errMsg.includes("UNAVAILABLE") ||
        errMsg.includes("429") ||
        errMsg.includes("RESOURCE_EXHAUSTED");

      if (isTransient) {
        console.warn(`Transient ${model} busy/unavailable. Switching immediately to next fallback model...`);
        continue;
      } else {
        // If not a transient load issue, log and continue to check next model
        console.warn(`Model ${model} returned error: ${errMsg}. Trying alternative model...`);
        continue;
      }
    }
  }

  throw lastError || new Error("Gemini service is temporarily busy. Please try again in a moment.");
}

// Helper to parse Gemini's markdown response into structured fields
function parseAnalysisResponse(rawText: string) {
  let whatISee = "";
  let meaning = "";
  let simpleExplanation = "";
  let importantRules: string[] = [];
  let signType = "General Sign / Notice";
  let detectedText = "";
  let confidence: "High" | "Medium" | "Low" = "High";

  try {
    // 1. Primary extraction via Emoji anchors (works seamlessly across English, Hindi, Hinglish)
    const whatISeeMatch = rawText.match(/🔎[^\r\n]*[\r\n]+([\s\S]*?)(?=(?:📖|🗣️|⚠️|📊|---|$))/i);
    if (whatISeeMatch) whatISee = whatISeeMatch[1].trim();

    const meaningMatch = rawText.match(/📖[^\r\n]*[\r\n]+([\s\S]*?)(?=(?:🗣️|⚠️|📊|---|$))/i);
    if (meaningMatch) meaning = meaningMatch[1].trim();

    const simpleMatch = rawText.match(/🗣️[^\r\n]*[\r\n]+([\s\S]*?)(?=(?:⚠️|📊|---|$))/i);
    if (simpleMatch) simpleExplanation = simpleMatch[1].trim();

    const rulesMatch = rawText.match(/⚠️[^\r\n]*[\r\n]+([\s\S]*?)(?=(?:📊|---|$))/i);
    if (rulesMatch) {
      const rawRules = rulesMatch[1].trim();
      importantRules = rawRules
        .split("\n")
        .map((line) => line.replace(/^[\*\-\•\d+\.]\s*/, "").trim())
        .filter((line) => line.length > 0 && !line.startsWith("Important Rules") && !line.startsWith("महत्वपूर्ण"));
    }

    // 2. Fallback section extraction via keywords if emojis were omitted
    if (!whatISee) {
      const fallbackWhat = rawText.match(/(?:What I See|क्या दिख रहा है|दिखने वाला विवरण)[:\s*#]*([\s\S]*?)(?=(?:Meaning|अर्थ|Simple Explanation|सरल व्याख्या|Important Rules|नियम|Detection Summary|---|$))/i);
      if (fallbackWhat) whatISee = fallbackWhat[1].trim();
    }
    if (!meaning) {
      const fallbackMeaning = rawText.match(/(?:Meaning|अर्थ|मतलब)[:\s*#]*([\s\S]*?)(?=(?:Simple Explanation|सरल व्याख्या|Important Rules|नियम|Detection Summary|---|$))/i);
      if (fallbackMeaning) meaning = fallbackMeaning[1].trim();
    }
    if (!simpleExplanation) {
      const fallbackSimple = rawText.match(/(?:Simple Explanation|सरल व्याख्या|आसान भाषा में अर्थ)[:\s*#]*([\s\S]*?)(?=(?:Important Rules|महत्वपूर्ण नियम|Detection Summary|---|$))/i);
      if (fallbackSimple) simpleExplanation = fallbackSimple[1].trim();
    }
    if (importantRules.length === 0) {
      const fallbackRules = rawText.match(/(?:Important Rules|महत्वपूर्ण नियम|मुख्य नियम)[:\s*#]*([\s\S]*?)(?=(?:Detection Summary|पहचान सारांश|---|$))/i);
      if (fallbackRules) {
        importantRules = fallbackRules[1]
          .split("\n")
          .map((line) => line.replace(/^[\*\-\•\d+\.]\s*/, "").trim())
          .filter((line) => line.length > 0);
      }
    }

    // 3. Extract Summary fields (Sign Type, Detected Text, AI Confidence)
    const typeMatch = rawText.match(/(?:Sign Type|Sign type|संकेत प्रकार|Type)[:\s*#]*([^\n\r]+)/i);
    if (typeMatch) signType = typeMatch[1].replace(/^[\*\-\•]/, "").trim();

    const textMatch = rawText.match(/(?:Detected Text|Detected text|पहचाना गया टेक्स्ट|Text)[:\s*#]*([^\n\r]+)/i);
    if (textMatch) detectedText = textMatch[1].replace(/^[\*\-\•]/, "").trim();

    const confMatch = rawText.match(/(?:AI Confidence|Confidence|विश्वास|कॉन्फिडेंस)[:\s*#]*([^\n\r]+)/i);
    if (confMatch) {
      const c = confMatch[1].toLowerCase();
      if (c.includes("low") || c.includes("कम") || c.includes("धीमा")) confidence = "Low";
      else if (c.includes("med") || c.includes("मध्यम")) confidence = "Medium";
      else confidence = "High";
    }
  } catch (err) {
    console.error("Error parsing sections:", err);
  }

  // Ensure clean, populated fallback fields
  if (!whatISee && !meaning && !simpleExplanation) {
    simpleExplanation = rawText.slice(0, 300);
  }

  return {
    rawText,
    whatISee: whatISee || "Sign details visually analyzed from the image.",
    meaning: meaning || "Official regulatory interpretation based on traffic rules.",
    simpleExplanation: simpleExplanation || "Clear guidance provided based on the road sign or notice.",
    importantRules: importantRules.length > 0 ? importantRules : ["Always follow posted local traffic regulations and speed limits."],
    signType,
    detectedText: detectedText || "Standard symbols / universal road markings.",
    confidence,
  };
}

// Health check endpoint
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// Main Sign Analysis API Endpoint
app.post("/api/analyze-sign", async (req, res) => {
  try {
    const { imageBase64, mimeType = "image/jpeg", language = "English" } = req.body;

    if (!imageBase64) {
      return res.status(400).json({ error: "Missing image data. Please provide an image to analyze." });
    }

    const { base64Data, mimeType: resolvedMime } = await resolveImageToData(imageBase64, mimeType);

    const promptText = `You are SignSense AI, an expert assistant that helps people understand confusing signs, parking notices, road signs, public transport maps, and public notices by explaining them in simple, everyday language.

Analyze the image carefully and respond in the following structured format.

Target Language: ${language}
- If "Hindi": Write all explanations, meanings, and rules in clear, natural Hindi (हिंदी भाषा - Devanagari script).
- If "Hinglish": Write in conversational Hinglish (Hindi words written in English/Latin script, easy for Indian urban users to read, e.g. "Aap yahan 30 minutes se zyada gaadi park nahi kar sakte").
- If "English": Write in plain, friendly, everyday English.

Structure your response using these exact section headers:

🔎 What I See
(Describe the sign/image objectively in ${language} — type of sign, visible text, symbols, colors, numbers, arrows, icons etc.)

📖 Meaning
(Explain the literal/official meaning of the sign as written in ${language}.)

🗣️ Simple Explanation
(Rewrite the meaning in simple, everyday language in ${language}. Max 2-3 sentences.)

⚠️ Important Rules
(List key restrictions, warnings, timings, penalties, or actions in ${language}. Use bullet points starting with - )

📊 Detection Summary
- Sign Type: (e.g. Parking Restriction / Regulatory Sign / Cautionary Road Warning / Transit Notice)
- Detected Text: (exact text found in the image, or visual symbols)
- AI Confidence: (High / Medium / Low)

Rules:
1. If the image is unclear, blurry, or not a sign/notice, state so in "What I See" and give your best guess with Confidence: Low.
2. Keep "Simple Explanation" under 3 clear sentences.
3. If the sign includes numbers (time limits, fines, speed limits), highlight them in "Important Rules".`;

    const ai = getGenAI();

    const imagePart = {
      inlineData: {
        mimeType: resolvedMime || "image/jpeg",
        data: base64Data,
      },
    };

    const textPart = {
      text: promptText,
    };

    const rawResult = await generateContentWithFallback(ai, {
      parts: [imagePart, textPart],
    });

    const parsedData = parseAnalysisResponse(rawResult);

    res.json({
      success: true,
      data: parsedData,
      language,
    });
  } catch (error: any) {
    console.error("Error analyzing sign:", error);
    res.status(500).json({
      error: error.message || "Failed to analyze sign image with Gemini Vision.",
    });
  }
});

// Clarification / Follow-up Q&A Endpoint for specific scenarios (e.g., "Can I park here at 2 PM on Sunday?")
app.post("/api/ask-question", async (req, res) => {
  try {
    const { imageBase64, mimeType = "image/jpeg", question, language = "English", signContext } = req.body;

    if (!question) {
      return res.status(400).json({ error: "Please enter a question." });
    }

    const ai = getGenAI();
    const parts: any[] = [];

    if (imageBase64) {
      const { base64Data, mimeType: resolvedMime } = await resolveImageToData(imageBase64, mimeType);
      parts.push({
        inlineData: {
          mimeType: resolvedMime || "image/jpeg",
          data: base64Data,
        },
      });
    }

    const prompt = `You are SignSense AI. The user is asking a specific follow-up question regarding a sign/notice they provided.
Context of previously detected sign: ${signContext || "See attached sign image"}
User's specific situation or question: "${question}"
Target Language: ${language}

Provide a direct, crystal-clear, high-safety answer in 2-4 sentences:
1. Give a definitive YES / NO / CONDITIONAL verdict right at the start.
2. Explain the exact time/condition rule that applies.
3. Mention any relevant fines, towing risk, or specific exceptions.`;

    parts.push({ text: prompt });

    const answerText = await generateContentWithFallback(ai, { parts });

    res.json({
      success: true,
      answer: answerText || "Could not determine exact rule for this question.",
    });
  } catch (error: any) {
    console.error("Error answering question:", error);
    res.status(500).json({
      error: error.message || "Failed to answer follow-up question.",
    });
  }
});

// Setup Vite development middleware or static production serving
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`SignSense AI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
