/* 全ページ共通：言葉・参考為替・申し込みの窓・数える */
(() => {
const D = document, H = D.documentElement, Q = new URLSearchParams(location.search), MAIL = "teika.yen@gmail.com", ORG = "https://teika-yen.github.io";
const ls = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch (e) { return null; } };
if (Q.has("nocount")) ls("teika-nocount", "1");
const yen = n => "¥" + n.toLocaleString("en-US");
/* 数える（日別・本番だけ・確認用ブラウザと機械は除く）。once=1日1ブラウザ1回 */
const day = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10).replace(/-/g, "");
const can = location.hostname === "teika-yen.github.io" && ls("teika-nocount") !== "1" && !/bot|crawl|spider|preview|headless|inspectiontool|lighthouse|googleother|pagespeed/i.test(navigator.userAgent);
const count = (k, once) => { if (!can) return; const d = day(); if (once) { if (ls("teika-c-" + k) === d) return; ls("teika-c-" + k, d); } fetch("https://abacus.jasoncameron.dev/hit/teika-yen-visits/" + k + "-" + d, {keepalive: true}).catch(() => {}); };
/* 言葉：選んだもの → ページの指定 → ブラウザの言葉 */
const setL = (l, save) => { H.dataset.l = l; H.lang = l; if (save) ls("teika-lang", l); D.querySelectorAll(".lang").forEach(b => { b.textContent = l === "en" ? "日本語" : "English"; b.lang = l === "en" ? "ja" : "en"; }); D.dispatchEvent(new Event("teika-lang")); };
const T = (en, ja) => `<span class="en">${en}</span><span class="ja">${ja}</span>`, L = (en, ja) => H.dataset.l === "ja" ? ja : en;
const want = Q.get("lang");
setL(/^(en|ja)$/.test(want || "") ? want : ls("teika-lang") || H.dataset.page || (/^ja/.test(navigator.language || "") ? "ja" : "en"));
D.addEventListener("click", e => { const b = e.target.closest && e.target.closest(".lang"); if (b) setL(H.dataset.l === "en" ? "ja" : "en", true); });
/* 参考為替（欧州中央銀行の公表値・1日1回だけ取りに行く）。取れなければ何も出さない */
let fx = null; const paintFx = () => { if (!fx) return; D.querySelectorAll("[data-fx]").forEach(el => { const n = +el.dataset.fx, f = (c, s) => s + (Math.round(n * fx.rates[c] / 100) * 100).toLocaleString("en-US"); const t = `${L("about", "およそ")} ${f("USD", "US$")} · ${f("EUR", "€")} · ${f("GBP", "£")}`; if (el.textContent !== t) { el.textContent = t; el.title = L(`Reference only, rate of ${fx.date}. You pay in yen.`, `参考値（${fx.date} の為替）。お支払いは円です。`); } }); };
(async () => { try { const c = JSON.parse(ls("teika-fx") || "null"); if (c && c.day === day()) fx = c; else { const r = await fetch("https://api.frankfurter.dev/v1/latest?base=JPY&symbols=USD,EUR,GBP"); if (r.ok) { const j = await r.json(); if (j.rates && j.rates.USD) { fx = {...j, day: day()}; ls("teika-fx", JSON.stringify(fx)); } } } paintFx(); } catch (e) {} })();
D.addEventListener("teika-lang", paintFx);
/* 写す */
async function copy(t) { try { await navigator.clipboard.writeText(t); return true; } catch (e) { const a = D.createElement("textarea"); a.value = t; a.style.cssText = "position:fixed;opacity:0"; (D.querySelector("dialog[open]") || D.body).appendChild(a); a.select(); let ok = false; try { ok = D.execCommand("copy"); } catch (x) {} a.remove(); return ok; } }
/* 申し込みの窓：メールアプリが無くても申し込める。住所は最初に聞かない */
const dlg = D.createElement("dialog"); dlg.id = "rq"; dlg.setAttribute("aria-labelledby", "rqh");
dlg.innerHTML = `<form method="dialog"><button class="x" value="x">${T("Close", "閉じる")}</button><h3 id="rqh"></h3><div class="fx" data-fx="0"></div>
<p class="no">${T("Nothing is charged by writing. You get the terms and payment details by email, and the price is yours to pay for 7 days from then.", "書いた時点では、お金はかかりません。販売条件と支払先をメールでお送りし、そこから7日間、この値段をあなただけに提示します。")}</p>
<fieldset><legend>${T("How would you like to pay?", "お支払い方法")}</legend><div class="o"><label><input type="radio" name="pay" value="card" checked>${T("Card", "カード")}</label><label><input type="radio" name="pay" value="bank">${T("Bank transfer", "銀行振込")}</label></div></fieldset>
<fieldset><label class="l" for="rqc">${T("Country to ship to (optional)", "お届け先の国（空欄でも可）")}</label><input type="text" id="rqc" autocomplete="country-name" maxlength="60"></fieldset>
<a class="cta first" id="rqm">${T("Write in my email app", "メールアプリで書く")}</a><a class="cta sec" id="rqg" target="_blank" rel="noopener">${T("Write in Gmail", "Gmailで書く")}</a><button type="button" class="cta sec" id="rqy">${T("Copy the message", "文面を写す")}</button>
<div class="say" role="status" id="rqs"></div><div class="addr">${MAIL}</div><details><summary>${T("See the message first", "送る文面を見る")}</summary><pre id="rqp"></pre></details></form>`;
D.body.appendChild(dlg);
let cur = 0; const $ = i => D.getElementById(i);
const msg = () => { const pay = dlg.querySelector("[name=pay]:checked").value, c = $("rqc").value.trim(), y = yen(cur); return {s: L(`Request ${y}`, `《${y}》を申し込みます`), b: L(`I would like to pay ${y}.\n\nPayment: ${pay === "card" ? "card" : "bank transfer"}\nShip to: ${c || "(I will tell you)"}\n\nPlease send me the terms and payment details.\n`, `《${y}》を申し込みます。\n\nお支払い方法：${pay === "card" ? "カード" : "銀行振込"}\nお届け先の国：${c || "（後で伝えます）"}\n\n販売条件と支払先を送ってください。\n`)}; };
const fill = () => { if (!cur) return; const m = msg(), s = encodeURIComponent(m.s), b = encodeURIComponent(m.b); $("rqm").href = `mailto:${MAIL}?subject=${s}&body=${b}`; $("rqg").href = `https://mail.google.com/mail/?view=cm&fs=1&to=${MAIL}&su=${s}&body=${b}`; $("rqp").textContent = `To: ${MAIL}\n${m.s}\n\n${m.b}`; };
function openReq(p) { cur = p; $("rqh").textContent = yen(p); const f = dlg.querySelector(".fx"); f.dataset.fx = p; f.textContent = ""; paintFx(); $("rqs").textContent = ""; fill(); if (!dlg.open) dlg.showModal(); count("rqopen"); }
dlg.addEventListener("input", fill); D.addEventListener("teika-lang", fill);
dlg.addEventListener("click", e => { if (e.target === dlg) dlg.close(); });
["rqm", "rqg"].forEach(i => $(i).addEventListener("click", () => { count("req"); $("rqs").innerHTML = T(`Your email should have opened. If it did not, copy the message instead.`, `メールの画面が開かないときは「文面を写す」を使ってください。`); }));
$("rqy").addEventListener("click", async () => { const m = msg(), ok = await copy(`${m.s}\n\n${m.b}`); $("rqs").innerHTML = ok ? T(`Copied. Paste it into an email to ${MAIL}.`, `写しました。${MAIL} あてのメールに貼って送ってください。`) : T("Could not copy. Open the message below and select it.", "写せませんでした。下の文面を開いて選んでください。"); if (ok) count("req"); });
/* data-req＝申し込み、data-copy＝リンクを写す、data-mail＝質問・知らせの種別 */
D.addEventListener("click", async e => { const t = e.target.closest && e.target.closest("[data-req],[data-copy],[data-mail]"); if (!t) return;
  if (t.dataset.req) { e.preventDefault(); openReq(+t.dataset.req); }
  else if (t.dataset.copy) { const u = ORG + t.dataset.copy, o = t.innerHTML; if (navigator.share && matchMedia("(hover:none)").matches) { try { await navigator.share({url: u}); count("share"); } catch (x) {} return; } if (await copy(u)) { t.innerHTML = T("Link copied", "リンクを写しました"); count("share"); setTimeout(() => t.innerHTML = o, 2500); } }
  else count(t.dataset.mail); });
const mailto = (en, ja, ben, bja) => `mailto:${MAIL}?subject=${encodeURIComponent(L(en, ja))}&body=${encodeURIComponent(L(ben, bja))}`;
const mails = () => D.querySelectorAll("[data-mail]").forEach(a => { const p = a.dataset.p ? yen(+a.dataset.p) : ""; a.href = a.dataset.mail === "ask" ? mailto(`Question ${p}`.trim(), `質問 ${p}`.trim(), "My question:\n", "質問：\n") : mailto("Tell me about the next sale night", "次の販売の夜を知らせてください", "Please email me once when the next sale night is set.\n", "次の販売の夜が決まったら、一度メールをください。\n"); });
mails(); D.addEventListener("teika-lang", mails);
D.querySelectorAll("details[data-faq]").forEach(d => d.addEventListener("toggle", () => d.open && count("faq", true)));
window.Teika = {T, L, yen, count, openReq, paintFx, copy, mails};
/* 値段1つのページ：来た人と来た元をトップと同じ物差しで数える */
if (D.body.dataset.pp) { count("pp"); const d = day(); if (can && ls("teika-v-day") !== d) { ls("teika-v-day", d); count("uniq"); if (!ls("teika-v-ever")) count("new"); ls("teika-v-ever", "1"); let r = ""; try { r = new URL(D.referrer).hostname; } catch (e) {} const m = [[/(^|\.)(x|twitter|t)\.co(m)?$/, "x"], [/threads/, "threads"], [/instagram/, "instagram"], [/bsky/, "bsky"], [/mastodon|mstdn/, "mstdn"], [/tumblr/, "tumblr"], [/ycombinator/, "hn"], [/google/, "google"], [/bing/, "bing"], [/duckduckgo/, "ddg"]].find(x => x[0].test(r)); count("src-" + (Q.get("ref") || (!r || r === location.hostname ? "direct" : m ? m[1] : "other")).replace(/[^a-z0-9]/gi, "").slice(0, 16).toLowerCase()); }
  count("views"); const act = () => { if (ls("teika-a-day") === d) return; ls("teika-a-day", d); count("act"); }; ["scroll", "pointerdown", "keydown", "wheel"].forEach(ev => addEventListener(ev, act, {once: true, passive: true}));
  addEventListener("keydown", e => { if (dlg.open || e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA/.test(e.target.tagName)) return; const a = D.querySelector(e.key === "ArrowLeft" ? "[rel=prev]" : e.key === "ArrowRight" ? "[rel=next]" : "x-none"); if (a && a.href) location.href = a.href; }); }
})();
