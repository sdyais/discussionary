"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";

interface Topic {
  id: string;
  title: string;
  description: string;
  tags: string;
  stance: string;
  viewCount: number;
  createdAt: string;
  author: { id: string; username: string; avatar: string };
  _count: { comments: number; votes: number };
}

export default function Home() {
  const [topics, setTopics] = useState<Topic[]>([]);
  const [loading, setLoading] = useState(true);
  const [sort, setSort] = useState("latest");
  const [tag, setTag] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const fetchTopics = () => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), sort, tag });
    fetch(`/api/topics?${params}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.ok) {
          setTopics(d.data.topics);
          setTotalPages(d.data.totalPages);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchTopics();
  }, [page, sort, tag]);

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString("zh-CN", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const stanceLabel: Record<string, string> = {
    neutral: "中立讨论",
    for: "正方观点",
    against: "反方观点",
    explore: "探索讨论",
  };

  return (
    <>
      <Navbar />
      <main className="max-w-5xl mx-auto px-4 py-6">
        {/* Hero */}
        <div className="mb-8 text-center py-10">
          <h1 className="text-3xl font-bold mb-3">议义 Discussionary</h1>
          <p className="text-gray-500 max-w-lg mx-auto leading-relaxed">
            一个开放的公共议题讨论空间。任何感兴趣的议题，由任何人自由发布，
            允许所有人进行观点抒发。倡导客观、理性、友好、开放。
            <br />
            <span className="font-medium text-gray-700">
              不回避争端，议一议。
            </span>
          </p>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-3 mb-6 flex-wrap">
          <button
            onClick={() => { setSort("latest"); setPage(1); }}
            className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${sort === "latest" ? "bg-gray-900 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"}`}
          >
            最新
          </button>
          <button
            onClick={() => { setSort("hot"); setPage(1); }}
            className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${sort === "hot" ? "bg-gray-900 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"}`}
          >
            热门
          </button>
          {tag && (
            <span className="text-sm text-gray-500">
              标签: <span className="text-gray-700 font-medium">{tag}</span>
              <button onClick={() => setTag("")} className="ml-1 text-gray-400 hover:text-gray-600">✕</button>
            </span>
          )}
        </div>

        {/* Topics */}
        {loading ? (
          <div className="text-center py-12 text-gray-400">加载中...</div>
        ) : topics.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            还没有议题，成为第一个发布议题的人吧！
          </div>
        ) : (
          <div className="space-y-3">
            {topics.map((topic) => (
              <Link
                key={topic.id}
                href={`/topics/${topic.id}`}
                className="block p-5 rounded-xl border border-gray-200 hover:border-gray-300 hover:shadow-sm transition-all"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1.5">
                      <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-500">
                        {stanceLabel[topic.stance] || "中立讨论"}
                      </span>
                      {topic.tags &&
                        topic.tags.split(",").filter(Boolean).map((t) => (
                          <span
                            key={t}
                            onClick={(e) => {
                              e.preventDefault();
                              setTag(t.trim());
                            }}
                            className="text-xs px-2 py-0.5 rounded-full bg-blue-50 text-blue-600 cursor-pointer hover:bg-blue-100"
                          >
                            {t.trim()}
                          </span>
                        ))}
                    </div>
                    <h2 className="text-lg font-semibold text-gray-900 truncate">
                      {topic.title}
                    </h2>
                    <p className="text-sm text-gray-500 mt-1 line-clamp-2">
                      {topic.description}
                    </p>
                    <div className="flex items-center gap-4 mt-3 text-xs text-gray-400">
                      <span>{topic.author.username}</span>
                      <span>{formatDate(topic.createdAt)}</span>
                      <span>💬 {topic._count.comments}</span>
                      <span>👍 {topic._count.votes}</span>
                      <span>👁 {topic.viewCount}</span>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex justify-center gap-2 mt-8">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
              <button
                key={p}
                onClick={() => setPage(p)}
                className={`w-8 h-8 rounded-lg text-sm ${p === page ? "bg-gray-900 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"}`}
              >
                {p}
              </button>
            ))}
          </div>
        )}

        {/* Footer */}
        <footer className="mt-16 pt-8 border-t border-gray-100 text-center text-xs text-gray-400">
          <p>议义 Discussionary — 开放 · 理性 · 友好 · 包容</p>
          <p className="mt-1">不回避争端，议一议。</p>
        </footer>
      </main>
    </>
  );
}
