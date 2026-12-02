"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { apiClient } from "@/lib/apiClient";

type Notice = { _id: string; title: string; message?: string; kind: string; link?: string; createdAt: string; read: boolean };
export default function NotificationsPage() {
  const [items, setItems] = useState<Notice[]>([]); const [loading, setLoading] = useState(true); const [error, setError] = useState("");
  const refresh = useCallback(async () => { try { const result = await apiClient("/api/notifications"); setItems(result.notifications || []); setError(""); } catch (e: any) { setError(e.message || "Could not load notifications"); } finally { setLoading(false); } }, []);
  useEffect(() => { refresh(); }, [refresh]);
  async function markRead(item: Notice) { if (item.read) return; try { await apiClient(`/api/notifications/${item._id}/read`, { method: "POST" }); setItems(current => current.map(row => row._id === item._id ? { ...row, read: true } : row)); } catch (e: any) { setError(e.message || "Could not mark notification as read"); } }
  return <main className="mx-auto max-w-4xl px-5 py-8 sm:px-8 sm:py-10"><p className="text-xs font-semibold uppercase tracking-[.18em] text-teal-700">Updates</p><h1 className="mt-2 text-3xl font-semibold tracking-tight">Notifications</h1><p className="mt-2 text-sm text-black/55 dark:text-white/55">Academic updates for your class.</p>
    {error && <p role="alert" className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    {loading ? <p className="py-16 text-center text-sm text-black/50">Loading notifications…</p> : items.length ? <div className="mt-7 divide-y divide-black/[.06] rounded-2xl border border-black/[.08] bg-white dark:divide-white/[.08] dark:border-white/[.08] dark:bg-white/[.035]">{items.map(item => <article key={item._id} className={`flex gap-4 p-5 ${item.read ? "opacity-70" : ""}`}><span className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${item.read ? "bg-black/15 dark:bg-white/20" : "bg-teal-600"}`} /><div className="min-w-0 flex-1"><h2 className="font-medium">{item.title}</h2>{item.message && <p className="mt-1 text-sm text-black/55 dark:text-white/55">{item.message}</p>}<p className="mt-2 text-xs text-black/40 dark:text-white/40">{new Date(item.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" })}</p><div className="mt-3 flex gap-4 text-xs font-medium text-teal-800 dark:text-teal-200">{item.link && <Link onClick={() => markRead(item)} href={item.link}>Open</Link>}{!item.read && <button onClick={() => markRead(item)}>Mark as read</button>}</div></div></article>)}</div> : <div className="mt-7 rounded-2xl border border-dashed border-black/15 px-6 py-14 text-center dark:border-white/15"><h2 className="font-medium">You’re all caught up</h2><p className="mt-2 text-sm text-black/50">New academic updates will show here.</p></div>}</main>;
}
