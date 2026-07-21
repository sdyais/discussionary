"use client";

import Link from "next/link";
import { useState, useEffect } from "react";

interface UserInfo { id: string; username: string; reputation: number; }

export default function Navbar() {
  const [user, setUser] = useState<UserInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => { if (d.ok) setUser(d.data.user); })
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
        <Link href="/" className="text-lg font-bold text-gray-900 flex items-center gap-1.5 hover:opacity-80 transition-opacity">
          <span className="text-xl">🗣</span> 议义
        </Link>

        <div className="flex items-center gap-3 text-sm">
          <Link href="/community" className="text-gray-500 hover:text-gray-900 transition-colors hidden sm:inline">
            🗣 社区
          </Link>
          <Link href="/topics/new" className="bg-gray-900 text-white px-4 py-1.5 rounded-lg hover:bg-gray-800 transition-all font-medium active:scale-95">
            发布议题
          </Link>
          {loading ? (
            <div className="w-8 h-8 rounded-full bg-gray-100 animate-pulse" />
          ) : user ? (
            <div className="flex items-center gap-3">
              <Link href="/profile" className="flex items-center gap-1.5 text-gray-600 hover:text-gray-900 transition-colors">
                <span className="w-6 h-6 rounded-full bg-gray-200 flex items-center justify-center text-[10px] font-bold">
                  {user.username.charAt(0).toUpperCase()}
                </span>
                <span className="hidden sm:inline">{user.username}</span>
                {user.reputation > 0 && <span className="text-xs text-yellow-600">✦{user.reputation}</span>}
              </Link>
              <button onClick={handleLogout} className="text-gray-400 hover:text-gray-600 text-xs transition-colors">
                退出
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <Link href="/auth/login" className="text-gray-600 hover:text-gray-900 transition-colors">
                登录
              </Link>
              <Link href="/auth/register" className="bg-gray-900 text-white px-3 py-1 rounded-lg hover:bg-gray-800 transition-all active:scale-95">
                注册
              </Link>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}
