# Mína na zahradě

[Play Mína on GitHub Pages](https://martinpesout.github.io/game-cat/). Pushes to `main` run the tests and publish the static game via `.github/workflows/pages.yml`.

Run `npm ci` and `npm start` with Node.js and Python 3 installed. Open
http://127.0.0.1:5173/ in a browser with WebGL 2 and half-float render targets.
The game serves local assets and Three.js r185. No external runtime services.

The outdoor soundtrack opens with Autumn Whispers in Moravia. After each song, 20–50 seconds of village ambience precede the next weather-based selection. Moravian Morning Mist is preferred in rain or cloud, and the two original Moravian Meadows tracks share a 23% chance during clear spells. No song plays twice in a row. The attics and mill keep their own music. Light rain follows the visible shower and sounds softer indoors.

The game opens as **Host** (guest) every time. Guest progress lasts only until the page closes, reloads or another player starts. Choose **Profily** on the title or pause screen to add a nickname, rename the current player or switch players. Each profile saves one adventure in this browser on this device. The last grounded position, view, route, score and chick escort are saved automatically. Movable objects and the mouse's evasive movements reset when loading a save. Clearing site data removes all profiles.

Click or press a movement key to skip the opening camera move. Hold Shift to run.
Space jumps in the open or performs the nearby action shown on screen. Stop to paw at a leaf pile or move toward it to jump. Left click still swipes freely.
X toggles sneaking until a jump or catch. Wait quietly to lure a shy mouse closer. Press M or tap the paw to sense nearby discoveries, follow an animal or find a way down from the attic. The glow lasts six seconds. Looking around cancels the turn.

During play, press J or Tab or tap the illustrated diary to check mouse catches, chick rescue, squirrel supplies, the hedgehog nest and badges. Turn pages with the arrows or the on-screen buttons. Pick **Ukázat cestu** for a short hint about any adventure.
The mouse and chick are available together from the start. Follow the peeping, meow with Q near the lost chick and walk with it to the coop. It waits if you wander away. The third story is independent too. At the walnut tree across the footbridge opposite the bell tower press Space to grip the trunk. W/S or ↑/↓ climb or descend. A/D or ←/→ move around the trunk and turn the view on branches. Press Space beside a marked fork, then W to walk along it. Press Space or click near each walnut to call the squirrel. Space crosses between the lower two boughs, S returns to the trunk and continues down. C changes the view, M highlights the way. On touch screens use the arrows and the bottom-right action button.

Named profiles keep collected nuts and the summit badge, and resume at the last safe ground position if saved in the tree. The squirrel chapter uses the same recorded Czech guide as the other adventures, with device speech as a fallback in the journal.

For **Ježkův domeček**, cross the first log and turn left. Find the hedgehog by the hedge and follow it to the apple tree. Face each of the three leaf patches in any order and use Space or the paw to sweep it toward the roots. Profiles remember the encounter and individual sweeps. Three recorded Czech guide clips cover the encounter, leaf sweeping and sleeping hedgehog.

For **Ptačí koncert**, look for the wooden feeder by the hedge a few steps past the gate along the right fence. Press Space or tap the paw. Meet six birds over five rounds, then pick the right bird with 1–4 or tap it. Space repeats the sound, Escape leaves. Later visits offer randomized puzzles by name, sound or a pair of sounds in order. Named profiles remember completed rounds and bird sightings. Guest play lasts for the session.

Open **J → Zvířátka** for the illustrated atlas and audio samples. Turn pages with the gold edge tabs or the left and right arrow keys. Czech guide recordings play before each new sample. The device voice is a fallback. Bird sounds are local field recordings. See [credits and licenses](assets/concert/credits.txt) for attribution and edits.

## Around the village

Slip through the loose boards beside the closed gate in the right fence between the houses. The lane leads across the brook to a bell tower and a paddock. Face the rope and press Space to ring the bell.
Under the shingled canopy on the bridge side of the bell tower, press Space or tap the paw to play **Mína muzikantka**. Echo the lit bells with 1–5 or touch. A wrong note replays the current tune from the beginning and keeps earlier rounds complete. Space repeats the example and Escape returns to the village. Each of five tunes colors part of the badge. A short chord confirms each correct answer. After the fifth tune, a fanfare leads into free play. Each later visit starts with one random five-note challenge and returns to free play when solved. Choose Hrát volně to improvise, Nová výzva to try another challenge or Od začátku to replay the lessons. Named profiles resume at the next tune.
Face the apple basket outside the cottage, the laundry basket inside, the suitcase and hay in the two attics, or enter the coop to find the straw nest. Press Space to hide and move or press Space again to leave. Walk through the puddle to leave paw prints. In the kitchen use Space near the cup or milk bowl and C by the bed to rest. Standing still in the bed for three seconds starts a sequence of sleepy blinks before Mína settles down. Move or press C to wake up. Reduced motion keeps this manual.

The full adventure awards 13 points for 11 catches, the rescue and batting the yarn. Crossing beams and doorways earns no extra points.
**Tajemství starého mlýna** starts on the near bank beside the footbridge. Open the sluices, find the low hatch in the blue wall and follow the flour tracks. Face each crate, hold ↑ or W and press Space to climb. Repair the gear train, cross the lowered bridge and meet the dormouse in the loft. Return downstairs to the grain bin by the millstones. Align the chutes to uncover the missing hazelnut. Press Space to pick it up, climb back to the loft and press Space again to put it down. Back away to give the dormouse room. Try the optional scales near the entrance as often as you like. Use M for a hint. Walk down the crates, cross the bridge back and leave through the low sunlit opening. Puzzles support clicks, touch and number keys. Named profiles remember the last safe platform and whether Mína is carrying the nut. The journal plays the recorded Czech guide for the current objective and five badge hints, with device speech as a fallback.

The village keeps its exterior mill. Approaching it dynamically imports the workshop and a separate interior scene. Only the active scene renders, sharing the renderer and existing textures. After 30 seconds away, the game releases interior geometry, materials and private textures.

After the last point, Mína can keep exploring. Pause to resume or choose **Začít příběh znovu** to replay the story. Named profiles remember where Mína last stood in free play.
Follow the rescued chick up the ramp and through the small opening of the coop to visit its straw nest. Two other chicks still freely explore the garden.
The soundtrack alternates between two tracks.

Both attics are optional detours. Find the outdoor ladder against the green-shuttered gable on the left between the second and third hedges. In the cottage, turn left beyond the door and approach the ladder by the stove.
Press Space (or tap Nahoru) to climb. Jump onto straw bales and press M to find the hatch.
Press Space (or tap Dolů) beside it to descend. The garden soundtrack fades into Misty Village Paths as the climb starts and resumes downstairs. The boards occasionally creak underfoot in both attics.

Glowing paws mark the first encounter with each animal. Move with WASD, turn with the mouse
(drag if pointer lock is unavailable) or arrow keys, and jump with Space.
Press C or tap Mína to sit and watch the camera orbit. Press C again, tap the scene or move to return. After 12 seconds of inactivity the camera circles Mína. She looks around, follows nearby butterflies, sits down, washes a paw, stretches and yawns. After about a minute she lies down and eventually purrs. The timing varies each time.

Short camera shots can accompany a catch, a leap over a beam, entering the cottage, batting the wool or landing in leaves or water. Once a shot starts, it plays to the end. You can release a movement key to stop or pause and resume the shot. New directions take effect when the camera returns. Reduced motion disables the automatic orbit and these shots.
Press E or tap Umýt to watch Mína lick a paw and wash her face. Press Q or tap Mňau to meow. Press P or Escape to pause. On a touchscreen drag to turn, hold ↑ to move
and tap the bottom-right button to jump or interact. There is no timer or failure condition.

## Rendering

- world.js generates the shared garden layout. The worker scatters leaves and grass.
- npm run bake uses Clang C++17 and Node to rebuild assets/gi.bin. The included
  bake is ready to use. It stores a 144 × 240 RGB ground irradiance map, then
  18 layers of 12 × 20 RGB probes (three heights, ±X, ±Y, ±Z). Each sample
  location uses 768 cosine-weighted paths with up to five diffuse bounces.
  The BVH uses axis-aligned proxies for buildings and hedges. Foliage cards,
  small props and the moving mouse are outside the bake.
- WebGL combines the bake with direct light, a PCF shadow map, one planar
  puddle reflection and screen-space depth effects. Fog uses screen-space
  light visibility. History blends frames without motion reprojection.
- Append ?hdr to try experimental WebGPU presentation on HDR displays.
  Half-float readback can reduce performance. Standard output is SDR.
- The cover and two source atlases are original generated images. The m and f
  files are cropped tiles. The garden has modeled grass blades, bark-covered
  limbs and folded, textured leaf clusters. Beyond the fences, two belts of branching trees use simpler folded sprays that move with the orchard wind.
- Open /preview-mouse.html#cat to inspect Mína and the other animals. The mammals and chicks
  share the procedural coat geometry. Their movement runs on the game clock.
