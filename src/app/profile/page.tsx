"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Navbar from "@/components/Navbar";

interface UserInfo {
  id: string;
  username: string;
  email: string;
  bio: string;
  avatar: string;
  reputation: number;
  createdAt: string;
}

export default function ProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<UserInfo | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => {
        if (d.ok) setUser(d.data.user);
        else router.push("/auth/login");
      })
      .catch(() => router.push("/auth/login"))
      .finally(() => setLoading(false));
  }, [router]);

  if (loading) {
    return (
      <>
        <Navbar />
        <div className="flex items-center justify-center min-h-[50vh] text-gray-400">加载中...</div>
      </>
    );
  }

  if (!user) return null;

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString("zh-CN", {
      year: "numeric", month: "long", day: "numeric",
    });
  };

  return (
    <>
      <Navbar />
      <main className="max-w-2xl mx-auto px-4 py-10">
        <div className="bg-white border border-gray-200 rounded-xl p-8">
          <div className="flex items-center gap-4 mb-6">
            <div className="w-16 h-16 rounded-full bg-gray-200 flex items-center justify-center text-2xl text-gray-500">
              {user.username.charAt(0).toUpperCase()}
            </div>
            <div>
              <h1 className="text-xl font-bold">{user.username}</h1>
              <p className="text-sm text-gray-500">{user.email}</p>
            </div>
          </div>

          <div className="space-y-4 text-sm">
            <div className="flex items-center gap-2">
              <span className="text-gray-500 w-20">声望</span>
              <span className="font-medium">{user.reputation}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-gray-500 w-20">个人简介</span>
              <span className="text-gray-700">{user.bio || "这个人很懒，什么都没写"}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-gray-500 w-20">注册时间</span>
              <span className="text-gray-700">{formatDate(user.createdAt)}</span>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-gray-100">
            <Link
              href="/"
              className="text-sm text-gray-500 hover:text-gray-700"
            >
              ← 返回首页
            </Link>
          </div>
        </div>
      </main>
    </>
  );
}
