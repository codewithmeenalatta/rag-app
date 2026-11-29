import { PDFParse } from "pdf-parse";

/**
 * Text ko chote tukdon (chunks) mein todta hai with overlap
 */
export const chunkText = (text, chunkSize = 800, overlap = 150) => {
  const chunks = [];
  let start = 0;

  while (start < text.length) {
    const end = start + chunkSize;
    const chunk = text.slice(start, end).trim();
    if (chunk.length > 0) {
      chunks.push(chunk);
    }
    start += chunkSize - overlap;
  }

  return chunks;
};

/**
 * PDF ko page-by-page read karta hai aur har chunk ke saath
 * filename (source) aur page number attach karta hai
 */
export const extractAndChunkPDF = async (fileBuffer, fileName) => {
  const parser = new PDFParse({ data: fileBuffer });

  try {
    const result = await parser.getText();
    const allChunks = [];

    // Agar v2 pages array return kare (har page ka alag text + page number)
    if (result.pages && result.pages.length > 0) {
      for (const page of result.pages) {
        const pageText = (page.text || "").trim();
        if (!pageText) continue;

        const textChunks = chunkText(pageText);
        for (const chunk of textChunks) {
          allChunks.push({
            text: chunk,
            source: fileName,
            page: page.num || 1,
          });
        }
      }
    } else if (result.text) {
      // Fallback agar sirf combined text mile
      const textChunks = chunkText(result.text.trim());
      for (const chunk of textChunks) {
        allChunks.push({
          text: chunk,
          source: fileName,
          page: 1,
        });
      }
    }

    return allChunks;
  } finally {
    await parser.destroy();
  }
};