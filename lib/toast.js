"use client";
// Small confirmation messages in the corner: toast("تم الحفظ") or toast("حُذف", { action: ["تراجع", fn] })
export const toast = (msg, opts = {}) => { if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("tj-toast", { detail: { msg, ...opts } })); };
