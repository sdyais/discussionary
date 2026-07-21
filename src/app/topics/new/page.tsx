"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Navbar from "@/components/Navbar";

export default function NewTopicPage() {
  const router = useRouter();
  const [form, setForm] = useState({ title: "", description: "", tags: "", stance: "neutral" });
  const [media, setMedia] = useState<{ type: string; url: string }[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const readFileAsBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  const handleMediaSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length + media.length > 5) return setError("最多上传 5 个文件");
    if (files.some((f) => f.size > 2 * 1024 * 1024)) return setError("每个文件不能超过 2MB");

    const items: { type: string; url: string }[] = [];
    for (const file of files) {
      const url = await readFileAsBase64(file);
      items.push({ type: file.type.startsWith("video/") ? "video" : "image", url });
    }
    setMedia([...media, ...items]);
    setError("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    const res = await fetch("/api/topics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, media }),
    });
    const data = await res.json();
    if (data.ok) {
      router.push(`/topics/${data.data.topic.id}`);
    } else {
      setError(data.error || "发布失败");
      setLoading(false);
    }
  };

  const stanceOptions = [
    { v: "neutral", l: "中立讨论", d: "不预设立场，自由讨论" },
    { v: "for", l: "正方观点", d: "持支持、赞同的立场" },
    { v: "against", l: "反方观点", d: "持反对、批判的立场" },
    { v: "explore", l: "探索讨论", d: "开放探索，欢迎多元视角" },
  ];

  return (
    <>
      <Navbar />
      <main className="max-w-2xl mx-auto px-4 py-8">
        <Link href="/" className="text-sm text-gray-400 hover:text-gray-600 mb-6 inline-block">← 返回首页</Link>
        <h1 className="text-2xl font-bold mb-6">发布新议题</h1>

        <form onSubmit={handleSubmit} className="space-y-6">
          {error && <div className="p-3 bg-red-50 text-red-600 text-sm rounded-lg animate-shake">{error}</div>}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">议题标题</label>
            <input type="text" required maxLength={100} placeholder="用一句话概括你的议题"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-gray-900 transition-all"
              value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">议题描述</label>
            <textarea required rows={5} placeholder="详细描述你的议题，提供背景信息和讨论方向..."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-gray-900 resize-y transition-all"
              value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">立场选择</label>
            <div className="grid grid-cols-2 gap-2">
              {stanceOptions.map((s) => (
                <button key={s.v} type="button" onClick={() => setForm({ ...form, stance: s.v })}
                  className={`p-3 border rounded-lg text-left transition-all ${form.stance === s.v ? "border-gray-900 bg-gray-50 ring-1 ring-gray-900" : "border-gray-200 hover:border-gray-300"}`}>
                  <div className="text-sm font-medium">{s.l}</div>
                  <div className="text-xs text-gray-500 mt-0.5">{s.d}</div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">标签（可选，用逗号分隔）</label>
            <input type="text" placeholder="例如: 科技,环保,教育"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-gray-900 transition-all"
              value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">配图/视频（可选，最多 5 个，每个不超过 2MB）</label>
            <label className="inline-flex items-center gap-1 px-4 py-2 border border-gray-300 rounded-lg text-sm text-gray-600 cursor-pointer hover:bg-gray-50 transition-colors">
              📷 选择文件
              <input type="file" accept="image/*,video/*" multiple className="hidden" onChange={handleMediaSelect} />
            </label>
            {media.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-2">
                {media.map((m, i) => (
                  <div key={i} className="relative">
                    {m.type === "video" ? (
                      <video src={m.url} className="h-16 rounded border" />
                    ) : (
                      <img src={m.url} className="h-16 rounded border object-cover" />
                    )}
                    <button type="button" onClick={() => setMedia(media.filter((_, j) => j !== i))}
                      className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white rounded-full text-xs flex items-center justify-center hover:bg-red-600">
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button type="submit" disabled={loading}
            className="w-full bg-gray-900 text-white py-2.5 rounded-lg hover:bg-gray-800 transition-all font-medium disabled:opacity-50 active:scale-[0.99]">
            {loading ? "发布中..." : "发布议题"}
          </button>
        </form>
      </main>
    </>
  );
}
