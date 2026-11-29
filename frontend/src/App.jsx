import { useState, useEffect, useRef } from "react";
import { Send, Bot, User, BookOpen, Loader2, LogOut } from "lucide-react";
import Sidebar from "./components/Sidebar";
import AuthForm from "./components/AuthForm";
import {
  getCurrentUser,
  logoutUser,
  uploadPDFs,
  getDocuments,
  askQuestionAPI,
  clearDocumentsAPI,
} from "./api/api";

export default function App() {
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [documents, setDocuments] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  const [loadingAnswer, setLoadingAnswer] = useState(false);
  const chatEndRef = useRef(null);

  // 1. Check active cookie session on page load
  useEffect(() => {
    const verifySession = async () => {
      try {
        const data = await getCurrentUser();
        setUser(data.user);
      } catch {
        setUser(null);
      } finally {
        setCheckingAuth(false);
      }
    };
    verifySession();
  }, []);

  const fetchDocs = async () => {
    try {
      const data = await getDocuments();
      setDocuments(data.documents || []);
    } catch (err) {
      console.error("Failed to fetch documents:", err);
    }
  };

  // 2. Fetch documents only after user logs in
  useEffect(() => {
    if (user) {
      fetchDocs();
    }
  }, [user]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loadingAnswer]);

  const handleLogout = async () => {
    try {
      await logoutUser();
    } catch (err) {
      console.error("Logout error:", err);
    } finally {
      setUser(null);
      setDocuments([]);
      setMessages([]);
      setStatusMsg("");
    }
  };

  const handleUpload = async (files) => {
    setUploading(true);
    setStatusMsg("");
    try {
      const data = await uploadPDFs(files);
      setStatusMsg(
        `Uploaded ${data.files_processed.length} file(s) (${data.total_chunks_stored} chunks).`
      );
      await fetchDocs();
    } catch (err) {
      setStatusMsg(
        err.response?.data?.error || "Upload failed. Check backend server."
      );
    } finally {
      setUploading(false);
    }
  };

  const handleClear = async () => {
    if (!window.confirm("Delete all indexed documents from database?")) return;
    try {
      await clearDocumentsAPI();
      setDocuments([]);
      setMessages([]);
      setStatusMsg("All documents cleared.");
    } catch (err) {
      console.error(err);
      setStatusMsg("Failed to clear documents.");
    }
  };

  const handleAsk = async (e) => {
    e.preventDefault();
    const trimmed = question.trim();
    if (!trimmed || loadingAnswer) return;

    setMessages((prev) => [...prev, { role: "user", content: trimmed }]);
    setQuestion("");
    setLoadingAnswer(true);

    try {
      const data = await askQuestionAPI(trimmed);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: data.answer,
          sources: data.sources || [],
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            err.response?.data?.error ||
            "Something went wrong. Please make sure PDFs are uploaded.",
          sources: [],
        },
      ]);
    } finally {
      setLoadingAnswer(false);
    }
  };

  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-300 flex items-center justify-center gap-2">
        <Loader2 className="w-5 h-5 animate-spin text-indigo-400" />
        Loading workspace...
      </div>
    );
  }

  if (!user) {
    return <AuthForm onAuthSuccess={(loggedInUser) => setUser(loggedInUser)} />;
  }

  return (
    <div className="flex flex-col md:flex-row h-screen bg-slate-950 text-slate-100">
      <Sidebar
        documents={documents}
        uploading={uploading}
        onUpload={handleUpload}
        onClear={handleClear}
        statusMsg={statusMsg}
      />

      {/* Chat Area */}
      <main className="flex-1 flex flex-col h-full overflow-hidden">
        {/* Top Auth Bar */}
        <header className="px-6 py-3 border-b border-slate-800 bg-slate-900/50 flex items-center justify-between">
          <span className="text-sm text-slate-400">
            Welcome, <strong className="text-white">{user.name}</strong>
          </span>
          <button
            onClick={handleLogout}
            className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-red-500/20 hover:text-red-400 border border-slate-700 text-slate-300 transition cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Logout
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto">
              <div className="w-14 h-14 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center mb-4">
                <Bot className="w-7 h-7 text-indigo-400" />
              </div>
              <h2 className="text-xl font-semibold text-white">
                Ask anything about your PDFs
              </h2>
              <p className="text-sm text-slate-400 mt-2">
                Answers are strictly grounded in your uploaded documents with
                exact source and page citations.
              </p>
            </div>
          ) : (
            messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex gap-3 max-w-3xl ${
                  msg.role === "user" ? "ml-auto flex-row-reverse" : ""
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                    msg.role === "user" ? "bg-indigo-600" : "bg-slate-800"
                  }`}
                >
                  {msg.role === "user" ? (
                    <User className="w-4 h-4 text-white" />
                  ) : (
                    <Bot className="w-4 h-4 text-indigo-400" />
                  )}
                </div>

                <div
                  className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    msg.role === "user"
                      ? "bg-indigo-600 text-white"
                      : "bg-slate-900 border border-slate-800 text-slate-200"
                  }`}
                >
                  <p className="whitespace-pre-wrap">{msg.content}</p>

                  {/* Source Citations */}
                  {msg.sources && msg.sources.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-slate-800">
                      <p className="text-xs font-semibold text-slate-400 flex items-center gap-1.5 mb-2">
                        <BookOpen className="w-3.5 h-3.5 text-indigo-400" />
                        Sources:
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {msg.sources.map((src, i) => (
                          <span
                            key={i}
                            className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-md bg-indigo-500/10 border border-indigo-500/20 text-indigo-300"
                          >
                            {src.source} · Page {src.page}
                            <span className="text-slate-400">
                              ({Math.round(src.score * 100)}%)
                            </span>
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}

          {loadingAnswer && (
            <div className="flex items-center gap-3 max-w-3xl">
              <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center">
                <Bot className="w-4 h-4 text-indigo-400" />
              </div>
              <div className="bg-slate-900 border border-slate-800 rounded-2xl px-4 py-3 flex items-center gap-2 text-sm text-slate-400">
                <Loader2 className="w-4 h-4 animate-spin text-indigo-400" />
                Searching documents & generating answer...
              </div>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        {/* Input Form */}
        <form
          onSubmit={handleAsk}
          className="p-4 border-t border-slate-800 bg-slate-900/50"
        >
          <div className="max-w-3xl mx-auto flex gap-3">
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask a question from your uploaded PDFs..."
              className="flex-1 bg-slate-900 border border-slate-700 focus:border-indigo-500 focus:outline-none rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500"
            />
            <button
              type="submit"
              disabled={loadingAnswer || !question.trim()}
              className="px-5 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium text-sm flex items-center gap-2 transition cursor-pointer"
            >
              <Send className="w-4 h-4" />
              Ask
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}