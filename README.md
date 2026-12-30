# Short Course Golf

Run `python3 golf.py` with Python 3.9+ and open http://127.0.0.1:8000/ on the same computer. Leave the terminal running while you play. Ctrl+C stops the server. Opening index.html directly still works for manual play.

## Choose a hole

Use the course and hole menus above the score. Switching holes discards unfinished shots. You can also bookmark a hole. The game reuses the same WebGL context and R10 connection across holes. 3D rendering uses up to 1.8 million pixels, caps animation at 30 FPS and simplifies terrain away from the ball. The physics simulation uses the full collision grid. If the graphics context is lost, the game lowers the pixel budget to 560,000 and uses smaller textures on subsequent holes in that tab.

## Driving range

Choose **Driving Range** in the course menu or [open the range](http://127.0.0.1:8000/#range). Pick a target from 50 to 300 yards. Manual shots and R10 shots start from the same tee on a level fairway. The last flight stays visible until the next shot. **Clear** or a different target starts a new set. The set averages include in-bounds shots only. Offline is the absolute distance left or right of the center line at rest.

After each shot, the overlay shows carry, total, ball speed, launch, spin and either offline distance on the range or apex on a course. With foam compensation enabled, it shows the adjusted flight values. The course results also show flat carry for comparison with uphill and downhill shots.

## Rounds and players

Choose **Players** to start a round with one to four players sharing the same device. Everyone tees off in list order. After each shot, the player farthest from the pin goes next, even if that means playing twice in a row. List order breaks ties. Finished players sit out until the next hole. The game waits 5 seconds between players and 15 seconds between holes. **Pause** freezes the countdown and **Resume** continues it. Select the countdown button to advance immediately. Opening the scorecard or replaying a shot pauses the timer.

**Scorecard** shows completed holes, total strokes and score relative to par for each player. Replaying a hole replaces its score when you finish. The scorecard shows each player’s GIR and FIR by hole, plus hits, chances and percentages for completed holes. GIR counts reaching the target green or holing out in par minus two strokes or fewer, including penalties. An off-green auto-finish counts as a miss. FIR counts tee shots finishing on the fairway on par 4s and 5s. A dash means ineligible or unrecorded. Scores saved before tracking began are excluded from the percentages.

Starting partway through a course wraps back to skipped holes. The round ends when everyone has a score on every hole. Completed scores are saved separately for each course in this browser tab until you close it or start a new round.

[Skyway Golf Course · Lincoln Park West](http://127.0.0.1:8000/#skyway/1) plays nine holes at par 36 over 2,468 yards from the [blue tees](https://www.golfify.io/courses/skyway-golf-course-at-lincoln-park-west). Tee positions are estimated within the mapped boxes using the published yardages. The layout uses map data from [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The terrain and Jersey City scenery are illustrative. Choose **Sky · Course default** for golden hour. **Yardages** follows the mapped route. The tee presets and R10 target start on the suggested tee line. Set the target to 0° to aim directly at the pin.

The other courses are fictional. Some use published yardages from real courses.

[Alder Heath · Old Course](http://127.0.0.1:8000/#alder/1) plays 18 holes at par 72 over 5,895 yards from the front tees. This original Golden Age design pairs Raynor-style greens with Tillinghast-style bunker clusters. Try the banked [Redan 3rd](http://127.0.0.1:8000/#alder/3), the [Great Hazard 4th](http://127.0.0.1:8000/#alder/4), or the swale across the [Biarritz 11th](http://127.0.0.1:8000/#alder/11). The [7th](http://127.0.0.1:8000/#alder/7) drops 39 yards into the valley and the [18th](http://127.0.0.1:8000/#alder/18) climbs 33 yards to the clubhouse. The elevation below the distance shows the rise or drop from your current lie to the pin. The driving line assumes a 205-yard carry. Foam ball compensation stays under your control.

[Headland Bay · Cliff Course](http://127.0.0.1:8000/#headland/1) plays 18 holes at par 72 over 5,411 yards. The red tees use the shortest distances on [TheGrint’s scorecard](https://thegrint.com/golf-courses/rest-of-world/japan/kawana-hotel-golf-course/fuji), labeled Ladies. Terrain, coastlines and hazards are illustrative. Try the [500-yard 11th](http://127.0.0.1:8000/#headland/11) or the [downhill coastal 15th](http://127.0.0.1:8000/#headland/15). Use **Yardages** to see the fairway bends and straight-line distances from the tee. Manual and R10 layups aim toward the fairway.

Azalea Pines plays nine holes at par 27 over 1,055 yards. The game uses [these published yardages](https://www.golfcompendium.com/2021/03/augusta-national-par-3-course.html). Holes 2–9 have illustrative terrain, greens and hazards.

| Course | Hole | Design |
| --- | --- | --- |
| Azalea Pines | [01 · 115 yd](http://127.0.0.1:8000/#azalea/1) | Original downhill approach |
| Azalea Pines | [02 · 100 yd](http://127.0.0.1:8000/#azalea/2) | Uphill approach with two greenside bunkers |
| Azalea Pines | [03 · 105 yd](http://127.0.0.1:8000/#azalea/3) | Downhill with the pond behind the green |
| Azalea Pines | [04 · 70 yd](http://127.0.0.1:8000/#azalea/4) | Peninsula green sloping toward water on the right |
| Azalea Pines | [05 · 155 yd](http://127.0.0.1:8000/#azalea/5) | Diagonal carry with room to miss left |
| Azalea Pines | [06 · 140 yd](http://127.0.0.1:8000/#azalea/6) | Shoreline approach with sand right and long |
| Azalea Pines | [07 · 115 yd](http://127.0.0.1:8000/#azalea/7) | Uphill through the pines between two bunkers |
| Azalea Pines | [08 · 120 yd](http://127.0.0.1:8000/#azalea/8) | Elevated tee over the lake to a shallow green |
| Azalea Pines | [09 · 135 yd](http://127.0.0.1:8000/#azalea/9) | Return over the lake to a steep back-to-front green |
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

## R10 spin axis

In the R10 panel, **Spin axis** defaults to **Garmin R10**. Select **Zero sidespin (0° axis)** for straight flight along the measured starting line, with your aim target applied. The full spin rate becomes backspin. Slopes can still deflect the ball after landing.

Select **Model from face and launch** to estimate tilt. The game subtracts horizontal launch direction from the reported clubface angle before applying your aim target. A face pointing left of the starting line produces leftward curve, a face pointing right produces rightward curve, and matching angles give a straight shot. A 0° face is valid. If face data is missing, the game uses a 0° spin axis.

The game uses this difference directly as a proxy for curvature. It estimates loft from vertical launch divided by 0.8, bounded to 10–85°, and reduces the resulting tilt by 15%. The model ignores reported club path. The readout shows the original and estimated tilt.

Your selection is saved locally and works independently of foam compensation. It does not change manual shots, existing replays or raw Garmin data.

## Foam balls

Turn on **Foam ball compensation** for R10 shots or manual **Ball speed** entries. It starts off. Your browser remembers the setting and both slider positions when local storage is available. The results show original and adjusted speed and spin. Foam compensation leaves carry targets, putts, launch angles and spin axis unchanged. Replays use the original flight.

The curve is a starting estimate. Different foam balls can need different corrections. Compare speeds from similar swings with a regular ball and adjust **Maximum boost** until the adjusted value is close. At the default 20% maximum, a 40 mph reading becomes 41.6 mph, 80 becomes 88 and 120 becomes 136.6. At 80 mph the boost is half the selected maximum.

**Modeled spin** makes a small correction toward an estimate based on adjusted speed and launch angle. At the default 75% strength, the change is limited to 450 rpm in either direction. At 100% the limit is 600 rpm. Set it to 0% to keep measured spin. The correction applies once before launch.

## Ball flight

Lift and drag vary with airspeed and spin. The model was calibrated using [23 published TrackMan PGA and LPGA club averages](https://carryandspin.com/learn/trackman-pga-tour-averages/) and eight Garmin R10 shots at 83–98 mph. Comparisons assume level ground, zero spin-axis tilt and foam compensation off. Mean absolute differences on the tour averages are 2.4 yards of carry, 1.7 yards of peak height and 1.4° of descent angle. On the eight R10 shots, mean absolute carry error is 1.5 yards. These are calibration results against simulator estimates and averages. Individual shots and foam balls can differ substantially. Manual carry targets use the same flight model to find launch speed.

## Bounce and rollout

The model uses impact speed and angle relative to the local slope. Each surface absorbs a different amount of speed and spin. If the ball is still skidding after its last bounce, friction acts on the slipping contact point until the ball rolls. Fast balls encounter more grass resistance in rough and fairway. Green impact softness is independent of putting pace. The same ground model applies to all balls.

## Project layout

Keep the HTML, CSS, `js/` and `vendor/` together for offline play. No build step is required. Reload the page to pick up new scripts.

| File | Responsibility |
| --- | --- |
| `index.html`, `golf.css` | Page structure, script order and styling |
| `js/courses.js`, `js/courses/` | Shared catalog and one file per course |
| `js/renderer.js` | WebGL startup, scene cleanup and overhead fallback |
| `js/world.js`, `js/sky.js` | Terrain, scenery, sky presets and lie detection |
| `js/physics.js`, `js/putting.js` | Ball flight, bounce, roll and expected putts |
| `js/foam.js` | Speed and spin correction and saved settings |
| `js/r10.js`, `golf.py` | Browser event feed and local Garmin receiver |
| `garmin_bridge.py` | Local Garmin TCP :2483 to TextQL Data App bridge |
| `js/round.js` | Players, scorecard, turn order and countdown |
| `js/game.js` | Gameplay, camera, scoring and replay |
| `vendor/` | Local copies of Three.js and D3 |

## Add a hole or course

Copy a hole into a course’s `holes` array in `js/courses/`. For a new course, copy `js/courses/tideline.js`, give it a unique URL-safe `id`, `club` and `name`, and include its script alongside the other courses in `index.html`. Script order sets menu order. Array order sets hole numbers. The catalog drives menus, camera presets, yardage markers, the pin, terrain and manual shot presets.

- Use yards for `yards` (tee to pin), `tee` and `green` (heights above water), and `carry` (stock level-ground shot). Set `par` to 4 or 5 for multi-shot holes. It defaults to 3. Boundaries extend 85 yards either side and at least 30 yards past the pin.
- Set `slope` to [rightward grade, forward grade]. A value of 0.01 rises one percent.
- Each turf or hazard shape is a closed curve through [right, forward] points. The tee is [0, 0] and the pin is [0, yards]. Headland Bay also defines a centerline and terrain profile through stations in `js/courses/headland.js`. Keep the playing green within 16 yards of the pin for automatic putting. Use the second Azalea Pines hole as a template. Only the original hole needs aerial coordinate conversion.
- Each optional grove uses [right, forward, tree count]. Course colors and forest settings are optional.

## Connect your Approach R10

1. Pair the R10 with Garmin Golf on your phone. Put the phone and computer on the same trusted Wi-Fi network.
2. In Garmin Golf, choose the R10's TruGolf E6 Connect option and **Play on PC**. Enter the computer's LAN address printed in the terminal and port **2483**. Test the connection, then start play and keep Garmin Golf active.
3. Wait for **Ready for shot** in the game and confirm the radar itself is ready. Hit along the R10 alignment line to follow the yellow guide. On Skyway, Headland Bay, and Alder Heath the target defaults to the fairway for drives and layups, then the pin for approaches. Set **Target** to 0° for the pin, negative degrees for left or positive for right. The game adds the reported launch direction to that target.
4. Wait for each animation to finish. Shots during replay, manual mode or after the hole ends are ignored. Use **Use manual** for short chips the radar misses. Landing and stopping on the green triggers the original expected-putts scoring. **Play again** returns to the tee.

The R10 panel shows the reported launch values with spin axis converted to right-positive degrees. The browser calculates flight and ground results. Read distances and scores in the browser. The phone receives a shot completion acknowledgement with placeholder distances.

## TextQL Data App bridge

To report shots while playing, start the main game with your API key set in the server environment.

```sh
TEXTQL_API_KEY="<your-api-key>" GOLF_SESSION="Practice" python3 golf.py
```

The server forwards each valid R10 shot once, even if the browser ignores it during cooldown. It sends Garmin's club selection and raw ball and club data before game adjustments. Manual shots and replays are excluded. The server logs upload results. Without a key, reporting stays off. The game honors `TEXTQL_HOST`, `TEXTQL_APP_ID` and `GOLF_SESSION` (default `Default`).

### Standalone bridge

Run this separately when the game is stopped. Both receivers use the same port.

`garmin_bridge.py` listens on the same Garmin Golf E6 Connect TCP port (`2483`) and forwards each completed shot over HTTPS to the TextQL Data App (`https://textql.textql.com/app/93f9a96b-8274-40f8-8e44-9bb4ed5ded22`) via `AppService/InvokeAppComputeFunction` (`ingest_shot`).

1. Create a TextQL API key in **Settings -> API Keys** for a user with access to the app.
2. Smoke-test the TextQL connection before pairing the R10:
   ```bash
   TEXTQL_API_KEY="<your-api-key>" python3 garmin_bridge.py --test-shot
   ```
3. Start the live bridge on a computer on the same Wi-Fi (or phone hotspot) as Garmin Golf:
   ```bash
   TEXTQL_API_KEY="<your-api-key>" python3 garmin_bridge.py --debug
   ```
   It prints the computer's LAN IP and port (`2483`). Enter that IP in Garmin Golf (**Golf Sim -> TruGolf E6 Connect -> Play on PC**). You can also open `http://<LAN-IP>:2483/` from the phone browser to verify reachability.

Override defaults with `--host`, `--app-id`, `--session`, or `--port` (or env vars `TEXTQL_HOST`, `TEXTQL_APP_ID`, `GOLF_SESSION`, `GARMIN_PORT`).

## Troubleshooting

If the app can't connect, allow Python to receive incoming TCP on port 2483, grant Garmin Golf local network access, and check that guest Wi-Fi isolation or a VPN isn't blocking the connection. If the printed IP belongs to a VPN, use the computer's Wi-Fi IPv4 address. The receiver accepts unauthenticated shots on all IPv4 interfaces. Keep it on a trusted LAN and avoid port forwarding.

This is an unofficial integration. See [Garmin's setup guide](https://support.garmin.com/en-US/?faq=8WvjbznynK8WHhmkhwHs48) and the [community R10 adapter](https://github.com/mholow/gsp-r10-adapter/blob/main/src/connections/R10Connection.cs) for the connection workflow and message conventions.
