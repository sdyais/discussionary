"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";

export default function NewTopicPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    title: "",
    description: "",
    tags: "",
    stance: "neutral",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => {
        if (!d.ok) router.push("/auth/login");
        else setChecking(false);
      })
      .catch(() => router.push("/auth/login"));
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    const res = await fetch("/api/topics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (data.ok) {
      router.push(`/topics/${data.data.topic.id}`);
    } else {
      setError(data.error || "发布失败");
      setLoading(false);
    }
  };

  if (checking) return <div className="min-h-screen flex items-center justify-center text-gray-400">检查登录状态...</div>;

  return (
    <>
      <Navbar />
      <main className="max-w-2xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold mb-6">发布新议题</h1>

        <form onSubmit={handleSubmit} className="space-y-5">
          {error && (
            <div className="p-3 bg-red-50 text-red-600 text-sm rounded-lg">{error}</div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">议题标题 *</label>
            <input
              type="text"
              required
              maxLength={100}
              placeholder="用一句话概括你的议题"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-gray-900"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">议题描述 *</label>
            <textarea
              required
              rows={6}
              placeholder="详细阐述你的议题背景、核心问题、讨论方向..."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-gray-900 resize-y"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">立场标识</label>
            <div className="flex gap-3">
              {[
                { value: "neutral", label: "中立讨论" },
                { value: "for", label: "正方观点" },
                { value: "against", label: "反方观点" },
                { value: "explore", label: "探索讨论" },
              ].map((s) => (
                <label key={s.value} className="flex items-center gap-1.5 text-sm">
                  <input
                    type="radio"
                    name="stance"
                    value={s.value}
                    checked={form.stance === s.value}
                    onChange={(e) => setForm({ ...form, stance: e.target.value })}
                    className="accent-gray-900"
                  />
                  {s.label}
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">标签（逗号分隔）</label>
            <input
              type="text"
              placeholder="例如: 科技, 环境, 教育"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-gray-900"
              value={form.tags}
              onChange={(e) => setForm({ ...form, tags: e.target.value })}
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-800 transition-colors font-medium disabled:opacity-50"
            >
              {loading ? "发布中..." : "发布议题"}
            </button>
            <button
              type="button"
              onClick={() => router.back()}
              className="px-6 py-2 border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-50 transition-colors"
            >
              取消
            </button>
          </div>
        </form>
      </main>
    </>
  );
}
