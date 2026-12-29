# Short Course Golf

Run `python3 golf.py` with Python 3.9+ and open http://127.0.0.1:8000/ on the same computer. Leave the terminal running while you play. Ctrl+C stops the server. Opening AugustaGolf.html directly still works for manual play.

## Choose a hole

Use the course and hole menus above the score. Switching holes starts a fresh score and reconnects to the receiver. Choose **Next hole** after finishing a hole to advance through the course. You can also bookmark a hole.

Augusta National plays nine holes at par 27 over 1,055 yards. The game uses [these published yardages](https://www.golfcompendium.com/2021/03/augusta-national-par-3-course.html). Holes 2–9 have illustrative terrain, greens and hazards.

| Course | Hole | Design |
| --- | --- | --- |
| Augusta National | [01 · 115 yd](http://127.0.0.1:8000/#augusta/1) | Original downhill approach |
| Augusta National | [02 · 100 yd](http://127.0.0.1:8000/#augusta/2) | Uphill approach with two greenside bunkers |
| Augusta National | [03 · 105 yd](http://127.0.0.1:8000/#augusta/3) | Downhill with DeSoto Springs Pond behind the green |
| Augusta National | [04 · 70 yd](http://127.0.0.1:8000/#augusta/4) | Peninsula green sloping toward water on the right |
| Augusta National | [05 · 155 yd](http://127.0.0.1:8000/#augusta/5) | Diagonal carry with room to miss left |
| Augusta National | [06 · 140 yd](http://127.0.0.1:8000/#augusta/6) | Shoreline approach with sand right and long |
| Augusta National | [07 · 115 yd](http://127.0.0.1:8000/#augusta/7) | Uphill through the pines between two bunkers |
| Augusta National | [08 · 120 yd](http://127.0.0.1:8000/#augusta/8) | Elevated tee over Ike’s Pond to a shallow green |
| Augusta National | [09 · 135 yd](http://127.0.0.1:8000/#augusta/9) | Return over Ike’s Pond to a steep back-to-front green |
| Tideline | [01 · 138 yd](http://127.0.0.1:8000/#tideline/1) | Fictional coastal hole with a forced carry and a bailout left |
| Clover Hollow | [01 · 12 yd](http://127.0.0.1:8000/#clover/1) | Open apron for a bump and run |
| Clover Hollow | [02 · 23 yd](http://127.0.0.1:8000/#clover/2) | Uphill chip over sand with room to run up the left |
| Clover Hollow | [03 · 16 yd](http://127.0.0.1:8000/#clover/3) | Downhill to a shallow green with sand behind |
| Clover Hollow | [04 · 20 yd](http://127.0.0.1:8000/#clover/4) | Narrow approach between two bunkers |
| Clover Hollow | [05 · 10 yd](http://127.0.0.1:8000/#clover/5) | Sidehill chip breaking left |
| Clover Hollow | [06 · 22 yd](http://127.0.0.1:8000/#clover/6) | Creek crossing to a diagonal green |
| Clover Hollow | [07 · 14 yd](http://127.0.0.1:8000/#clover/7) | Front bunker with an opening on the right |
| Clover Hollow | [08 · 18 yd](http://127.0.0.1:8000/#clover/8) | Green sloping toward a pond |
| Clover Hollow | [09 · 25 yd](http://127.0.0.1:8000/#clover/9) | Pond carry to a raised green |

## Automatic scoring

Greens use expected PGA Tour putts. Turn on **Auto-finish under 20 yd** to finish any playable shot that stops less than 20 yards from the pin. You can also turn it on after a shot stops. The setting starts off and is saved in your browser when storage is available. You still play the tee shot on short holes.

Off the green, the game estimates the chance of finishing in two strokes. The chance drops linearly from 0 to 20 yards, from 95% to 65% on fairway, 85% to 50% in rough and 70% to 40% in sand. These are gameplay estimates. A missed save counts as three strokes. For example, a 55% sand save chance adds 2.45 expected strokes. Penalties still require another shot.

## Foam balls

Turn on **Foam ball compensation** for R10 shots or manual **Ball speed** entries. It starts off. Your browser remembers the setting and both slider positions when local storage is available. The results show original and adjusted speed and spin. Carry targets, putts, launch angles and spin axis stay unchanged. Replays use the original flight.

The curve is a starting estimate. Different foam balls can need different corrections. Compare speeds from similar swings with a regular ball and adjust **Maximum boost** until the adjusted value is close. At the default 20% maximum, a 40 mph reading becomes 41.6 mph, 80 becomes 88 and 120 becomes 136.6. At 80 mph the boost is half the selected maximum.

**Modeled spin** defaults to 75% estimated spin and 25% original spin when foam compensation is on. Set it to 0% to keep the original spin or 100% to use the estimate alone. The short-game estimate uses 175 times adjusted mph times the sine of the launch angle, with the angle limited to 5–50 degrees and the estimate capped at 12,000 rpm. This is a tunable approximation, not a measured conversion for a particular foam ball.

## Project layout

Keep the HTML, CSS, `js/` and `vendor/` together for offline play. No build step is required. Restart the server after adding a new script so it can discover the file.

| File | Responsibility |
| --- | --- |
| `AugustaGolf.html`, `golf.css` | Page structure, script order and styling |
| `js/courses.js` | Course and hole definitions |
| `js/world.js` | Terrain, scenery and lie detection |
| `js/physics.js`, `js/putting.js` | Ball flight, bounce, roll and expected putts |
| `js/foam.js` | Speed and spin correction and saved settings |
| `js/r10.js`, `golf.py` | Browser event feed and local Garmin receiver |
| `js/game.js` | Gameplay, camera, scoring and replay |
| `vendor/` | Local copies of Three.js and D3 |

## Add a par 3

Find `const courses` in `js/courses.js`. Copy a hole into a course’s `holes` array or copy the Tideline entry with a unique URL-safe `id`, `club` and `name`. Array order sets hole numbers. The catalog drives menus, camera presets, yardage markers, the pin, terrain and manual shot presets.

- Use yards for `yards` (tee to pin), `tee` and `green` (heights above water), and `carry` (stock level-ground shot). The terrain is designed for short holes with boundaries 85 yards either side and 185 yards forward. Leave room behind the pin.
- Set `slope` to [rightward grade, forward grade]. A value of 0.01 rises one percent.
- Each turf or hazard shape is a closed curve through [right, forward] points. The tee is [0, 0] and the pin is [0, yards]. Keep the playing green within 16 yards of the pin for automatic putting. Use the second Augusta hole as a template. Only the original hole needs aerial coordinate conversion.
- Each optional grove uses [right, forward, tree count]. Course colors and forest settings are optional.

## Connect your Approach R10

1. Pair the R10 with Garmin Golf on your phone. Put the phone and computer on the same trusted Wi-Fi network.
2. In Garmin Golf, choose the R10's TruGolf E6 Connect option and **Play on PC**. Enter the computer's LAN address printed in the terminal and port **2483**. Test the connection, then start play and keep Garmin Golf active.
3. Wait for **Ready for shot** in the game and confirm the radar itself is ready. Hit along the R10 alignment line to aim at the pin. To change your virtual target, use negative degrees for left or positive for right. The game adds the reported launch direction to that target.
4. Wait for each animation to finish. Shots during replay, manual mode or after the hole ends are ignored. Use **Use manual** for short chips the radar misses. Landing and stopping on the green triggers the original expected-putts scoring. **Play again** returns to the tee.

The R10 panel shows the reported launch values with spin axis converted to right-positive degrees. The browser calculates flight and ground results. Read distances and scores in the browser. The phone receives a shot completion acknowledgement with placeholder distances.

## Troubleshooting

If the app can't connect, allow Python to receive incoming TCP on port 2483, grant Garmin Golf local network access, and check that guest Wi-Fi isolation or a VPN isn't blocking the connection. If the printed IP belongs to a VPN, use the computer's Wi-Fi IPv4 address. The receiver accepts unauthenticated shots on all IPv4 interfaces. Keep it on a trusted LAN and avoid port forwarding.

This is an unofficial integration. See [Garmin's setup guide](https://support.garmin.com/en-US/?faq=8WvjbznynK8WHhmkhwHs48) and the [community R10 adapter](https://github.com/mholow/gsp-r10-adapter/blob/main/src/connections/R10Connection.cs) for the connection workflow and message conventions.
