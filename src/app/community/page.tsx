"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";

export default function CommunityPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("hot");

  useEffect(() => {
    fetch("/api/community")
      .then((r) => r.json())
      .then((d) => { if (d.ok) setData(d.data); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <>
      <Navbar />
      <div className="max-w-5xl mx-auto px-4 py-12 text-center text-gray-400">加载社区数据...</div>
    </>
  );

  const formatDate = (d: string) => new Date(d).toLocaleDateString("zh-CN", { month: "short", day: "numeric" });

  return (
    <>
      <Navbar />
      <main className="max-w-5xl mx-auto px-4 py-6">
        {/* Hero Section */}
        <div className="bg-gradient-to-br from-gray-900 to-gray-700 rounded-2xl p-8 mb-8 text-white">
          <h1 className="text-3xl font-bold mb-2">🗣 议义社区</h1>
          <p className="text-gray-300 max-w-2xl">
            汇聚热点话题、当前社会讨论焦点。理性探讨，互相启发，发现值得倾听的声音。
          </p>

          {/* Stats */}
          {data && (
            <div className="flex gap-8 mt-6">
              <div><span className="text-2xl font-bold">{data.stats.totalTopics}</span><span className="text-gray-400 ml-1 text-sm">议题</span></div>
              <div><span className="text-2xl font-bold">{data.stats.totalComments}</span><span className="text-gray-400 ml-1 text-sm">评论</span></div>
              <div><span className="text-2xl font-bold">{data.stats.totalUsers}</span><span className="text-gray-400 ml-1 text-sm">参与者</span></div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Tabs */}
            <div className="flex gap-2 border-b border-gray-200 pb-2">
              <button onClick={() => setActiveTab("hot")} className={`px-4 py-2 text-sm font-medium rounded-t-lg transition-colors ${activeTab === "hot" ? "text-gray-900 border-b-2 border-gray-900" : "text-gray-500 hover:text-gray-700"}`}>🔥 热门议题</button>
              <button onClick={() => setActiveTab("trending")} className={`px-4 py-2 text-sm font-medium rounded-t-lg transition-colors ${activeTab === "trending" ? "text-gray-900 border-b-2 border-gray-900" : "text-gray-500 hover:text-gray-700"}`}>📈 最新讨论</button>
            </div>

            {/* Hot Topics */}
            {activeTab === "hot" && data?.hotTopics?.map((topic: any) => (
              <Link key={topic.id} href={`/topics/${topic.id}`} className="block p-5 border border-gray-200 rounded-xl hover:border-gray-300 hover:shadow-sm transition-all group">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xs px-2 py-0.5 rounded-full bg-orange-50 text-orange-600 font-medium">
                    {topic.viewCount > 50 ? "🔥" : "💬"} {topic._count.comments} 讨论
                  </span>
                  {topic.tags?.split(",").filter(Boolean).slice(0, 2).map((t: string) => (
                    <span key={t} className="text-xs px-2 py-0.5 rounded-full bg-blue-50 text-blue-600">{t.trim()}</span>
                  ))}
                </div>
                <h3 className="text-lg font-semibold group-hover:text-gray-600 transition-colors">{topic.title}</h3>
                <p className="text-sm text-gray-500 mt-1 line-clamp-1">{topic.description}</p>
                <div className="flex items-center gap-3 mt-2 text-xs text-gray-400">
                  <span>👤 {topic.author.username}</span>
                  <span>👁 {topic.viewCount} 浏览</span>
                  <span>👍 {topic._count.votes}</span>
                </div>
              </Link>
            ))}

            {/* Trending */}
            {activeTab === "trending" && data?.trendingTopics?.map((topic: any) => (
              <Link key={topic.id} href={`/topics/${topic.id}`} className="block p-5 border border-gray-200 rounded-xl hover:border-gray-300 hover:shadow-sm transition-all group">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xs px-2 py-0.5 rounded-full bg-green-50 text-green-600">{formatDate(topic.createdAt)}</span>
                  {topic._count.comments > 0 && <span className="text-xs text-gray-400">{topic._count.comments} 条评论</span>}
                </div>
                <h3 className="text-lg font-semibold group-hover:text-gray-600">{topic.title}</h3>
                <p className="text-sm text-gray-500 mt-1 line-clamp-1">{topic.description}</p>
              </Link>
            ))}

            {activeTab === "hot" && (!data?.hotTopics || data.hotTopics.length === 0) && (
              <div className="text-center py-12 text-gray-400">还没有热门议题</div>
            )}
            {activeTab === "trending" && (!data?.trendingTopics || data.trendingTopics.length === 0) && (
              <div className="text-center py-12 text-gray-400">还没有最新讨论</div>
            )}
          </div>

          {/* Sidebar - Opinion Leaders */}
          <div className="space-y-6">
            <div className="border border-gray-200 rounded-xl p-5">
              <h2 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <span className="text-lg">🏆</span> 意见领袖榜
              </h2>
              {data?.leaders && data.leaders.length > 0 ? (
                <div className="space-y-3">
                  {data.leaders.slice(0, 8).map((leader: any, i: number) => (
                    <div key={leader.id} className="flex items-center gap-3">
                      <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${i === 0 ? "bg-yellow-100 text-yellow-700" : i === 1 ? "bg-gray-100 text-gray-500" : i === 2 ? "bg-orange-100 text-orange-600" : "bg-gray-50 text-gray-400"}`}>
                        {i + 1}
                      </span>
                      <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center text-xs font-bold flex-shrink-0">
                        {leader.avatar ? <img src={leader.avatar} alt="" className="w-full h-full rounded-full object-cover" /> : leader.username.charAt(0).toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium text-gray-900 truncate">{leader.username}</div>
                        <div className="text-xs text-gray-400">
                          声望 {leader.reputation} · {leader._count.endorsementsReceived} 推荐
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-6 text-gray-400 text-sm">还没有意见领袖<br/>参与讨论，发表优质观点即可上榜</div>
              )}
            </div>

            {/* Quick Links */}
            <div className="border border-gray-200 rounded-xl p-5">
              <h2 className="font-semibold text-gray-900 mb-3">快速入口</h2>
              <div className="space-y-2">
                <Link href="/topics/new" className="block w-full text-center bg-gray-900 text-white py-2 rounded-lg hover:bg-gray-800 transition-colors text-sm font-medium">
                  发布新议题
                </Link>
                <Link href="/" className="block w-full text-center border border-gray-300 text-gray-700 py-2 rounded-lg hover:bg-gray-50 transition-colors text-sm">
                  浏览全部议题
                </Link>
              </div>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
