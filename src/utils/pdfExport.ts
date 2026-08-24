import { jsPDF } from "jspdf";
import { AnalysisData, HistoryItem, Language } from "../types";

/**
 * Helper to convert image URL to PNG data URL for jsPDF embedding
 */
export async function getBase64PngFromUrl(url: string, maxWidth = 300, maxHeight = 300): Promise<string | null> {
  if (!url) return null;
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        let width = img.naturalWidth || img.width || 300;
        let height = img.naturalHeight || img.height || 300;

        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(null);
          return;
        }

        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        const dataUrl = canvas.toDataURL("image/png", 0.95);
        resolve(dataUrl);
      } catch (err) {
        console.warn("Could not convert image for PDF:", err);
        resolve(null);
      }
    };
    img.onerror = () => {
      resolve(null);
    };
    img.src = url;
  });
}

/**
 * Generate safety and practical recommendations based on sign type and meaning
 */
export function generateRecommendations(data: AnalysisData): string[] {
  const recommendations: string[] = [];
  const lowerType = (data.signType || "").toLowerCase();
  const lowerMeaning = (data.meaning || "").toLowerCase();
  const lowerExplanation = (data.simpleExplanation || "").toLowerCase();

  if (lowerType.includes("park") || lowerMeaning.includes("park") || lowerExplanation.includes("park")) {
    recommendations.push("Verify posted parking hours, meter time limits, and street cleaning schedules before leaving your vehicle.");
    recommendations.push("Check colored curb markings (red, yellow, green, white) which supplement posted signs.");
  } else if (lowerType.includes("speed") || lowerMeaning.includes("speed") || lowerExplanation.includes("speed")) {
    recommendations.push("Reduce speed smoothly in advance of enforcement zones, especially near schools and residential areas.");
    recommendations.push("Always adjust driving speed for weather, wet pavement, and low-visibility conditions.");
  } else if (lowerType.includes("stop") || lowerType.includes("yield") || lowerMeaning.includes("stop") || lowerMeaning.includes("yield")) {
    recommendations.push("Come to a complete stop before the stop bar or pedestrian walkway.");
    recommendations.push("Scan in both directions for approaching vehicles, cyclists, and pedestrians before proceeding.");
  } else if (lowerType.includes("pedestrian") || lowerType.includes("school") || lowerType.includes("cross")) {
    recommendations.push("Maintain heightened vigilance for pedestrians who may cross unexpectedly.");
    recommendations.push("Strictly obey lower speed limits when school crossing lights or warning beacons are flashing.");
  } else {
    recommendations.push("Always cross-check posted sign restrictions with physical road surface lane markings.");
    recommendations.push("In case of temporary construction signs, temporary orange work-zone instructions take precedence.");
  }

  recommendations.push("When in doubt, prioritize safety, reduce vehicle speed, and avoid parking in unclear zones.");
  return recommendations;
}

/**
 * Download history items as a clean, professionally formatted PDF report
 */
export async function downloadHistoryPdf(items: HistoryItem[], reportTitle = "SignSense AI - Sign Analysis Report") {
  if (!items || items.length === 0) return;

  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = 210;
  const pageHeight = 297;
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;

  let cursorY = margin;

  // Pre-load all images
  const itemImages: (string | null)[] = await Promise.all(
    items.map((it) => getBase64PngFromUrl(it.imageUrl || it.thumbnail, 220, 220))
  );

  const drawPageHeader = (pageNum: number) => {
    // Header Banner
    doc.setFillColor(67, 56, 202); // Deep indigo
    doc.roundedRect(margin, cursorY, contentWidth, 22, 3, 3, "F");

    // Brand title
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.text("SignSense AI", margin + 6, cursorY + 9);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(224, 231, 255);
    doc.text("Road Sign & Notice Comprehension Report", margin + 6, cursorY + 16);

    // Generation timestamp & count
    const formattedDate = new Date().toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

    doc.setFontSize(7.5);
    doc.setTextColor(255, 255, 255);
    doc.text(`Generated: ${formattedDate}`, pageWidth - margin - 6, cursorY + 9, { align: "right" });
    doc.text(`Total Signs: ${items.length}`, pageWidth - margin - 6, cursorY + 16, { align: "right" });

    cursorY += 28;
  };

  const drawPageFooter = (pageNum: number) => {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(148, 163, 184);
    const footerText = "SignSense AI • Official Vision Analysis Report • Always verify on-site conditions & traffic instructions";
    doc.text(footerText, margin, pageHeight - 8);
    doc.text(`Page ${pageNum}`, pageWidth - margin, pageHeight - 8, { align: "right" });

    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.3);
    doc.line(margin, pageHeight - 12, pageWidth - margin, pageHeight - 12);
  };

  let currentPage = 1;
  drawPageHeader(currentPage);

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const imgData = itemImages[i];
    const data = item.fullData || {
      signType: item.signType,
      detectedText: "Standard sign symbols",
      confidence: item.confidence,
      meaning: item.simpleExplanation,
      simpleExplanation: item.simpleExplanation,
      importantRules: ["Follow official traffic signs and local driving laws."],
      rawText: "",
      whatISee: item.signType,
    };
    const recommendations = generateRecommendations(data);

    // Estimated height check for new page
    const estimatedCardHeight = 90;
    if (cursorY + estimatedCardHeight > pageHeight - 20) {
      drawPageFooter(currentPage);
      doc.addPage();
      currentPage++;
      cursorY = margin;
      drawPageHeader(currentPage);
    }

    const cardStartY = cursorY;

    // Top Card Header Banner
    doc.setFillColor(241, 245, 249);
    doc.rect(margin, cursorY, contentWidth, 12, "F");
    doc.setDrawColor(203, 213, 225);
    doc.rect(margin, cursorY, contentWidth, 12, "S");

    // Item Index & Sign Title
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(30, 41, 59);
    doc.text(`#${i + 1}. ${item.signType || "Road / Parking Sign"}`, margin + 4, cursorY + 8);

    // Confidence badge
    const conf = item.confidence || "High";
    let badgeBg: [number, number, number] = [209, 250, 229]; // emerald
    let badgeText: [number, number, number] = [6, 95, 70];
    if (conf.toLowerCase() === "medium") {
      badgeBg = [254, 243, 199]; // amber
      badgeText = [146, 64, 14];
    } else if (conf.toLowerCase() === "low") {
      badgeBg = [254, 226, 226]; // rose
      badgeText = [153, 27, 27];
    }

    doc.setFillColor(badgeBg[0], badgeBg[1], badgeBg[2]);
    const badgeW = 28;
    const badgeH = 6;
    const badgeX = pageWidth - margin - badgeW - 4;
    const badgeY = cursorY + 3;
    doc.roundedRect(badgeX, badgeY, badgeW, badgeH, 1.5, 1.5, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(badgeText[0], badgeText[1], badgeText[2]);
    doc.text(`${conf} Confidence`, badgeX + badgeW / 2, badgeY + 4.2, { align: "center" });

    cursorY += 16;

    // Layout: Left column image (if available), Right column text details
    const hasImage = Boolean(imgData);
    const imgWidth = hasImage ? 36 : 0;
    const textStartX = hasImage ? margin + imgWidth + 8 : margin + 4;
    const textWidth = hasImage ? contentWidth - imgWidth - 12 : contentWidth - 8;

    if (hasImage && imgData) {
      try {
        doc.setFillColor(255, 255, 255);
        doc.setDrawColor(226, 232, 240);
        doc.roundedRect(margin + 4, cursorY, imgWidth, imgWidth, 2, 2, "FD");
        doc.addImage(imgData, "PNG", margin + 6, cursorY + 2, imgWidth - 4, imgWidth - 4);
      } catch (err) {
        console.warn("Could not draw image in PDF:", err);
      }
    }

    let detailY = cursorY;

    // 1. Date & Detected Text
    const dateFormatted = new Date(item.timestamp).toLocaleString("en-US", {
      dateStyle: "medium",
      timeStyle: "short",
    });

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(`ANALYZED: ${dateFormatted.toUpperCase()} • LANGUAGE: ${item.language.toUpperCase()}`, textStartX, detailY + 2);
    detailY += 6;

    // OCR text
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(51, 65, 85);
    doc.text("Detected Text:", textStartX, detailY + 1);
    doc.setFont("courier", "bold");
    doc.setFontSize(8);
    doc.setTextColor(67, 56, 202);
    const textSnippet = data.detectedText ? `"${data.detectedText}"` : "Standard universal road graphic";
    doc.text(textSnippet, textStartX + 22, detailY + 1);
    detailY += 6;

    // 2. Simple Explanation Box
    doc.setFillColor(238, 242, 255);
    doc.setDrawColor(199, 210, 254);
    const explLines = doc.splitTextToSize(data.simpleExplanation || "No summary provided.", textWidth - 6);
    const explBoxH = Math.max(14, explLines.length * 3.8 + 6);
    doc.roundedRect(textStartX, detailY, textWidth, explBoxH, 1.5, 1.5, "FD");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(67, 56, 202);
    doc.text("SIMPLE EXPLANATION:", textStartX + 3, detailY + 4.5);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(30, 41, 59);
    doc.text(explLines, textStartX + 3, detailY + 9);
    detailY += explBoxH + 3.5;

    cursorY = Math.max(cursorY + (hasImage ? imgWidth + 4 : 0), detailY);

    // 3. Meaning / Technical Details
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(51, 65, 85);
    doc.text("Official Technical Meaning:", margin + 4, cursorY + 2);
    cursorY += 5;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.8);
    doc.setTextColor(71, 85, 105);
    const meaningLines = doc.splitTextToSize(data.meaning || data.whatISee || "Standard statutory road regulation.", contentWidth - 8);
    doc.text(meaningLines, margin + 4, cursorY);
    cursorY += meaningLines.length * 3.4 + 4;

    // 4. Important Rules
    if (data.importantRules && data.importantRules.length > 0) {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(180, 83, 9);
      doc.text("Important Rules & Guidelines:", margin + 4, cursorY);
      cursorY += 4.5;

      data.importantRules.forEach((rule, rIdx) => {
        doc.setFont("helvetica", "bold");
        doc.setFontSize(7.5);
        doc.setTextColor(217, 119, 6);
        doc.text(`[Rule ${rIdx + 1}]`, margin + 4, cursorY);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(7.8);
        doc.setTextColor(51, 65, 85);
        const ruleLines = doc.splitTextToSize(rule, contentWidth - 24);
        doc.text(ruleLines, margin + 20, cursorY);
        cursorY += ruleLines.length * 3.4 + 1.8;
      });
      cursorY += 2;
    }

    // 5. Recommendations
    if (recommendations && recommendations.length > 0) {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(79, 70, 229);
      doc.text("AI Safety Recommendations:", margin + 4, cursorY);
      cursorY += 4.5;

      recommendations.slice(0, 2).forEach((rec) => {
        doc.setFont("helvetica", "bold");
        doc.setFontSize(7.5);
        doc.setTextColor(79, 70, 229);
        doc.text("•", margin + 5, cursorY);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(7.8);
        doc.setTextColor(71, 85, 105);
        const recLines = doc.splitTextToSize(rec, contentWidth - 14);
        doc.text(recLines, margin + 9, cursorY);
        cursorY += recLines.length * 3.4 + 1.8;
      });
      cursorY += 2;
    }

    // Border surrounding the card
    const totalCardHeight = cursorY - cardStartY + 2;
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.4);
    doc.roundedRect(margin, cardStartY, contentWidth, totalCardHeight, 2, 2, "S");

    cursorY += 8;
  }

  drawPageFooter(currentPage);

  const filenameDate = new Date().toISOString().slice(0, 10);
  doc.save(`signsense_report_${filenameDate}.pdf`);
}

/**
 * Download a single sign analysis as a PDF
 */
export async function downloadSingleSignPdf(
  data: AnalysisData,
  imageUrl: string,
  language: Language,
  customTitle?: string
) {
  const item: HistoryItem = {
    id: "active-sign",
    timestamp: Date.now(),
    imageUrl,
    thumbnail: imageUrl,
    language,
    signType: data.signType,
    simpleExplanation: data.simpleExplanation,
    confidence: data.confidence,
    fullData: data,
  };

  await downloadHistoryPdf([item], customTitle || `SignSense AI - ${data.signType} Report`);
}
