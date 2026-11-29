import axios from "axios";

const DOCS_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api/documents";

const AUTH_BASE_URL = DOCS_BASE_URL.replace("/documents", "/auth");

const docsApi = axios.create({
  baseURL: DOCS_BASE_URL,
  withCredentials: true,
});

const authApi = axios.create({
  baseURL: AUTH_BASE_URL,
  withCredentials: true,
});

// --- Auth APIs ---
export const registerUser = async (name, email, password) => {
  const { data } = await authApi.post("/register", { name, email, password });
  return data;
};

export const loginUser = async (email, password) => {
  const { data } = await authApi.post("/login", { email, password });
  return data;
};

export const logoutUser = async () => {
  const { data } = await authApi.post("/logout");
  return data;
};

export const getCurrentUser = async () => {
  const { data } = await authApi.get("/me");
  return data;
};

// --- Document / RAG APIs ---
export const uploadPDFs = async (files) => {
  const formData = new FormData();
  for (const file of files) {
    formData.append("files", file);
  }
  const { data } = await docsApi.post("/upload", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
};

export const getDocuments = async () => {
  const { data } = await docsApi.get("/list");
  return data;
};

export const askQuestionAPI = async (question) => {
  const { data } = await docsApi.post("/ask", { question });
  return data;
};

export const clearDocumentsAPI = async () => {
  const { data } = await docsApi.delete("/clear");
  return data;
};