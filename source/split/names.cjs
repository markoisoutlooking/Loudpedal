#!/usr/bin/env node
/* Names that are used but declared nowhere. A browser stops the script there ("q is not defined"),
   while jsdom lets it through, so a picture can be fine in a simulated phone and empty on a real one.

     npm i eslint                                (in a folder outside this repository)
     NODE_PATH=<that folder>/node_modules node source/split/names.cjs [index.html]

   It reads the finished page, prints each name with its place and ends with 1 when there are any. */
const { Linter } = require("eslint"), fs = require("fs"), path = require("path");
const file = process.argv[2] || path.join(__dirname, "..", "..", "index.html"), page = fs.readFileSync(file, "utf8");
const scripts = [...page.matchAll(/<script(?: src="(packs\/code-[^"]+)"[^>]*)?>([\s\S]*?)<\/script>/g)].map(m => m[1] ? fs.readFileSync(path.join(path.dirname(file), m[1]), "utf8") : m[2]), whole = new Set(), used = new Map();
const browser = "AbortController AudioContext AudioWorkletNode Blob CustomEvent DOMMatrix DOMTokenList DeviceOrientationEvent Event FileReader FontFace AudioBufferSourceNode HTMLElement HTMLImageElement PointerEvent indexedDB HTMLCanvasElement Image ImageData IntersectionObserver MutationObserver OffscreenCanvas Path2D ResizeObserver SpeechSynthesisUtterance URL Worker addEventListener alert cancelAnimationFrame confirm createImageBitmap devicePixelRatio dispatchEvent document getComputedStyle innerHeight innerWidth localStorage location matchMedia navigator removeEventListener requestAnimationFrame requestIdleCallback screen scrollTo sessionStorage speechSynthesis visualViewport window".split(" ");
/* asked for with typeof, or inside a try, on purpose: they may be missing */
const maybe = ["syncHome", "SAMPLE_STARTERS", "LP_DAMAGE", "BOX"];
/* in drawRoadCore, the old road nothing calls any more */
maybe.push("cond", "night", "rain", "foggy");
const lint = new Linter(), names = { create(ctx){ return { "Program:exit"(node){
  const top = ctx.sourceCode.getScope(node); top.variables.forEach(v => { if (v.defs.length) whole.add(v.name); });
  top.through.forEach(r => { const n = r.identifier; if (n.parent.type === "UnaryExpression" && n.parent.operator === "typeof") return; if (!used.has(n.name)) used.set(n.name, []); used.get(n.name).push([ctx.sourceCode.lines[n.loc.start.line - 1].slice(Math.max(0, n.loc.start.column - 50), n.loc.start.column + 40).trim(), r.isWrite()]); });
} }; } };
scripts.forEach((s, i) => { for (const m of lint.verify(s, { plugins:{ own:{ rules:{ names } } }, languageOptions:{ ecmaVersion:2023, sourceType:"script" }, linterOptions:{ reportUnusedDisableDirectives:"off" }, rules:{ "own/names":"error" } })) if (m.fatal){ console.log("script " + (i + 1) + ", line " + m.line + ": " + m.message); process.exitCode = 1; }
  for (const m of s.matchAll(/\bwindow\.([A-Za-z_$][\w$]*)\s*=[^=]/g)) whole.add(m[1]); });
for (const [n, at] of used) if (!whole.has(n) && !browser.includes(n) && !maybe.includes(n) && !(n in globalThis)){ console.log(n + " is declared nowhere (" + at.length + " times): " + at[0][0]); process.exitCode = 1; }
if (!process.exitCode) console.log("Every name in " + scripts.length + " scripts is declared.");
