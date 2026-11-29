import axios from "axios";

const API_BASE =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api/documents";

export const uploadPDFs = (files) => {
  const formData = new FormData();
  for (let i = 0; i < files.length; i++) {
    formData.append("files", files[i]);
  }
  return axios.post(`${API_BASE}/upload`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
};

export const getDocuments = () => axios.get(`${API_BASE}/list`);

export const askQuestionAPI = (question) =>
  axios.post(`${API_BASE}/ask`, { question });

export const clearDocumentsAPI = () => axios.delete(`${API_BASE}/clear`);