"use client";

import React, { useState, useEffect } from "react";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  addPrompt,
  subscribePromptHistory,
  PromptEntry,
} from "@/schema/promptHistory";

const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";

export default function GeminiStreamChat() {
  const [input, setInput] = useState("");
  const [response, setResponse] = useState("");
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState<PromptEntry[]>([]);

  useEffect(() => {
    const unsub = subscribePromptHistory(setHistory, { max: 50 });
    return () => unsub();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    const promptText = input.trim(); // preserve text before clearing
    setLoading(true);
    setResponse("");
    setInput("");

    try {
      const res = await fetch(`${baseUrl}/api/geminimodel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: promptText }),
      });

      if (!res.ok || !res.body) {
        throw new Error("Stream not available");
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let full = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        setResponse((prev) => prev + chunk);
        full += chunk;
      }

      await addPrompt(promptText, full);
    } catch (err) {
      console.error("Error reading stream:", err);
      setResponse("Error: Failed to receive streamed response.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-start w-auto max-w-full overflow-x-auto px-5 lg:px-10 py-10 lg:py-20 bg-black text-white">
      {/* Input */}
      <form
        onSubmit={handleSubmit}
        className="flex w-full max-w-2xl items-center gap-3 mb-6"
      >
        <input
          type="text"
          placeholder="Ask me anything..."
          value={input}
          onChange={(e) => setInput(String(e.target.value))}
          className="flex-1 border rounded-lg p-3 text-base outline-none focus:ring focus:ring-blue-400"
        />
        <button
          type="submit"
          disabled={loading}
          className="px-5 py-3 rounded-lg bg-blue-600 text-white font-medium hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? "Thinking..." : "Ask"}
        </button>
      </form>

      {/* Live response */}
      <div className="w-full overflow-hidden max-w-2xl prose prose-base bg-black text-white p-5 rounded-xl border min-h-[150px] border-none ">
        {loading && !response && <p>Generating response...</p>}
        {response && (
          <Markdown remarkPlugins={[remarkGfm]}>{response}</Markdown>
        )}
      </div>

      {/* Prompt history */}
      <div className="w-full max-w-2xl mt-8">
        <h2 className="text-lg font-semibold mb-3">Prompt History</h2>
        <ul className="space-y-3">
          {history.map((item) => (
            <li
              key={item.id}
              className="border border-gray-700 rounded-lg p-3 bg-zinc-900"
            >
              <div className="text-sm text-gray-300">
                {item.createdAt?.toDate
                  ? item.createdAt.toDate().toLocaleString()
                  : "Pending..."}
              </div>
              <div className="font-medium">{item.text}</div>
              <div className="text-gray-400 mt-1 line-clamp-3">
                {item.response}
              </div>
            </li>
          ))}
          {history.length === 0 && (
            <li className="text-gray-400">No prompts yet.</li>
          )}
        </ul>
      </div>
    </div>
  );
}


