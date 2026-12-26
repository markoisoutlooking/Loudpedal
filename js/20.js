
/* Money numbers. Every dollar amount on the page is drawn as digital dashboard digits.
   The digits are vector shapes that take the size and colour of the text they replace;
   the amount itself stays next to them as hidden text, so code and screen readers still
   read it. While driving, a small panel by the Menu button shows the balance and the
   change for a few seconds after the money moves. */
(function(){
"use strict";
var $ = function(i){ return document.getElementById(i); }, FIND = /[+\-−]?\$\d[\d,]*(?![\dkK])/g, BOX = { uiHomeCash:1, gCash:1, uiResCash:1, shopMoney:1 }, COIN = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEMAAABDCAMAAADwFEhBAAAAwFBMVEUVEhy3aRf+ykUVEhz+2Wv+6aL+01T71Yn+9M72tjSSUxBvRw77wTuoXBL+4nz+5pOUZBb++urvpSbNlynNnGnNoHXlliC2dxnrvEH/8LmCTw52UBLfjRzKojStfSCugyX5zHe9gB29jmOVcB/4zoP97skAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAC6w1QmAAAAQHRSTlMA/////////////////////////////////////////////////wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAATiD8QwAAA3JJREFUeJyt2ItWozAQBmCBBJpwKbaI1lp70X3/V9yZZHIlKdXd/7TaesjnTEiw+PS0lmr1iHuDw/wL8Pw7hgaH+RFjgI2KITaGeZCwABr0/QAPzTwmbLw8O2KjmFUFiSWgDfx6OPA1JChiu/Ve6jdocCzlLmFGDRAOecHQG3xut/Dc5BFH4KDhxaSHTBPHn22VkUcCou9xdIMRkMs0AYQIElnEEgMRTeOICxNCI1hKDvEJONoImmBMqOhScggQBxXGGBCNTzBDIAJvNDLECBCcCBCEI6SUt9vNEF3XoYLCMLAIQYMnCCGLaZoKKxCC88IiQxGQBSEkEgW3gkEYQj5SVRtF1HXtEZPERpAoCnzpEDiuBoTVHuKMgICxkyZ0tFCWZa8IgJzxIKGQUgURLMYhZKhO7hEFCcqAwAvfwBO+ShS89JA3jDE8wq5OS/AgZYTYZpzhFrhMEqFRe4VYw9tm0hLmXMQJmkkRtLQKTSSEqBkwcAOUW2PgmqSlxXMCGGWpNoA11Ga0l5yuY7cpOpvLXtA4nU6eAVcnIuBXM3YzpzMn4Oo4nQKDG6NTBJN2TcggVlgaMP+NaoWIThbpWAFWQrfHGIMbwxBZgxshMKrqjyLQsESZNWrP8JFnqsMQUO+6wVQd5zP1QkavCT1t4RpfGHjlVmWcg/kQPRJNmTJ4aOB6gkv9Yk7hut+xplkuBU16BmNknEOjgUWHF4/sipLGYMwZEGOosUJMGUKVbwzmGV9fX3ZOmwZ2IP5Zzgpp43OEmM2PF4LmcumzQi0XhhDjJ8RegzQhFkYdE6Exjp4hhNrzvY+Ee61IGF4rNKswI0EhyZXKeboVNL6/33aY3nWRMrgzdjus4tUzLgjsraHm4AHCtYIIEntCaB75feIYEmjsFQGI29zeRqFdw/wyjsfAAEQJ+8DAqxuXnmGEgTo5xh9idlSKQeh4GS9P+Oiy2x2xiDEkqJvr9UqIGxJ1MRARd0LdXFWgJU+IjMERx2NMIPKqM89zz5JRn8DnudVJf8h1yJwX7hEWKYpUKZGQIQgBQpcyJ4RVQiNowNmcZ+fQeCfcIRCBffQKp17KcfwI07YPEep+zhjqAfmAZ9sGwvpNIZVhDNmGxoN3p1RGynj8Jrmq5Ps7PFTaFp8E/OxuvYqM3/7bAPP+f/598UvAo1aP+AuUq25Ndc91DwAAAABJRU5ErkJggg==";
/* ---- one digit is 58 wide and 100 high, bars are 15 thick (18 in small text, so they stay readable) ---- */
var W = 58, G = 1.8, STEP = { ",":24, "+":56, "-":50 }, ON = { 0:"abcdef", 1:"bc", 2:"abged", 3:"abgcd", 4:"fgbc", 5:"afgcd", 6:"afgedc", 7:"abc", 8:"abcdefg", 9:"abcdfg", $:"afgcd", "-":"g", "+":"g" };
function bar(x0, y0, x1, y1, T){ var h = T / 2 - .4, a = x0 + G, b = x1 - G;
  if (y0 === y1) return "M" + [a, y0, a + h, y0 - h, b - h, y0 - h, b, y0, b - h, y0 + h, a + h, y0 + h].join(" ") + "Z";
  a = y0 + G; b = y1 - G; return "M" + [x0, a, x0 + h, a + h, x0 + h, b - h, x0, b, x0 - h, b - h, x0 - h, a + h].join(" ") + "Z"; }
function segs(x, T){ var l = x + T / 2, r = x + W - T / 2, t = T / 2, m = 50, d = 100 - T / 2; return { a:bar(l, t, r, t, T), g:bar(l, m, r, m, T), d:bar(l, d, r, d, T), f:bar(l, t, l, m, T), e:bar(l, m, l, d, T), b:bar(r, t, r, m, T), c:bar(r, m, r, d, T) }; }
var made = {};
function digits(txt, ghost){
  var key = txt + (ghost ? "g" : ""); if (made[key]) return made[key]; var T = ghost ? 15 : 18, on = "", off = "", x = 0, s = txt.replace("−", "-"), i, c;
  for (i = 0; i < s.length; i++){ c = s[i];
    if (c === ","){ on += "M" + [x + 1, 87, x + 13, 87, x + 13, 101, x + 4, 116, x - 3, 116, x + 1, 101].join(" ") + "Z"; x += STEP[c]; continue; }
    if (c === "+" || c === "-"){ on += "M" + [x, 43, x + 40, 43, x + 40, 57, x, 57].join(" ") + "Z"; if (c === "+") on += "M" + [x + 13, 30, x + 27, 30, x + 27, 41.5, x + 13, 41.5].join(" ") + "Z" + "M" + [x + 13, 58.5, x + 27, 58.5, x + 27, 70, x + 13, 70].join(" ") + "Z"; x += STEP[c]; continue; }
    if (c === "1" && !ghost) x -= W - T; var g = segs(x, T), k; for (k in g) if (ON[c].indexOf(k) >= 0) on += g[k]; else if (ghost && c !== "$") off += g[k];
    if (c === "$") on += "M" + [x + 24, -11, x + 34, -11, x + 34, -1.5, x + 24, -1.5].join(" ") + "Z" + "M" + [x + 24, 101.5, x + 34, 101.5, x + 34, 111, x + 24, 111].join(" ") + "Z"; x += W + 15; }
  if (Object.keys(made).length > 400) made = {};
  return made[key] = '<svg viewBox="0 0 ' + (x - 15 + 9) + ' 100" aria-hidden="true"><g transform="translate(9 0) skewX(-5)">' + (off ? '<path class="off" d="' + off + '"/>' : "") + '<path d="' + on + '"/></g></svg>';
}
function bright(el){   /* is it sitting on a light button? then keep the button's own ink */
  for (; el && el !== document.body; el = el.parentElement){ var c = getComputedStyle(el).backgroundColor.match(/[\d.]+/g); if (c && (c.length < 4 || +c[3] > .6)) return c[0] * .3 + c[1] * .59 + c[2] * .11 > 120; } return false;
}
function swap(node){
  var p = node.parentElement, t = node.nodeValue; if (!p || t.indexOf("$") < 0 || p.className === "mt" || p.id === "uiMoney" || /^(SCRIPT|STYLE|OPTION|TITLE|TEXTAREA)$/.test(p.tagName) || p.closest("svg")) return;
  FIND.lastIndex = 0; var m, at = 0, f = document.createDocumentFragment(), alone, box = BOX[p.id]; while (m = FIND.exec(t)){
    if (m.index > at) f.appendChild(document.createTextNode(t.slice(at, m.index))); at = m.index + m[0].length; alone = m[0].length === t.trim().length;
    var e = document.createElement("x-cash"); e.className = "mny" + (alone && !box && !bright(p) ? " price" + (m[0][0] === "+" ? " up" : m[0][0] === "$" ? "" : " dn") : ""); e.innerHTML = '<x-t class="mt">' + m[0] + "</x-t>" + digits(m[0], box); f.appendChild(e); }
  if (!at) return; if (at < t.length) f.appendChild(document.createTextNode(t.slice(at)));
  if (box){ p.classList.add("mnybox"); var c = new Image(); c.className = "mc"; c.alt = ""; c.src = COIN; f.insertBefore(c, f.firstChild); }
  else if (!alone && /flex|grid/.test(getComputedStyle(p).display)){ var l = document.createElement("x-line"); l.className = "mnyline"; l.appendChild(f); f = l; }
  p.replaceChild(f, node);
}
function look(n){
  if (!n.isConnected) return; if (n.nodeType === 3) return swap(n); if (n.nodeType !== 1 || n.textContent.indexOf("$") < 0) return;
  var w = document.createTreeWalker(n, 4), a = [], x; while (x = w.nextNode()) if (x.nodeValue.indexOf("$") >= 0) a.push(x); a.forEach(swap);
}
var ob = new MutationObserver(function(list){ list.forEach(function(m){ if (m.type === "characterData") look(m.target); else m.addedNodes.forEach(look); }); ob.takeRecords(); });
look(document.body); ob.observe(document.body, { childList:true, characterData:true, subtree:true });
/* ---- while driving ---- */
var box = document.createElement("div"); box.id = "cashDash"; box.innerHTML = '<span id="cashTotal"></span><span id="cashChange"></span>'; $("uiMenuBtn").parentNode.appendChild(box);
var last = null, sum = 0, until = 0;
setInterval(function(){
  var now = performance.now(), m = Math.round(S.money);
  if (last === null || document.body.classList.contains("ui-home") || document.querySelector(".ui-overlay.open")){ last = m; sum = 0; until = 0; box.classList.remove("on"); return; }
  if (m !== last){
    sum = now < until ? sum + m - last : m - last; last = m; until = now + 3600; box.classList.toggle("long", m >= 1e6); box.classList.toggle("solo", !sum);
    $("cashTotal").innerHTML = digits("$" + m.toLocaleString("en-US"), true); $("cashChange").innerHTML = sum ? digits((sum > 0 ? "+$" : "-$") + Math.abs(sum).toLocaleString("en-US")) : ""; $("cashChange").classList.toggle("dn", sum < 0);
  }
  box.classList.toggle("on", now < until);
}, 120);
})();
