"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Navbar from "@/components/Navbar";

interface UserInfo {
  id: string;
  username: string;
  avatar: string;
  reputation: number;
}

interface Comment {
  id: string;
  content: string;
  stance: string;
  depth: number;
  createdAt: string;
  author: UserInfo;
  parentId: string | null;
  replies?: Comment[];
  _count: { votes: number };
}

interface Topic {
  id: string;
  title: string;
  description: string;
  tags: string;
  stance: string;
  viewCount: number;
  createdAt: string;
  author: UserInfo;
  _count: { comments: number; votes: number };
}

export default function TopicPage() {
  const params = useParams();
  const [topic, setTopic] = useState<Topic | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [user, setUser] = useState<UserInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [commentForm, setCommentForm] = useState({ content: "", stance: "neutral" });
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [replyContent, setReplyContent] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => { if (d.ok) setUser(d.data.user); })
      .catch(() => {});
  }, []);

  const fetchTopic = useCallback(() => {
    fetch(`/api/topics/${params.id}`)
      .then((r) => r.json())
      .then((d) => { if (d.ok) setTopic(d.data.topic); })
      .catch(() => {});
  }, [params.id]);

  const fetchComments = useCallback(() => {
    fetch(`/api/comments?topicId=${params.id}`)
      .then((r) => r.json())
      .then((d) => { if (d.ok) setComments(d.data.comments); })
      .catch(() => {});
  }, [params.id]);

  useEffect(() => {
    Promise.all([fetchTopic(), fetchComments()]).finally(() => setLoading(false));
  }, [fetchTopic, fetchComments]);

  const handleComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSubmitting(true);
    setError("");

    const res = await fetch("/api/comments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: commentForm.content, topicId: params.id, stance: commentForm.stance }),
    });
    const data = await res.json();
    if (data.ok) {
      setCommentForm({ content: "", stance: "neutral" });
      fetchComments();
    } else {
      setError(data.error || "评论失败");
    }
    setSubmitting(false);
  };

  const handleReply = async (parentId: string) => {
    if (!user || !replyContent.trim()) return;
    setSubmitting(true);
    setError("");

    const res = await fetch("/api/comments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: replyContent, topicId: params.id, parentId }),
    });
    const data = await res.json();
    if (data.ok) {
      setReplyTo(null);
      setReplyContent("");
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
    const data = await res.json();
    if (data.ok) fetchTopic();
  };

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString("zh-CN", {
      year: "numeric", month: "short", day: "numeric",
      hour: "2-digit", minute: "2-digit",
    });
  };

  const stanceBadge = (stance: string) => {
    const map: Record<string, { label: string; color: string }> = {
      neutral: { label: "中立", color: "bg-gray-100 text-gray-600" },
      for: { label: "正方", color: "bg-green-50 text-green-600" },
      against: { label: "反方", color: "bg-red-50 text-red-600" },
      explore: { label: "探索", color: "bg-blue-50 text-blue-600" },
    };
    const m = map[stance] || map.neutral;
    return <span className={`text-xs px-2 py-0.5 rounded-full ${m.color}`}>{m.label}</span>;
  };

  if (loading) {
    return (
      <>
        <Navbar />
        <div className="flex items-center justify-center min-h-[50vh] text-gray-400">加载中...</div>
      </>
    );
  }

  if (!topic) {
    return (
      <>
        <Navbar />
        <div className="max-w-3xl mx-auto px-4 py-12 text-center text-gray-400">议题不存在</div>
      </>
    );
  }

  return (
    <>
      <Navbar />
      <main className="max-w-3xl mx-auto px-4 py-6">
        {/* Topic */}
        <article className="mb-8">
          <div className="flex items-center gap-2 mb-3">
            {stanceBadge(topic.stance)}
            <Link href="/" className="text-xs text-gray-400 hover:text-gray-600">← 返回列表</Link>
          </div>
          <h1 className="text-2xl font-bold mb-3">{topic.title}</h1>
          <div className="flex items-center gap-3 text-sm text-gray-500 mb-4">
            <span>{topic.author.username}</span>
            <span>·</span>
            <span>{formatDate(topic.createdAt)}</span>
            <span>·</span>
            <span>👁 {topic.viewCount} 次浏览</span>
          </div>
          {topic.tags && (
            <div className="flex gap-2 mb-4">
              {topic.tags.split(",").filter(Boolean).map((t) => (
                <span key={t} className="text-xs px-2 py-0.5 rounded-full bg-blue-50 text-blue-600">
                  {t.trim()}
                </span>
              ))}
            </div>
          )}
          <div className="prose prose-sm max-w-none text-gray-700 whitespace-pre-wrap leading-relaxed">
            {topic.description}
          </div>

          {/* Vote buttons */}
          <div className="flex items-center gap-3 mt-6 pt-4 border-t border-gray-100">
            <button
              onClick={() => handleVote(1)}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-green-50 text-green-700 hover:bg-green-100 transition-colors text-sm"
              title="赞同"
            >
              👍 赞同
            </button>
            <button
              onClick={() => handleVote(-1)}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-50 text-red-700 hover:bg-red-100 transition-colors text-sm"
              title="反对"
            >
              👎 反对
            </button>
            <span className="text-sm text-gray-400">{topic._count.votes} 票</span>
          </div>
        </article>

        {/* Comments Section */}
        <section className="border-t border-gray-200 pt-8">
          <h2 className="text-lg font-semibold mb-6">
            讨论 ({comments.length})
          </h2>

          {/* Comment form */}
          {user ? (
            <form onSubmit={handleComment} className="mb-8 p-4 bg-gray-50 rounded-xl border border-gray-200">
              {error && (
                <div className="mb-3 p-2 bg-red-50 text-red-600 text-sm rounded-lg">{error}</div>
              )}
              <div className="flex gap-3 mb-3">
                {["neutral", "for", "against"].map((s) => (
                  <label key={s} className="flex items-center gap-1 text-sm">
                    <input
                      type="radio"
                      name="commentStance"
                      value={s}
                      checked={commentForm.stance === s}
                      onChange={(e) => setCommentForm({ ...commentForm, stance: e.target.value })}
                      className="accent-gray-900"
                    />
                    {s === "neutral" ? "中立" : s === "for" ? "正方" : "反方"}
                  </label>
                ))}
              </div>
              <textarea
                required
                rows={3}
                placeholder="发表你的观点..."
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-gray-900 resize-y"
                value={commentForm.content}
                onChange={(e) => setCommentForm({ ...commentForm, content: e.target.value })}
              />
              <div className="flex justify-end mt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-1.5 bg-gray-900 text-white text-sm rounded-lg hover:bg-gray-800 transition-colors disabled:opacity-50"
                >
                  {submitting ? "发表中..." : "发表评论"}
                </button>
              </div>
            </form>
          ) : (
            <div className="mb-8 p-4 bg-gray-50 rounded-xl text-center text-sm text-gray-500">
              <Link href="/auth/login" className="text-gray-900 font-medium hover:underline">登录</Link> 后即可参与讨论
            </div>
          )}

          {/* Comments */}
          {comments.length === 0 ? (
            <div className="text-center py-8 text-gray-400">还没有评论，来说两句吧</div>
          ) : (
            <div className="space-y-4">
              {comments.map((comment) => (
                <div key={comment.id} className="p-4 border border-gray-200 rounded-xl">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-sm font-medium text-gray-900">{comment.author.username}</span>
                    {stanceBadge(comment.stance)}
                    <span className="text-xs text-gray-400">{formatDate(comment.createdAt)}</span>
                  </div>
                  <div className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed mb-2">
                    {comment.content}
                  </div>
                  <div className="flex items-center gap-3 text-xs text-gray-400">
                    <span>👍 {comment._count.votes}</span>
                    {user && (
                      <button
                        onClick={() => setReplyTo(replyTo === comment.id ? null : comment.id)}
                        className="hover:text-gray-600"
                      >
                        回复
                      </button>
                    )}
                  </div>

                  {/* Reply form */}
                  {replyTo === comment.id && (
                    <div className="mt-3 pl-4 border-l-2 border-gray-200">
                      <textarea
                        rows={2}
                        placeholder="写下你的回复..."
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-gray-900 resize-y"
                        value={replyContent}
                        onChange={(e) => setReplyContent(e.target.value)}
                      />
                      <div className="flex justify-end gap-2 mt-1">
                        <button
                          onClick={() => { setReplyTo(null); setReplyContent(""); }}
                          className="text-xs text-gray-500 hover:text-gray-700"
                        >
                          取消
                        </button>
                        <button
                          onClick={() => handleReply(comment.id)}
                          disabled={submitting}
                          className="px-3 py-1 bg-gray-900 text-white text-xs rounded-lg hover:bg-gray-800 disabled:opacity-50"
                        >
                          {submitting ? "发送中..." : "发送"}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Replies */}
                  {comment.replies && comment.replies.length > 0 && (
                    <div className="mt-3 pl-4 border-l-2 border-gray-200 space-y-3">
                      {comment.replies.map((reply) => (
                        <div key={reply.id} className="py-2">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-sm font-medium text-gray-900">{reply.author.username}</span>
                            {stanceBadge(reply.stance)}
                            <span className="text-xs text-gray-400">{formatDate(reply.createdAt)}</span>
                          </div>
                          <div className="text-sm text-gray-700 whitespace-pre-wrap">{reply.content}</div>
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
