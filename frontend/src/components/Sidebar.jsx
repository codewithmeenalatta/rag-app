import { FileText, Upload, Trash2, Loader2 } from "lucide-react";

export default function Sidebar({
  documents,
  uploading,
  onUpload,
  onClear,
  statusMsg,
}) {
  const handleFileChange = (e) => {
    const selectedFiles = e.target.files;
    if (selectedFiles && selectedFiles.length > 0) {
      onUpload(selectedFiles);
      e.target.value = "";
    }
  };

  return (
    <aside className="w-full md:w-80 bg-slate-900 text-slate-100 flex flex-col border-r border-slate-800">
      <div className="p-5 border-b border-slate-800">
        <h1 className="text-xl font-bold tracking-tight text-white">
          DocIntel RAG
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Multi-PDF AI Intelligence System
        </p>
      </div>

      {/* Upload Box */}
      <div className="p-5 border-b border-slate-800">
        <label
          className={`flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-xl cursor-pointer transition ${
            uploading
              ? "border-indigo-500 bg-indigo-950/30 cursor-not-allowed"
              : "border-slate-700 hover:border-indigo-400 hover:bg-slate-800/50"
          }`}
        >
          <div className="flex flex-col items-center justify-center px-3 text-center">
            {uploading ? (
              <>
                <Loader2 className="w-7 h-7 text-indigo-400 animate-spin mb-2" />
                <p className="text-xs text-indigo-300 font-medium">
                  Processing & Embedding PDFs...
                </p>
              </>
            ) : (
              <>
                <Upload className="w-7 h-7 text-slate-400 mb-2" />
                <p className="text-sm font-medium text-slate-200">
                  Upload PDF Files
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  Select 1 or multiple PDFs
                </p>
              </>
            )}
          </div>
          <input
            type="file"
            accept="application/pdf"
            multiple
            disabled={uploading}
            onChange={handleFileChange}
            className="hidden"
          />
        </label>

        {statusMsg && (
          <p className="text-xs mt-3 px-3 py-2 rounded-lg bg-slate-800 text-emerald-400">
            {statusMsg}
          </p>
        )}
      </div>

      {/* Uploaded Documents List */}
      <div className="flex-1 overflow-y-auto p-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Indexed Documents ({documents.length})
          </h2>
        </div>

        {documents.length === 0 ? (
          <p className="text-xs text-slate-500 italic">
            No PDFs uploaded yet. Upload a document to start asking questions.
          </p>
        ) : (
          <ul className="space-y-2">
            {documents.map((doc, idx) => (
              <li
                key={idx}
                className="flex items-center gap-2.5 p-2.5 rounded-lg bg-slate-800/70 border border-slate-700/50 text-sm text-slate-200"
              >
                <FileText className="w-4 h-4 text-indigo-400 shrink-0" />
                <span className="truncate" title={doc}>
                  {doc}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Clear All Button */}
      {documents.length > 0 && (
        <div className="p-4 border-t border-slate-800">
          <button
            onClick={onClear}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 text-sm font-medium transition cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            Clear All Documents
          </button>
        </div>
      )}
    </aside>
  );
}