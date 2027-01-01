# The game in parts: pictures and sounds load when a place needs them

The game is still written as the numbered files in `src/`, exactly as before, and `build.sh` still makes one big file for quick tests. The split is the **last build step**, right before a version goes on the play page:

    python3 split.py path/to/src out/

`out/` then holds `index.html` (the code, start screen, icons), `packs/*.json` (pictures and sounds, one pack for one place), `packs/code-*.js` (the scripts over 20 KB, `code` in `packs.json`; the browser reads those beside the drawing and keeps what it made of them for the next start), `img/*` (pictures that CSS uses) and `files.json` (what to publish, with sizes). Nothing in `src/` is changed. Lines that start with `!` are warnings: read them.

## Add a place or a content pack
1. **Make the data file as always**, a numbered file in `src/` with nothing but data: `window.RALLY_PICS = { day:"data:image/webp;base64,...", ... };` or sounds as `name:[loop seconds or 0, "mp3 in base64"]`. WebP, PNG, JPEG and MP3 only.
2. **Put a note at its top**, inside the comment (good JSON):

       /* @pack {"name":"rally", "for":["uiRally","mode:rally"], "title":"The rally"} */

   - `name`: small letters and hyphens, used once.
   - `for`: the places that need it. `"uiRally"` = the id of a full screen, `"mode:rally"` = a value of `#modeSelect`.
   - `title`: the words on the loading picture. Optional.
   - `"soft":true`: do not wait for it (background sounds). Use it for loops and ambience, not for sounds the player must hear at once.
   - `"keep":true`: never let go. Only for small things used nearly everywhere.
   - `"css":true`: the pictures are used by CSS (`background-image`, `--i-...`) or in an `<img>` written as text. They become files of their own. **CSS cannot use the normal kind.**
   - `"keys":"day|night"`: only these names of the file (a regular expression). The file may hold several notes; the first that fits wins.
3. **The door.** A function called `open...` that holds `U.open("uiRally")` gets its waiting line by itself. Any other door: `if (window.LPK && LPK.hold("uiRally", start, arguments)) return;` as the first line of `start`. `hold` shows the loading picture and calls `start` again when everything is there. In the one-file game `LPK` does not exist, so the line does nothing.
4. **Use the pictures and sounds as always**: `im.src = RALLY_PICS.day`, wait for `onload` or `im.complete && im.naturalWidth`; `atob` + `AC.decodeAudioData`. Do not look inside the strings, they are short tickets in the split game.
5. **Big canvases of your own** (over about 2 MB, that is 1000 x 500) are what fills a phone now. Let them go when the place is left: `if (window.LPK) LPK.onLeave(["uiRally","mode:rally"], function(){ cv = null; key = ""; });` and paint them again when asked. It runs 20 s after the last of those places was left. The id `drive` means any drive, `home` the start screen.
6. **Check it**: run the split and `test/lazy.js` (below) with your place in its list. `late` must be empty: a pack named there was used in a place that is not in its `for`.

## Sizes
- One pack: up to about 1.5 MB, at most 3 MB. More than that for one place: two packs with `keys`, the second one `soft` or for a later part of the place.
- `index.html` is what everybody waits for at the start. Keep it under 6 MB: code there, data in packs. Data files without a note stay in `index.html`, and `split.py` warns from 150 KB.
- Limits of the page: 32 MB a file, 64 MB in one publishing call.

## When things load and go
- **Place opens:** its packs load, with the loading picture after 0.14 s. A dropped connection is tried again by itself, with buttons to try now or go back.
- **Nothing going on:** the packs for likely next places are saved in the browser's own storage (IndexedDB), not in memory. Order: `next` in `packs.json`, then the places this player opens most. In the menus one after the other, on the road with a pause between them. Nothing with data saver on, 5 MB at most on mobile data.
- **20 s after leaving:** unpacked sounds are let go (19 auction sounds are 17 MB unpacked). Pictures stay until the packs in memory pass 24 MB (12 MB on a phone with 4 GB or less), then the ones not used for the longest time go. Letting pictures go sooner made the browser unpack them again and again and used more, not less.
- **A script that doesn't arrive:** the page comes in again by itself, three times at most, then it waits for a tap.
- **Coming back** reads the saved copy, also without a connection.
- `LPK.report()` in the console shows what is in memory. `LPK.why` lists packs that were needed in a place that did not name them: add that place to `for`.

The rules for the older data files are in `packs.json`. `lpk.js` is the part that runs in the game.

## Publishing
Publish every file in `out/files.json` under the same path. Names of packs change when their contents change, so after a new version the old names can be taken off with `remove` (compare with the page's file list). 64 MB and 256 files in one call. The claude:search line comes from `search-meta.html`: change it there when the game changes.

If a line starting with `!` says that a door or a clean-up text was not found, a screen was rewritten: the game still works, but that place loads late or keeps its memory. Fix the entry in `packs.json`.

## Tried with (Dec 25, 2026)
Round two, and a trial join of round two + fixes + phonecheck (as it stood 03:35 UTC) + shop2. The trial join gives:

```
 4,941,846  index.html
 1,131,476  packs/engine-7cfe31d9.json
   921,328  packs/dyno-171bff30.json
   354,112  packs/dyno-sounds-a1d30d16.json
   218,096  packs/store-sounds-fb083e5a.json
 1,295,428  packs/parts-373b1efe.json
   640,744  packs/parts-engines-5e6fc09b.json
   810,340  packs/shop-room-3a4e6aa6.json
   670,664  packs/shop-store-be41a4de.json
   130,076  packs/people-43bc00f1.json
   692,324  packs/gas-01ac594f.json
   109,908  packs/gas-road-b4851ac7.json
   615,680  packs/gas-sounds-03af40fd.json
   330,304  packs/yard-42244d1c.json
   753,188  packs/places-fd5b03ee.json
    95,604  packs/cutaway-65c2ae68.json
   272,592  packs/shop-sounds-3be02fa7.json
   474,112  packs/road-sounds-70164ab0.json
   324,096  packs/strip-sounds-e1528eee.json
   565,248  packs/crew-sounds-5cca9ad7.json
   327,424  packs/pass-sounds-571a9777.json
   939,664  packs/auction-sounds-b5c04d28.json
     9,250  img/nav_0-38223c60.webp
     9,496  img/nav_1-553ae4ef.webp
    13,962  img/nav_2-3ccb4641.webp
    14,182  img/nav_3-5207bcb5.webp
    10,616  img/nav_4-058aab0e.webp
    16,946  img/nav_5-4b0f2722.webp
    13,756  img/nav_6-291d3ba3.webp
    27,830  img/trip-0468308b.webp
    26,394  img/myshop-b547a4bb.webp
    47,496  img/bench-c8a2e103.webp
    27,432  img/crews-b22308cf.webp
    21,480  img/auction-1bbe2b67.webp
    30,196  img/pass-cccc476c.webp
16,883,290  all, 35 files
```

| Measured in the test browser, 870 x 302, the trial join as one file against split | One file | Split |
|---|---|---|
| First load | 16.9 MB | 4.9 MB |
| Memory of the page at the start | 391 to 474 MB | 300 to 408 MB |
| Unpacked sounds after a walk through 11 places | 43 MB | 7 MB |
| Start on a 1 MB/s line | 18.5 s | 5.2 s |
| Canvases after the walk, left alone | 179 to 207 MB | 115 to 121 MB |
| Whole page after two walks | 922 MB | 1,010 MB; 650 to 923 when the browser is short of memory (one file: 681 to 930) |

The last line is the honest one: the test browser keeps every unpacked picture as long as it has room (15 GB here), so the total does not fall by itself. It has no graphics chip, so a phone shares this out differently.

`test/`: `d.mjs` serves a folder and runs a script in a phone-size browser (`npm i @sparticuz/chromium playwright-core` beside it, then `node d.mjs OUT_DIR PORT < lazy.js`; PART and OF share the work out over several at once). `lazy.js` every place from cold, `t-slow.js` slow line, `t-lost.js` lost connection, `t-old.js` no storage, `t-snd.js` sounds, `t-cap.js` very little room, `t-mem.js` memory, `t-save.js` old saves, `t-tap.js` taps, `t-up.js` phone upright.

**Not checked:** a real phone, the real play page (that it serves `packs/*.json` and allows IndexedDB there), smoothness, sound by ear.
