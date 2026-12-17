---
name: mina-realism
description: Build and visually review procedural animals, scenery and physical interactions in the game-cat Three.js Moravian village from Mína’s first-person viewpoint. Use for world extensions, animation and realism fixes.
---

# Mína’s village

Work from this repository and supplied references. Keep the low autumn light, aged lime plaster, blue plinths, timber and child-friendly Czech prompts consistent with the existing village.

## Place and build

- World units are metres and Y points up. Evaluate scale at ground height plus 0.39 m and again while crouched. Check the underside of eaves, contact with the floor and the backs of buildings that used to face inaccessible land. Give visible edges thickness, joints, supports and fasteners.
- Start with the shared layout in world.js and country.js. Use terrain for soil and groundAt for walking surfaces. Keep repeated props in one placement list such as cartons. Use it for geometry, collision and interaction ranges together. Check physics.js, orbit.js and the toy collision rules when moving obstacles.
- Batch static pieces through garden.js add before flush. Give new clusters a separate random seed to avoid moving existing decorations. Vary silhouettes and embed roots and rocks before varying color. Tie moisture and reflections to the waterline in stream.js. Check the direction of moving water against the paddles.
- Shape animals along continuous anatomical sections using coat.js. Taper limb roots inside the torso, match fur direction and test joints at both extremes. Check eyes from front and side with catchlight, lids and species-appropriate pupil orientation. Merge repeated detail only within a rigid joint. The sun shadow map freezes after the first frame, so check moving contact shadows separately.
- Trigger feedback at contact. Keep mute, pause, replay and guest behavior consistent. Let nearby activity guide the player without resetting unrelated story progress.

## Verify

Run npm test and add checks for routes in both directions, interaction reach, poses and restored progress as appropriate. Start the local game with npm start. Inspect the result in WebGL at approach, close range and on return. Compare resting and moving poses, listen for repeated triggers and check browser shader errors. Remove temporary camera fixtures. Check that any new imports and assets are copied by .github/workflows/pages.yml.
