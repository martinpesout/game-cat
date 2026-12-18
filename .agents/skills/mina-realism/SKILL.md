---
name: mina-realism
description: Build and visually review procedural animals, scenery and physical interactions in the game-cat Three.js Moravian village from Mína’s first-person viewpoint. Use for world extensions, animation, realism fixes and rendering performance work and Czech ElevenLabs guide narration in game-cat.
---

# Mína’s village

Work from this repository and supplied references. Keep the low autumn light, aged lime plaster, blue plinths, timber and child-friendly Czech prompts consistent with the existing village.

## Czech voiceover

- For guide narration, use `PRUVODCE.md` at the repository root as the review script. Keep the warm grandfather voice. Place short English Eleven v4 audio tags at changes in delivery. Try `[curious]` for a discovery, `[reassuringly]` after a setback and `[whispers]` for a brief stealth cue. Keep instructions clear and avoid startling children.
- Match each MP3 heading to one key in `guide.js` including badge hints from `memories.js`. Strip tags and verify exact text against the exported `lines`. Keep tags out of the journal and device speech.
- Separate script review from recording. When recording is requested, use the approved tagged paragraphs with a compatible model such as `eleven_v4`. Check pronunciation, pace, quiet cues and music balance before replacing existing clips.

## Place and build

- World units are metres and Y points up. Evaluate scale at ground height plus 0.39 m and again while crouched. Check the underside of eaves, contact with the floor and the backs of buildings that used to face inaccessible land. Give visible edges thickness, joints, supports and fasteners.
- Start with the shared layout in world.js and country.js. Use terrain for soil and groundAt for walking surfaces. Keep repeated props in one placement list such as cartons. Use it for geometry, collision and interaction ranges together. Check physics.js, orbit.js and the toy collision rules when moving obstacles.
- Give new clusters a separate random seed to avoid moving existing decorations. Vary silhouettes and embed roots and rocks before varying color. Tie moisture and reflections to the waterline in stream.js. Check the direction of moving water against the paddles.
- Shape animals along continuous anatomical sections using coat.js. Taper limb roots inside the torso, match fur direction and test joints at both extremes. Check eyes from front and side with catchlight, lids and species-appropriate pupil orientation. Merge repeated detail only within a rigid joint. The sun shadow map freezes after the first frame, so check moving contact shadows separately.
- Trigger feedback at contact. Keep mute, pause, replay and guest behavior consistent. Let nearby activity guide the player without resetting unrelated story progress.

## Keep new scenery and animals efficient

Reuse `visibility.js` through the garden’s existing `view`. Run visibility checks once in `prepareView` after the cinematic camera settles and before reflection passes. Keep all shadow casters for the first frame. Preserve resolution, lighting, foliage density and visible animation quality.

- **Water.** Reuse the shared puddle reflector and the stream reflection for the mill race. When extending the stream, cover each bend and every surface sampling the reflection with world-space bounds. Skip the pass only if every section is outside the camera view or fully screened by the terrain grid. Recheck `horizons` when moving the bank or extending the map. A jump or loft view can reveal water hidden at ground level.
- **Static geometry.** Use `add` before `flush` in `garden.js`. Group simple opaque pieces by material in larger spatial tiles (currently 14 m). Keep detailed and transparent pieces in smaller tiles (7 m). Preserve picket and post instance order because `village.js` uses `gl_InstanceID` for oak grain. For separate batches, call `view.track` once after filling instance matrices. Include wind displacement and track the grass LOD parent as in `plants.js`.
- **Buildings.** Use solid wall sections from `world.js` as occluders. Leave doors and windows open. Cull a batch only when its entire projected bounds are hidden and no active reflection needs it. Restrict wall tests to nearby buildings to keep indoor frame costs low.
- **Animals.** Advance movement, behaviour and gait phase every frame. Use `view.show(root, radius)` to skip distant unseen pose work, with room for limbs, wings and shadows. Use `view.pose` when gameplay owns visibility, as for the hiding mouse. Restore the current pose immediately on camera return, including in reflections.

## Verify

Run npm test and add checks for routes in both directions, interaction reach, poses and restored progress as appropriate. Start the local game with npm start. Inspect the result in WebGL at approach, close range and on return. Compare resting and moving poses, listen for repeated triggers and check browser shader errors. Remove temporary camera fixtures. Check that any new imports and assets are copied by .github/workflows/pages.yml.

For performance changes, compare warmed runs before and after at the same resolution, seed, camera poses, weather and animation times. Include the garden, both directions across the meadow, water close up, a doorway and an interior. Alternate run order and report median frame time alongside draw calls and triangles. Label readback overhead when timing captured frames. Compare matched frames pixel by pixel and investigate differences. Test camera turns, jumps, reflection-only animals and shadow coverage in motion.
