# Mistakes we already made
Dec 26, 2026. The owner said "Yes, add both" to this list and LOOK.md. Idea from the "napkin" skill, written by us.
Read it before you start and once more before you hand over. When the owner points out a new mistake, add one line: what went wrong, then what to do instead. Fold repeats together. Keep it to one page.

## Playing
- The camera zoomed out until the car was tiny at 110 mph. The owner disliked it. Then one small step stayed, and the background swapped with it. The camera keeps one distance at every speed.
- "When it zooms out a different background appears": the land was laid out in pixels, so another zoom put other trees and houses at the same spot. Lay out everything beside the road in metres (`PW_TM`, `PW_SM` in 61c), and draw random details from a stream that a bigger picture can't shift.
- A place sent you to a plain road after the garage film, because the film started the drive again without what makes that place special. After a change to the way out, start every place and look at the road.
- The car stayed put after the garage or a shop, reported twice as fixed. Play the owner's whole path: Menu, Garage, change a part, Done, drive. Look for a window still open underneath.
- The drive-out ended sideways on the shoulder, and cut to another place halfway. Finish in the lane, in the same place.
- Damage appeared only after the crash. What happens to the car shows at that moment, in every picture of it: spin, roll, garage, mirror, map.
- A crash at night lit the whole car. Light the car from the lamps and the scene around it.
- The car floated above the road up close. Check the tires touch the ground, on every car.
- Strong parts made the car slower. Time the car stock and modified after any engine, clutch or gear change.
- Things stood in the lane and covered the car. Near the road only low things, and nothing you can drive through.
- "The wheels don't move at all", "it looks glued on": the bikes became a still picture at the smallest touch of the steering, and it was only looked at going straight. Look at a row of pictures in sequence, while it steers, brakes and pulls away, at every speed.
- The rear camera showed a truck where a car was. Draw what is really there, never a stand-in.
- Traffic drove on in the speed test after the car ran dry. Test the modes when things go wrong too: no gas, dead engine, 100% damage.

- Blocky people walked the streets for two days while the painted ones were in the game: a renamed start function had lost the line that loads them, and nothing failed. When something looks like a stand-in, check that the real picture loads (`LPK.report()`), from the start screen, before you draw a new one.
- The same man in a black vest kept walking past: every spot rolled a die for its person and forgot it, and every drive rolled the same. Whoever is picked from a list must remember who is in view and who was just there.
- A car engine went into a motorcycle, 286 hp on the dyno, two hours after the bikes came in: the store knew what fits, but Fit parts, the used engine yard, prizes, the debug menu and old saves didn't ask. A rule about what fits lives in one place that everything asks (`engineFits`, `CAR_PARTS` in 31b), and a test tries every way in.

## What the game says
- Two horsepower figures for one car. Every place takes it from `__tune.power()`.
- Messages blamed the player for things they didn't do. Know the cause before you name it.
- Warnings for cars that were no danger. Warn only when something will really happen.
- Banners piled up over the gauges and the road. One at a time, never over gauges, road or buttons.
- Keyboard hints in a phone game. Touch words only.
- Nothing said that a modification worked. After each change, show what changed.
- A long message was cut off at the edge of its box, and signs for cars ahead lay on top of each other. Let text take a second line, and give every sign its own row.

## Looks
- Colored outline around the selected item in the shop. Never, in any color.
- The same picture on two buttons, and old speedometer and key icons left in some places. Search the whole game for the old one.
- White tire smoke hid the crash. None in crashes. Burnouts and skids may smoke.
- Flames that looked like stickers. Fire and fumes are one cloud, from the pipe, by muffler and condition.
- The next blinker click was loud enough but sharp, and nearly the same in 45 of 64 cars ("kinda annoying", "it shouldn't be universal"). A sound that repeats must be soft, belong to its car, and be heard by the owner as samples first.
- Pull in dragged the car sideways into the wall when it stood past the door. Try every place from before, at and past the spot, standing and rolling.
- The blinker clicks played but nobody could hear them on the phone: 40 dB under the engine. Measure a new sound against the running engine, idling and flat out, before you call it done.
- The same startup rev on every engine. Each engine starts, idles and pulls its own way.

## How we work
- Events that no real road has (a plane that drops crates, a trail of cash, a badge that takes a star away). No gifts from the sky, no pickups on the road.
- Fixed only the example the owner named. Fix every place in the game with the same fault.
- Sent a first picture without looking hard at it ("that's so bad"). Look at it at phone size, then send before and after.
- Called something fixed that was only tested without errors. Say what was played, and what wasn't tried on a phone.
- Built on old source or wrote over someone's file. Start from the newest zip, compare again before you hand over.
- Offered the owner money for testing, while the debug menu has had it for months. Know what the game already has before you suggest anything.
- Used too many agents and too much usage. Few, short runs.
- Painted a wheel anew for every step of the camera, a tenth of a second each time. Paint it in one size and scale it.
- Placed the fuel doors by a formula and looked at three cars. On others they sat on a window, a wheel arch or a passenger door. A place on a body is looked at on every body.
- Painted a standing car before your own, so from the upper lane the ambulance seemed to stand on the wreck. The nearer lane is in front, for things that stand still too, and what you see is where you hit it.
- Made the dash prettier with style rules that restyled the whole page in every frame, and nobody measured. After anything that runs every frame, measure it in the city, on the highway and from the seat.
- Went on painting the road under the garage, the shops and the menu pages, where nobody sees it, and kept every car picture's working sheets, 4 MB each. After a new screen or a new kind of picture, measure it standing still and look at the memory after three drives.
- Let the page go on and save after one of its code files didn't arrive: money and cars would have been written over with an empty garage. Whatever can go missing on a bad connection, take it away in a test and look at the save (tests/save-stays.html).
