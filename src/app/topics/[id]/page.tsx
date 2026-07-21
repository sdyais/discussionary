"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Navbar from "@/components/Navbar";

interface UserInfo { id: string; username: string; avatar: string; reputation: number; }
interface MediaItem { type: string; url: string; }

interface Comment {
  id: string; content: string; stance: string; depth: number; media?: string;
  createdAt: string; author: UserInfo; parentId: string | null;
  replies?: Comment[]; _count: { votes: number; citationsGiven: number };
}

interface OpinionLeader { user: UserInfo; endorsementCount: number; }

interface Topic {
  id: string; title: string; description: string; tags: string; media?: string;
  stance: string; viewCount: number; createdAt: string; author: UserInfo;
  opinionLeaders?: OpinionLeader[]; totalEndorsements?: number;
  _count: { comments: number; votes: number };
}

function MediaDisplay({ mediaStr }: { mediaStr?: string }) {
  if (!mediaStr) return null;
  try {
    const items: MediaItem[] = JSON.parse(mediaStr);
    if (!items.length) return null;
    return (
      <div className="flex gap-2 mt-3 flex-wrap">
        {items.map((item, i) => (
          <div key={i} className="relative group">
            {item.type === "video" ? (
              <video src={item.url} controls className="max-h-48 rounded-lg border border-gray-200" />
            ) : (
              <img src={item.url} alt="" className="max-h-48 rounded-lg border border-gray-200 object-cover cursor-pointer hover:opacity-90 transition-opacity"
                onClick={() => window.open(item.url, "_blank")} />
            )}
          </div>
        ))}
      </div>
    );
  } catch { return null; }
}

function StanceBadge({ stance }: { stance: string }) {
  const map: Record<string, { label: string; color: string }> = {
    neutral: { label: "中立", color: "bg-gray-100 text-gray-600" },
    for: { label: "正方", color: "bg-green-50 text-green-600" },
    against: { label: "反方", color: "bg-red-50 text-red-600" },
    explore: { label: "探索", color: "bg-blue-50 text-blue-600" },
  };
  const m = map[stance] || map.neutral;
  return <span className={`text-xs px-2 py-0.5 rounded-full ${m.color}`}>{m.label}</span>;
}

function formatDate(dateStr: string) {
  const d = new Date(dateStr);
  return d.toLocaleDateString("zh-CN", { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

function ConfettiEffect() {
  useEffect(() => {
    const colors = ["#FF6B6B", "#4ECDC4", "#45B7D1", "#96CEB4", "#FFEAA7", "#DDA0DD"];
    const particles = Array.from({ length: 20 }, (_, i) => {
      const el = document.createElement("div");
      el.style.cssText = `
        position: fixed; left: ${Math.random() * 100}vw; top: -10px; z-index: 9999; pointer-events: none;
        width: ${Math.random() * 8 + 4}px; height: ${Math.random() * 8 + 4}px;
        background: ${colors[i % colors.length]}; border-radius: ${Math.random() > 0.5 ? "50%" : "2px"};
        animation: confetti-fall ${Math.random() * 2 + 1.5}s ease-out forwards;
        animation-delay: ${Math.random() * 0.3}s;
      `;
      return el;
    });
    particles.forEach((p) => document.body.appendChild(p));
    setTimeout(() => particles.forEach((p) => p.remove()), 3000);
  }, []);
  return null;
}

export default function TopicPage() {
  const params = useParams();
  const [topic, setTopic] = useState<Topic | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [user, setUser] = useState<UserInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [commentForm, setCommentForm] = useState({ content: "", stance: "neutral" });
  const [commentMedia, setCommentMedia] = useState<MediaItem[]>([]);
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [replyContent, setReplyContent] = useState("");
  const [replyMedia, setReplyMedia] = useState<MediaItem[]>([]);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const [endorsedUsers, setEndorsedUsers] = useState<Set<string>>(new Set());
  const [supportedComments, setSupportedComments] = useState<Set<string>>(new Set());

  useEffect(() => {
    fetch("/api/auth/me").then((r) => r.json()).then((d) => { if (d.ok) setUser(d.data.user); }).catch(() => {});
  }, []);

  const fetchTopic = useCallback(() => {
    fetch(`/api/topics/${params.id}`).then((r) => r.json()).then((d) => {
      if (d.ok) setTopic(d.data.topic);
    }).catch(() => {});
  }, [params.id]);

  const fetchComments = useCallback(() => {
    fetch(`/api/comments?topicId=${params.id}`).then((r) => r.json()).then((d) => {
      if (d.ok) setComments(d.data.comments);
    }).catch(() => {});
  }, [params.id]);

  useEffect(() => {
    Promise.all([fetchTopic(), fetchComments()]).finally(() => setLoading(false));
  }, [fetchTopic, fetchComments]);

  const readFileAsBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  const handleMediaSelect = async (e: React.ChangeEvent<HTMLInputElement>, setter: (m: MediaItem[]) => void, existing: MediaItem[]) => {
    const files = Array.from(e.target.files || []);
    if (files.length + existing.length > 3) return setError("最多上传 3 个文件");
    if (files.some((f) => f.size > 2 * 1024 * 1024)) return setError("每个文件不能超过 2MB");

    const items: MediaItem[] = [];
    for (const file of files) {
      const url = await readFileAsBase64(file);
      items.push({ type: file.type.startsWith("video/") ? "video" : "image", url });
    }
    setter([...existing, ...items]);
    setError("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSubmitting(true); setError("");

    const res = await fetch("/api/comments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        content: commentForm.content,
        topicId: params.id,
        stance: commentForm.stance,
        media: commentMedia,
      }),
    });
    const data = await res.json();
    if (data.ok) {
      setCommentForm({ content: "", stance: "neutral" });
      setCommentMedia([]);
      setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 3000);
      fetchComments();
    } else {
      setError(data.error || "评论失败");
    }
    setSubmitting(false);
  };

  const handleReply = async (parentId: string) => {
    if (!user || !replyContent.trim()) return;
    setSubmitting(true); setError("");

    const res = await fetch("/api/comments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: replyContent, topicId: params.id, parentId, media: replyMedia }),
    });
    const data = await res.json();
    if (data.ok) {
      setReplyTo(null); setReplyContent(""); setReplyMedia([]);
      setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 3000);
      fetchComments();
    } else {
      setError(data.error || "回复失败");
    }
    setSubmitting(false);
  };

  const handleVote = async (value: number) => {
    if (!user) return;
    const res = await fetch("/api/votes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ value, topicId: params.id }),
    });
    const d = await res.json();
    if (d.ok) fetchTopic();
  };

  const handleEndorse = async (endorsedId: string) => {
    if (!user) return;
    const res = await fetch("/api/endorsements", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ endorsedId, topicId: params.id }),
    });
    const d = await res.json();
    if (d.ok) {
      fetchTopic();
      setEndorsedUsers((prev) => {
        const next = new Set(prev);
        if (d.data.action === "created") next.add(endorsedId);
        else next.delete(endorsedId);
        return next;
      });
    }
  };

  const handleSupport = async (commentId: string) => {
    if (!user) return;
    const res = await fetch("/api/citations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ commentId }),
    });
    const d = await res.json();
    if (d.ok) {
      fetchComments();
      setSupportedComments((prev) => {
        const next = new Set(prev);
        if (d.data.action === "created") next.add(commentId);
        else next.delete(commentId);
        return next;
      });
    }
  };

  if (loading) return (
    <>
      <Navbar />
      <div className="flex items-center justify-center min-h-[50vh] text-gray-400">加载中...</div>
    </>
  );

  if (!topic) return (
    <>
      <Navbar />
      <div className="max-w-3xl mx-auto px-4 py-12 text-center text-gray-400">议题不存在</div>
    </>
  );

  return (
    <>
      {showConfetti && <ConfettiEffect />}
      <Navbar />
      <main className="max-w-4xl mx-auto px-4 py-6">
        {/* Topic */}
        <article className="mb-8">
          <div className="flex items-center gap-2 mb-3">
            <StanceBadge stance={topic.stance} />
            {topic.tags?.split(",").filter(Boolean).map((t) => (
              <span key={t} className="text-xs px-2 py-0.5 rounded-full bg-blue-50 text-blue-600">{t.trim()}</span>
            ))}
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-3">{topic.title}</h1>
          <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">{topic.description}</p>
          <MediaDisplay mediaStr={topic.media} />
          <div className="flex items-center gap-4 mt-4 text-sm text-gray-400">
            <span className="flex items-center gap-1">👤 {topic.author.username}</span>
            <span>{formatDate(topic.createdAt)}</span>
            <span className="flex items-center gap-1">💬 {topic._count.comments}</span>
            <span className="flex items-center gap-1">👁 {topic.viewCount}</span>
          </div>

          {/* Vote & Endorse */}
          <div className="flex items-center gap-3 mt-4">
            <button onClick={() => handleVote(1)} className="flex items-center gap-1 px-3 py-1.5 border border-gray-200 rounded-lg hover:bg-gray-50 text-sm transition-all active:scale-95">
              👍 支持 <span className="text-gray-400">{topic._count.votes}</span>
            </button>
          </div>

          {/* Opinion Leaders */}
          {topic.opinionLeaders && topic.opinionLeaders.length > 0 && (
            <div className="mt-6 p-4 bg-gradient-to-r from-yellow-50 to-orange-50 border border-yellow-100 rounded-xl">
              <h3 className="text-sm font-semibold text-yellow-800 mb-3 flex items-center gap-1">
                🏆 意见领袖 · 本议题受推荐参与者
              </h3>
              <div className="flex flex-wrap gap-2">
                {topic.opinionLeaders.slice(0, 5).map((ol) => (
                  <div key={ol.user.id} className="flex items-center gap-1.5 bg-white px-3 py-1.5 rounded-full border border-yellow-200 text-sm">
                    <span className="font-medium text-gray-900">{ol.user.username}</span>
                    <span className="text-xs text-yellow-600">✦ {ol.endorsementCount}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </article>

        {/* Comments Section */}
        <section>
          <h2 className="text-lg font-semibold mb-4">讨论区 · {comments.length} 条评论</h2>

          {/* Comment Form */}
          {user ? (
            <form onSubmit={handleSubmit} className="mb-8 p-4 border border-gray-200 rounded-xl">
              {error && <div className="mb-3 p-3 bg-red-50 text-red-600 text-sm rounded-lg animate-shake">{error}</div>}

              {/* Stance selector */}
              <div className="flex gap-2 mb-3">
                {[{ v: "neutral", l: "中立" }, { v: "for", l: "正方" }, { v: "against", l: "反方" }, { v: "explore", l: "探索" }].map((s) => (
                  <button key={s.v} type="button" onClick={() => setCommentForm({ ...commentForm, stance: s.v })}
                    className={`px-3 py-1 text-xs rounded-full border transition-all ${commentForm.stance === s.v ? "bg-gray-900 text-white border-gray-900" : "border-gray-200 text-gray-500 hover:border-gray-300"}`}>
                    {s.l}
                  </button>
                ))}
              </div>

              <textarea required rows={3} placeholder="发表你的观点..." maxLength={5000}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-gray-900 resize-y transition-all"
                value={commentForm.content} onChange={(e) => setCommentForm({ ...commentForm, content: e.target.value })} />

              {/* Media upload */}
              <div className="flex items-center gap-2 mt-2">
                <label className="flex items-center gap-1 px-3 py-1.5 border border-gray-200 rounded-lg text-xs text-gray-500 cursor-pointer hover:bg-gray-50 transition-colors">
                  📷 添加图片/视频
                  <input type="file" accept="image/*,video/*" multiple className="hidden" onChange={(e) => handleMediaSelect(e, setCommentMedia, commentMedia)} />
                </label>
                {commentMedia.length > 0 && <span className="text-xs text-gray-400">{commentMedia.length} 个文件</span>}
                {commentMedia.length > 0 && <button type="button" onClick={() => setCommentMedia([])} className="text-xs text-red-500 hover:text-red-700">清除</button>}
              </div>
              {commentMedia.length > 0 && <MediaDisplay mediaStr={JSON.stringify(commentMedia)} />}

              <div className="flex justify-end mt-2">
                <button type="submit" disabled={submitting}
                  className="px-4 py-1.5 bg-gray-900 text-white text-sm rounded-lg hover:bg-gray-800 transition-all disabled:opacity-50 active:scale-95">
                  {submitting ? "发表中..." : "发表评论"}
                </button>
              </div>
            </form>
          ) : (
            <div className="mb-8 p-4 bg-gray-50 rounded-xl text-center text-sm text-gray-500 animate-fade-in">
              <Link href="/auth/login" className="text-gray-900 font-medium hover:underline">登录</Link> 后即可参与讨论
            </div>
          )}

          {/* Comments */}
          {comments.length === 0 ? (
            <div className="text-center py-12 text-gray-400 animate-fade-in">还没有评论，来说两句吧</div>
          ) : (
            <div className="space-y-4">
              {comments.map((comment, idx) => (
                <div key={comment.id} className="p-4 border border-gray-200 rounded-xl animate-slide-in" style={{ animationDelay: `${idx * 50}ms` }}>
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-6 h-6 rounded-full bg-gray-200 flex items-center justify-center text-[10px] font-bold">
                      {comment.author.avatar ? <img src={comment.author.avatar} alt="" className="w-full h-full rounded-full object-cover" /> : comment.author.username.charAt(0).toUpperCase()}
                    </div>
                    <span className="text-sm font-medium text-gray-900">{comment.author.username}</span>
                    <StanceBadge stance={comment.stance} />
                    {comment.author.reputation > 0 && <span className="text-xs text-yellow-600">✦ {comment.author.reputation}</span>}
                    <span className="text-xs text-gray-400">{formatDate(comment.createdAt)}</span>
                  </div>
                  <div className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed mb-2">
                    {comment.content}
                  </div>
                  <MediaDisplay mediaStr={comment.media} />

                  <div className="flex items-center gap-3 text-xs text-gray-400 mt-2">
                    <button onClick={() => handleVote(1)} className="flex items-center gap-1 hover:text-gray-600 transition-colors">
                      👍 {comment._count.votes}
                    </button>
                    <button onClick={() => handleSupport(comment.id)}
                      className={`flex items-center gap-1 transition-colors ${supportedComments.has(comment.id) ? "text-green-600" : "hover:text-gray-600"}`}>
                      💡 援引 · {comment._count.citationsGiven}
                    </button>
                    <button onClick={() => handleEndorse(comment.author.id)}
                      className={`flex items-center gap-1 transition-colors ${endorsedUsers.has(comment.author.id) ? "text-yellow-600" : "hover:text-gray-600"}`}>
                      ⭐ 推荐
                    </button>
                    {user && (
                      <button onClick={() => setReplyTo(replyTo === comment.id ? null : comment.id)}
                        className="hover:text-gray-600 transition-colors">
                        💬 回复
                      </button>
                    )}
                  </div>

                  {/* Reply form */}
                  {replyTo === comment.id && (
                    <div className="mt-3 pl-4 border-l-2 border-gray-200 animate-slide-in">
                      <textarea rows={2} placeholder="写下你的回复..." maxLength={5000}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-gray-900 resize-y"
                        value={replyContent} onChange={(e) => setReplyContent(e.target.value)} />
                      <div className="flex items-center gap-2 mt-1">
                        <label className="flex items-center gap-1 px-2 py-1 border border-gray-200 rounded text-xs text-gray-500 cursor-pointer hover:bg-gray-50">
                          📷 图片
                          <input type="file" accept="image/*" className="hidden" onChange={async (e) => {
                            const files = Array.from(e.target.files || []);
                            if (files.length) {
                              const url = await readFileAsBase64(files[0]);
                              setReplyMedia([...replyMedia, { type: "image", url }]);
                            }
                          }} />
                        </label>
                        <div className="flex-1" />
                        <button onClick={() => { setReplyTo(null); setReplyContent(""); setReplyMedia([]); }}
                          className="text-xs text-gray-500 hover:text-gray-700">取消</button>
                        <button onClick={() => handleReply(comment.id)} disabled={submitting}
                          className="px-3 py-1 bg-gray-900 text-white text-xs rounded-lg hover:bg-gray-800 disabled:opacity-50 active:scale-95 transition-all">
                          {submitting ? "发送中..." : "发送"}
                        </button>
                      </div>
                      {replyMedia.length > 0 && <div className="mt-1 flex gap-1"><span className="text-xs text-gray-400">{replyMedia.length} 个文件</span>
                        <button onClick={() => setReplyMedia([])} className="text-xs text-red-500">清除</button></div>}
                    </div>
                  )}

                  {/* Replies */}
                  {comment.replies && comment.replies.length > 0 && (
                    <div className="mt-3 pl-4 border-l-2 border-gray-200 space-y-3">
                      {comment.replies.map((reply) => (
                        <div key={reply.id} className="py-2 animate-fade-in">
                          <div className="flex items-center gap-2 mb-1">
                            <div className="w-5 h-5 rounded-full bg-gray-200 flex items-center justify-center text-[9px] font-bold">
                              {reply.author.username.charAt(0).toUpperCase()}
                            </div>
                            <span className="text-sm font-medium text-gray-900">{reply.author.username}</span>
                            <StanceBadge stance={reply.stance} />
                            {reply.author.reputation > 0 && <span className="text-xs text-yellow-600">✦ {reply.author.reputation}</span>}
                            <span className="text-xs text-gray-400">{formatDate(reply.createdAt)}</span>
                          </div>
                          <div className="text-sm text-gray-700 whitespace-pre-wrap">{reply.content}</div>
                          <MediaDisplay mediaStr={reply.media} />
                          <div className="flex items-center gap-2 text-xs text-gray-400 mt-1">
                            <span>👍 {reply._count.votes}</span>
                            <button onClick={() => handleEndorse(reply.author.id)}
                              className={`hover:text-gray-600 transition-colors ${endorsedUsers.has(reply.author.id) ? "text-yellow-600" : ""}`}>
                              ⭐ 推荐
                            </button>
                            <button onClick={() => handleSupport(reply.id)}
                              className={`hover:text-gray-600 transition-colors ${supportedComments.has(reply.id) ? "text-green-600" : ""}`}>
                              💡 援引 · {reply._count.citationsGiven}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </>
  );
}
