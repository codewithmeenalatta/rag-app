import express from "express";
import multer from "multer";
import {
  uploadDocuments,
  searchDocuments,
  askQuestion,
  getUploadedDocuments,
  clearDocuments,
} from "../controllers/documentController.js";
import { requireAuth } from "../middlewares/authMiddleware.js";

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

// Saare document routes protected hain
router.use(requireAuth);

router.post("/upload", upload.array("files", 10), uploadDocuments);
router.post("/search", searchDocuments);
router.post("/ask", askQuestion);
router.get("/list", getUploadedDocuments);
router.delete("/clear", clearDocuments);

export default router;