// simple per-store cart in localStorage
const K = s => "tdz_cart_" + s;
export const getCart = s => { try { return JSON.parse(localStorage.getItem(K(s)) || "[]"); } catch { return []; } };
export const setCart = (s, c) => { localStorage.setItem(K(s), JSON.stringify(c.slice(0, 20))); window.dispatchEvent(new Event("tdz-cart")); };
export function addToCart(s, it) {
  const c = getCart(s), i = c.findIndex(x => x.product === it.product && (x.variant || "") === (it.variant || ""));
  if (i >= 0) c[i].qty = Math.min(50, c[i].qty + it.qty); else c.push(it);
  setCart(s, c);
}
