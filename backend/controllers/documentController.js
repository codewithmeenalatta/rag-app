import Chunk from "../models/Chunk.js";
import { extractAndChunkPDF } from "../services/pdfService.js";
import { generateEmbedding } from "../services/embeddingService.js";
import {
  translateQuery,
  getNotFoundMessage,
  generateAnswer,
} from "../services/llmService.js";

export const uploadDocuments = async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: "Please upload at least one PDF file." });
    }

    let allChunks = [];
    const processedFiles = [];

    for (const file of req.files) {
      const chunks = await extractAndChunkPDF(file.buffer, file.originalname);
      allChunks = allChunks.concat(chunks);
      processedFiles.push(file.originalname);
    }

    const docsToInsert = [];
    for (const chunk of allChunks) {
      const embedding = await generateEmbedding(chunk.text);
      docsToInsert.push({
        text: chunk.text,
        source: chunk.source,
        page: chunk.page,
        embedding,
      });
    }

    await Chunk.insertMany(docsToInsert);

    res.status(200).json({
      message: "PDFs processed, embedded, and saved to MongoDB Atlas!",
      files_processed: processedFiles,
      total_chunks_stored: docsToInsert.length,
    });
  } catch (error) {
    console.error("Upload error:", error);
    res.status(500).json({ error: error.message || "Failed to process PDFs." });
  }
};

export const searchDocuments = async (req, res) => {
  try {
    const { question, topK = 4 } = req.body;

    if (!question || !question.trim()) {
      return res.status(400).json({ error: "Question is required." });
    }

    const { englishQuery } = await translateQuery(question);
    const queryVector = await generateEmbedding(englishQuery);

    const matches = await Chunk.aggregate([
      {
        $vectorSearch: {
          index: "vector_index",
          path: "embedding",
          queryVector,
          numCandidates: 50,
          limit: topK,
        },
      },
      {
        $project: {
          _id: 0,
          text: 1,
          source: 1,
          page: 1,
          score: { $meta: "vectorSearchScore" },
        },
      },
    ]);

    res.status(200).json({ question, englishQuery, matches });
  } catch (error) {
    console.error("Search error:", error);
    res.status(500).json({ error: error.message || "Search failed." });
  }
};

export const askQuestion = async (req, res) => {
  try {
    const { question, topK = 4 } = req.body;

    if (!question || !question.trim()) {
      return res.status(400).json({ error: "Question is required." });
    }

    const totalChunks = await Chunk.countDocuments();
    if (totalChunks === 0) {
      return res.status(400).json({
        error: "No documents uploaded yet. Please upload at least one PDF first.",
      });
    }

    // 1. Multilingual query ko English mein translate karo semantic search ke liye
    const { englishQuery, language } = await translateQuery(question);

    // 2. Translated English query se vector search karo
    const queryVector = await generateEmbedding(englishQuery);
    const matches = await Chunk.aggregate([
      {
        $vectorSearch: {
          index: "vector_index",
          path: "embedding",
          queryVector,
          numCandidates: 50,
          limit: topK,
        },
      },
      {
        $project: {
          _id: 0,
          text: 1,
          source: 1,
          page: 1,
          score: { $meta: "vectorSearchScore" },
        },
      },
    ]);

    // 3. Layer 1 Hallucination Check
    const MIN_SCORE = 0.58;
    const relevantMatches = matches.filter((m) => m.score >= MIN_SCORE);

    if (relevantMatches.length === 0) {
      return res.status(200).json({
        question,
        answer: getNotFoundMessage(language),
        sources: [],
      });
    }

    // 4. User ki original language mein grounded answer generate karo
    const { answer, isNotFound } = await generateAnswer(
      question,
      relevantMatches,
      language
    );

    const uniqueSourcesMap = new Map();
    if (!isNotFound) {
      for (const m of relevantMatches) {
        const key = `${m.source}-page-${m.page}`;
        if (!uniqueSourcesMap.has(key)) {
          uniqueSourcesMap.set(key, {
            source: m.source,
            page: m.page,
            score: Number(m.score.toFixed(3)),
          });
        }
      }
    }

    res.status(200).json({
      question,
      answer,
      sources: Array.from(uniqueSourcesMap.values()),
    });
  } catch (error) {
    console.error("Ask error:", error);
    res.status(500).json({ error: error.message || "Failed to generate answer." });
  }
};

export const getUploadedDocuments = async (req, res) => {
  try {
    const files = await Chunk.distinct("source");
    res.status(200).json({ documents: files });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch uploaded documents." });
  }
};

export const clearDocuments = async (req, res) => {
  try {
    await Chunk.deleteMany({});
    res.status(200).json({ message: "All stored documents cleared!" });
  } catch (error) {
    res.status(500).json({ error: "Failed to clear documents." });
  }
};