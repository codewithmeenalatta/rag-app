import Groq from "groq-sdk";

const MODEL = "openai/gpt-oss-120b";

/**
 * Step 1: Translates the user's question into an English search query
 * and detects the original language/script (english | hinglish | hindi)
 */
export const translateQuery = async (question) => {
  const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

  const completion = await groq.chat.completions.create({
    model: MODEL,
    messages: [
      {
        role: "system",
        content: `You are a query translator for a search engine.
Given a user question in any language (English, Hindi, Hinglish, etc.), return ONLY valid JSON with two keys:
- "englishQuery": clear, concise English translation of the question for semantic search (if already English, return as-is).
- "language": strictly one of:
  - "english" (standard English)
  - "hinglish" (Hindi written in English/Latin letters, e.g. "company ki policy kya hai")
  - "hindi" (Hindi written in Devanagari script, e.g. "कंपनी की पॉलिसी क्या है")
Return ONLY raw JSON, no markdown or extra text.`,
      },
      { role: "user", content: question },
    ],
    temperature: 0,
    max_tokens: 512,
    response_format: { type: "json_object" },
  });

  const raw = completion.choices[0]?.message?.content?.trim() || "";
  try {
    const cleaned = raw.replace(/```json|```/g, "").trim();
    const parsed = JSON.parse(cleaned);
    return {
      englishQuery: parsed.englishQuery || question,
      language: parsed.language || "english",
    };
  } catch {
    return { englishQuery: question, language: "english" };
  }
};

/**
 * Layer 1 Refusal message in the user's detected language
 */
export const getNotFoundMessage = (language) => {
  if (language === "hinglish") {
    return "Mujhe uploaded documents mein is sawal ka jawab nahi mila.";
  }
  if (language === "hindi") {
    return "मुझे अपलोड किए गए दस्तावेज़ों में इस प्रश्न का उत्तर नहीं मिला।";
  }
  return "I could not find the answer to this question in the uploaded documents.";
};

/**
 * Step 2: Generates a grounded answer in the user's original language
 */
export const generateAnswer = async (originalQuestion, matches, language) => {
  const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

  const contextText = matches
    .map(
      (chunk, index) =>
        `[Excerpt ${index + 1} | Document: ${chunk.source} | Page: ${chunk.page}]\n${chunk.text}`
    )
    .join("\n\n---\n\n");

  const systemPrompt = `You are a strict Multilingual Document Intelligence Assistant.
Your job is to answer the user's question ONLY using the provided context excerpts from uploaded PDF documents.

STRICT RULES:
1. Use ONLY the facts explicitly stated in the provided context. Do NOT use any outside knowledge or assumptions.
2. LANGUAGE MATCHING: Always reply in the EXACT same language and script as the user's question (Detected: ${language}).
   - If detected language is "hinglish", reply ONLY in natural Hinglish using English/Latin letters (NEVER use Devanagari script).
   - If detected language is "hindi", reply in Hindi using Devanagari script.
   - If detected language is "english", reply in English.
3. If the context does not contain enough information to answer the question, start your response with [NOT_FOUND] followed by a polite refusal in the user's language.
   Example (Hinglish): "[NOT_FOUND] Mujhe uploaded documents mein is sawal ka jawab nahi mila."
   Example (English): "[NOT_FOUND] I could not find the answer to this question in the uploaded documents."
4. Keep your answer clear, accurate, and concise. Write in plain text ONLY — do NOT use Markdown formatting (no **bold** or *italics*) and do NOT include inline 【Excerpt】 or [Excerpt] tags, as source citations are displayed separately below the answer.`;

  const userPrompt = `Context:\n${contextText}\n\nUser Question: ${originalQuestion}\n\nAnswer:`;

  const completion = await groq.chat.completions.create({
    model: MODEL,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    temperature: 0.1,
    max_tokens: 2048,
  });

  const rawAnswer =
    completion.choices[0]?.message?.content?.trim() ||
    getNotFoundMessage(language);

  const lower = rawAnswer.toLowerCase();
  const isNotFound =
    rawAnswer.includes("[NOT_FOUND]") ||
    lower.includes("could not find the answer") ||
    lower.includes("jawab nahi mila") ||
    lower.includes("उत्तर नहीं मिला") ||
    lower.includes("जवाब नहीं मिला");

  const cleanAnswer = rawAnswer.replace(/\[NOT_FOUND\]/gi, "").trim();

  return { answer: cleanAnswer, isNotFound };
};