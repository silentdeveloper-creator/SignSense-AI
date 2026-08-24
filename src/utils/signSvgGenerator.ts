import { CatalogRoadSign } from "../data/roadSignDatabase";

export function generateSignSvgDataUri(sign: CatalogRoadSign): string {
  const shape = sign.shape.toLowerCase();
  const name = sign.name.toUpperCase();

  let svgContent = "";

  if (shape.includes("octagon")) {
    // STOP Sign
    svgContent = `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300" width="300" height="300">
        <polygon points="88,10 212,10 300,98 300,222 212,310 88,310 0,222 0,98" fill="#DC2626" stroke="#FFFFFF" stroke-width="8" />
        <polygon points="90,16 210,16 294,100 294,220 210,304 90,304 6,220 6,100" fill="#DC2626" />
        <text x="150" y="175" fill="#FFFFFF" font-family="Arial, sans-serif" font-weight="900" font-size="70" text-anchor="middle" letter-spacing="2">STOP</text>
      </svg>
    `;
  } else if (shape.includes("inverted")) {
    // GIVE WAY / YIELD
    svgContent = `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300" width="300" height="300">
        <polygon points="150,280 15,30 285,30" fill="#FFFFFF" stroke="#DC2626" stroke-width="26" stroke-linejoin="round" />
        <text x="150" y="115" fill="#DC2626" font-family="Arial, sans-serif" font-weight="900" font-size="28" text-anchor="middle">GIVE</text>
        <text x="150" y="155" fill="#DC2626" font-family="Arial, sans-serif" font-weight="900" font-size="28" text-anchor="middle">WAY</text>
      </svg>
    `;
  } else if (shape.includes("triangle")) {
    // Cautionary Warning Triangle
    svgContent = `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300" width="300" height="300">
        <polygon points="150,20 285,260 15,260" fill="#FFFFFF" stroke="#DC2626" stroke-width="24" stroke-linejoin="round" />
        <circle cx="150" cy="140" r="28" fill="#1E293B" />
        <text x="150" y="225" fill="#1E293B" font-family="Arial, sans-serif" font-weight="bold" font-size="16" text-anchor="middle">${sign.name.slice(0, 16)}</text>
      </svg>
    `;
  } else {
    // Circular Prohibitory / Regulatory
    svgContent = `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300" width="300" height="300">
        <circle cx="150" cy="150" r="130" fill="#FFFFFF" stroke="#DC2626" stroke-width="24" />
        <line x1="60" y1="60" x2="240" y2="240" stroke="#DC2626" stroke-width="20" stroke-linecap="round" />
        <text x="150" y="160" fill="#0F172A" font-family="Arial, sans-serif" font-weight="900" font-size="34" text-anchor="middle">${sign.analysis.detectedText.slice(0, 8)}</text>
      </svg>
    `;
  }

  const encoded = encodeURIComponent(svgContent.trim().replace(/\s+/g, " "));
  return `data:image/svg+xml;utf8,${encoded}`;
}
