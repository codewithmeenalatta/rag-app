# DocIntel RAG — Multilingual Document Intelligence System

A full-stack **Retrieval-Augmented Generation (RAG)** application that allows authenticated users to upload multiple PDF documents and ask questions in **English, Hindi, or Hinglish**. Answers are strictly grounded in the uploaded documents with **exact file name, page number, and similarity score citations**, backed by a **2-layer hallucination control** pipeline.

## Live Demo & Links
* **Live Frontend (Vercel):** https://rag-app-seven-rho.vercel.app
* **Live Backend API (Render):** https://rag-app-8uwh.onrender.com
* **Demo Video (Max 5 mins):** `[Paste Your Google Drive / Loom / YouTube Unlisted Link Here]`

---

## Key Features
* **Multi-PDF Ingestion:** Upload up to 10 PDFs at once using in-memory `multer` streaming and page-by-page extraction (`pdf-parse`).
* **Sliding-Window Chunking:** Splits extracted text into **800-character chunks** with a **150-character overlap** to preserve sentence boundaries and context.
* **Local Semantic Embeddings:** Generates **384-dimensional vectors** locally using `@xenova/transformers` (`Xenova/all-MiniLM-L6-v2`) with zero external embedding API cost.
* **Cloud Vector Search:** Uses **MongoDB Atlas Vector Search** (`$vectorSearch` with Cosine Similarity) for persistent, scalable top-K retrieval.
* **Multilingual Querying:** Translates Hindi/Hinglish queries into English (`temperature: 0`) for high-accuracy vector search, then generates the final answer in the user's original language.
* **2-Layer Hallucination Control:**
  1. **Similarity Threshold (`>= 0.58`):** Rejects irrelevant queries before calling the LLM (saves latency and cost).
  2. **Strict Grounding + `[NOT_FOUND]` Tag (`temperature: 0.1`):** Prevents fabricated answers and suppresses fake citations when context is insufficient.
* **Secure Authentication:** Full Register/Login/Logout flow using `bcryptjs`, `jsonwebtoken`, and **HTTP-only cookies** (`sameSite: "none"`, `secure: true` for cross-origin production).

---

## System Architecture Diagram

```mermaid
flowchart TD
    User["User (React + Vite + Tailwind)"] -->|HTTP-only JWT Cookie| Auth["Express Auth Middleware (requireAuth)"]

    subgraph Ingestion["1. PDF Ingestion Pipeline (/api/documents/upload)"]
        Auth --> Multer["Multer Memory Storage"]
        Multer --> PDF["pdf-parse (Page-by-Page Extraction)"]
        PDF --> Chunk["Text Chunker (800 chars, 150 overlap)"]
        Chunk --> Embed1["Local @xenova/transformers (all-MiniLM-L6-v2, 384-dim)"]
        Embed1 --> Atlas[(MongoDB Atlas + vector_index)]
    end

    subgraph Query["2. Multilingual RAG & Hallucination Control (/api/documents/ask)"]
        Auth --> Trans["Groq LLM: translateQuery (temp: 0) -> English Query + Language"]
        Trans --> Embed2["Local Embedding (384-dim Query Vector)"]
        Embed2 --> Search["MongoDB $vectorSearch (Cosine Similarity, Top-4)"]
        Atlas -.-> Search
        Search --> Layer1{"Layer 1: Score >= 0.58?"}
        Layer1 -- No --> Refusal1["Return Not-Found in User Language (sources: [])"]
        Layer1 -- Yes --> LLM["Layer 2: Groq LLM (temp: 0.1, Strict Grounding Prompt)"]
        LLM --> Check{"Contains [NOT_FOUND]?"}
        Check -- Yes --> Refusal2["Return Refusal (Hide Citations)"]
        Check -- No --> Answer["Return Grounded Answer + File, Page & Score Citations"]
    end
```

---

## Architectural Decisions & Tech Stack Justification

The assignment suggested Python/FastAPI/ChromaDB/OpenAI while allowing justified technical choices. This implementation uses the **MERN + Local Transformers + Groq** stack for the following reasons:

| Component | Chosen Technology | Why It Was Chosen |
| :--- | :--- | :--- |
| **Backend** | Node.js + Express | Unified JavaScript ecosystem across frontend and backend with non-blocking async I/O for file uploads and LLM streaming. |
| **Vector Database** | MongoDB Atlas Vector Search | Cloud-native persistent storage — document metadata, user auth, and 384-dim vectors live in one managed database without local file-system persistence issues on cloud hosts


## System Architecture

![DocIntel RAG Architecture](images/DocIntelRAGSystemArchitecture.png)