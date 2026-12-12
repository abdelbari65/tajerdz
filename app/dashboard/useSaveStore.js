"use client";
import { toast } from "@/lib/toast";
import { useState } from "react";
import { supabase, errMsg } from "@/lib/supabase";
import { useStore } from "./StoreContext";
// shared form state + save for store columns
export function useSaveStore(fields) {
  const { store, reload } = useStore();
  const [v, setV] = useState(() => Object.fromEntries(fields.map(([k, d]) => [k, store[k] ?? d])));
  const [busy, setBusy] = useState(false), [msg, setMsg] = useState(""), [err, setErr] = useState("");
  const set = (k, val) => setV(x => ({ ...x, [k]: val }));
  async function save(row) {
    setBusy(true); setMsg(""); setErr("");
    const { error } = await supabase.from("stores").update(row || v).eq("id", store.id);
    setBusy(false);
    if (error) setErr(errMsg(error)); else { (setMsg("تم الحفظ"), toast("تم الحفظ")); reload(); setTimeout(() => setMsg(""), 2500); }
  }
  return { v, set, save, busy, msg, err, setErr };
}
