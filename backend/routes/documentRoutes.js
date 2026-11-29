import express from "express";
import upload from "../middlewares/uploadMiddleware.js";
import {
  uploadDocuments,
  searchDocuments,
  clearDocuments,
  askQuestion,
  getUploadedDocuments
} from "../controllers/documentController.js";

const router = express.Router();

router.post("/upload", upload.array("files", 10), uploadDocuments);
router.post("/search", searchDocuments);
router.post("/ask" , askQuestion);
router.get("/list" ,getUploadedDocuments);
router.delete("/clear", clearDocuments);

export default router;