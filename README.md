# DocIntel RAG — Multi-PDF Document Intelligence System

A full-stack **Retrieval-Augmented Generation (RAG)** web application built with the **MERN stack** that lets users upload multiple PDF documents and ask questions in **English, Hindi, or Hinglish**, returning strictly grounded answers with exact **document name, page number, and similarity match score**.

## Key Features
- **Multi-PDF Ingestion:** Upload one or multiple PDFs simultaneously using `multer` (in-memory processing) and `pdf-parse` for page-by-page text extraction.
- **Context-Preserving Chunking:** Splits text into 800-character chunks with a 150-character overlap while retaining exact `source` filename and `page` metadata.
- **Local Zero-Cost Embeddings:** Generates 384-dimensional vector embeddings locally using `@xenova/transformers` (`Xenova/all-MiniLM-L6-v2`).
- **MongoDB Atlas Vector Search:** Performs fast cosine-similarity semantic retrieval using Atlas `$vectorSearch`.
- **2-Layer Hallucination Control:**
  1. **Similarity Threshold (`>= 0.58`):** Filters out irrelevant chunks before calling the LLM.
  2. **Strict Grounding Prompt (`temperature: 0.1`):** Instructs the LLM to answer *only* from retrieved excerpts and refuse out-of-context queries without generating fake citations.
- **Multilingual Support (English, Hindi & Hinglish):** Translates non-English queries internally for high-accuracy vector search and replies in the user's original language/script.

## Tech Stack
- **Frontend:** React (Vite), Tailwind CSS (`@tailwindcss/vite`), Axios, Lucide React
- **Backend:** Node.js, Express.js (ES Modules), Multer, `pdf-parse`
- **Database & Vector Store:** MongoDB Atlas + Atlas Vector Search (`vector_index`)
- **AI / ML:** `@xenova/transformers` (`all-MiniLM-L6-v2`), Groq SDK (`openai/gpt-oss-20b`)

## Architecture Pipeline
1. **Ingestion:** `PDF Upload` → `Page-by-Page Text Extraction` → `Chunking (800 chars, 150 overlap)` → `384-dim Local Embeddings` → `MongoDB Atlas`
2. **Retrieval & Q&A:** `User Query` → `Query Translation & Language Detection` → `Query Embedding` → `Atlas $vectorSearch (Cosine)` → `Score Threshold (>= 0.58)` → `Groq LLM Grounded Generation` → `Answer + Citations`

## API Endpoints
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/documents/upload` | Upload & index one or more PDF files (`form-data`, key: `files`) |
| `GET` | `/api/documents/list` | Get list of all indexed PDF filenames |
| `POST` | `/api/documents/search` | Run raw semantic vector search against stored chunks |
| `POST` | `/api/documents/ask` | Ask a question and get a grounded answer with citations |
| `DELETE` | `/api/documents/clear` | Clear all indexed document chunks from MongoDB |

## Local Setup

### 1. Clone the Repository
```bash
git clone <your-repo-url>
cd rag-mern-app
```

### 2. Backend Setup
```bash
cd backend
npm install
```
Create a `.env` file inside `backend/`:
```env
PORT=5000
MONGO_URI=your_mongodb_atlas_connection_string
GROQ_API_KEY=your_groq_api_key
```
Create a Vector Search Index named **`vector_index`** on your MongoDB Atlas `chunks` collection:
```json
{
  "fields": [
    {
      "type": "vector",
      "path": "embedding",
      "numDimensions": 384,
      "similarity": "cosine"
    }
  ]
}
```
Start the backend server:
```bash
npm run dev
```

### 3. Frontend Setup
```bash
cd ../frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.