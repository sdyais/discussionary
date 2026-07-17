"use client";

import Link from "next/link";
import { useState, useEffect } from "react";

interface UserInfo {
  id: string;
  username: string;
  reputation: number;
}

export default function Navbar() {
  const [user, setUser] = useState<UserInfo | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => {
        if (d.ok) setUser(d.data.user);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
  };

  return (
    <nav className="border-b border-gray-200 bg-white sticky top-0 z-50">
      <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
        <Link href="/" className="text-lg font-bold text-gray-900 flex items-center gap-1.5">
          <span className="text-xl">🗣</span> 议义
        </Link>

        <div className="flex items-center gap-4 text-sm">
          <Link
            href="/topics/new"
            className="bg-gray-900 text-white px-4 py-1.5 rounded-lg hover:bg-gray-800 transition-colors font-medium"
          >
            发布议题
          </Link>
          {loading ? (
            <span className="text-gray-400">加载中...</span>
          ) : user ? (
            <div className="flex items-center gap-3">
              <Link href="/profile" className="text-gray-600 hover:text-gray-900">
                {user.username}
              </Link>
              <button
                onClick={handleLogout}
                className="text-gray-400 hover:text-gray-600"
              >
                退出
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <Link href="/auth/login" className="text-gray-600 hover:text-gray-900">
                登录
              </Link>
              <Link
                href="/auth/register"
                className="bg-gray-900 text-white px-3 py-1 rounded-lg hover:bg-gray-800 transition-colors"
              >
                注册
              </Link>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}
