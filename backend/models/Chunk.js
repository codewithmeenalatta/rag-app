import mongoose from "mongoose";

const chunkSchema = new mongoose.Schema(
  {
    text: { type: String, required: true },
    source: { type: String, required: true },
    page: { type: Number, required: true },
    embedding: { type: [Number], required: true }, // 384-dimensional vector
  },
  { timestamps: true }
);

const Chunk = mongoose.model("Chunk", chunkSchema);
export default Chunk;