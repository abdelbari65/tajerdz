"use client";
// Facebook + TikTok pixels for a merchant's store
let ready = false;
export function initPixels(store) {
  if (ready || typeof window === "undefined" || !store) return;
  ready = true;
  if (store.fb_pixel && /^\d{5,20}$/.test(store.fb_pixel)) {
    /* eslint-disable */
    !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments) };
      if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = "2.0"; n.queue = []; t = b.createElement(e); t.async = !0;
      t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s) }(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
    window.fbq("init", store.fb_pixel);
    window.fbq("track", "PageView");
  }
  if (store.tiktok_pixel && /^[A-Za-z0-9]{5,30}$/.test(store.tiktok_pixel)) {
    !function (w, d, t) { w.TiktokAnalyticsObject = t; var ttq = w[t] = w[t] || [];
      ttq.methods = ["page", "track", "identify", "instances", "debug", "on", "off", "once", "ready", "alias", "group", "enableCookie", "disableCookie"];
      ttq.setAndDefer = function (t, e) { t[e] = function () { t.push([e].concat(Array.prototype.slice.call(arguments, 0))) } };
      for (var i = 0; i < ttq.methods.length; i++) ttq.setAndDefer(ttq, ttq.methods[i]);
      ttq.instance = function (t) { for (var e = ttq._i[t] || [], n = 0; n < ttq.methods.length; n++) ttq.setAndDefer(e, ttq.methods[n]); return e };
      ttq.load = function (e, n) { var i = "https://analytics.tiktok.com/i18n/pixel/events.js"; ttq._i = ttq._i || {}; ttq._i[e] = []; ttq._i[e]._u = i;
        ttq._t = ttq._t || {}; ttq._t[e] = +new Date; ttq._o = ttq._o || {}; ttq._o[e] = n || {};
        var o = d.createElement("script"); o.type = "text/javascript"; o.async = !0; o.src = i + "?sdkid=" + e + "&lib=" + t;
        var a = d.getElementsByTagName("script")[0]; a.parentNode.insertBefore(o, a) };
      ttq.load(store.tiktok_pixel); ttq.page() }(window, document, "ttq");
  }
}
export function track(event, data = {}, eventId) {
  if (typeof window === "undefined") return;
  const tt = { ViewContent: "ViewContent", InitiateCheckout: "InitiateCheckout", Purchase: "PlaceAnOrder" };
  try { window.fbq && window.fbq("track", event, { currency: "DZD", ...data }, eventId ? { eventID: eventId } : undefined); } catch {}
  try {
    window.ttq && tt[event] && window.ttq.track(tt[event], {
      currency: "DZD", value: data.value, content_id: data.content_ids?.[0], content_type: "product", content_name: data.content_name, quantity: data.num_items,
    }, eventId ? { event_id: eventId } : undefined);
  } catch {}
}

const ck = n => (typeof document === "undefined" ? null : (document.cookie.match("(^|; )" + n + "=([^;]*)") || [])[2] || null);
// browser data the server-side Conversions API needs for matching
export function trackingMeta() {
  if (typeof window === "undefined") return {};
  const q = new URLSearchParams(location.search);
  if (q.get("ttclid")) try { localStorage.setItem("ttclid", q.get("ttclid")); } catch {}
  let fbc = ck("_fbc"); if (!fbc && q.get("fbclid")) fbc = "fb.1." + Date.now() + "." + q.get("fbclid");
  let ttclid = q.get("ttclid"); try { ttclid = ttclid || localStorage.getItem("ttclid"); } catch {}
  return { fbp: ck("_fbp"), fbc, ttp: ck("_ttp"), ttclid, ua: navigator.userAgent, url: location.href.slice(0, 500) };
}
