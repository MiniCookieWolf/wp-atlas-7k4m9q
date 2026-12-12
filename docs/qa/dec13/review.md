# Wanderpaw Omnibus visual and navigation review

## Vixen

Compare the [expression sheet](../../../assets-src/concept/vixen/vixen-expressions.png) with the [portrait](portrait.png), [nap](sleep.png), [cocktail](v8Cocktail.png), [side profile](v8Side.png) and [rear seam](v6Rear.png).

The eye now has an olive iris, a larger pupil and two small highlights. A continuous eyelid surface shades the upper iris and closes using a blink morph. The sides of the hoodie have an inner lining. Rebuilding the hair as a closed surface removed the visible breaks between locks. The hands still move as units and the baked brow, cheek and jacket details lose definition close up. The next art pass should prioritize an authored brow and mouth rig, individual fingers, and a fur material with fine directional variation.

The four poses are available in the roster viewer. The [bar portrait](night/beer0.png) and [one-handed drink](night/beer3.png) use the pose_bar clip with procedural arm and face animation. The cocktail prop is saved for reuse. The Blender source and decoded Tripo input are local assets. The game loads public/models/vixen/exterior.glb.

## Cafeteria

Compare the [earlier room](caf-qa.png) with the [first lighting and trim pass](caf-after.png). The supplied reference shows a room lit from the windows, with warm timber overhead, a textured floor, a serving counter, and people grouped around tables. The two new geometry batches add beams, panel trim, pendant shades, illuminated diffusers, posters and a notice board.

The biggest remaining gap is light and shadow. Bake soft occlusion beneath furniture and indirect window light into static surfaces, keeping Linda, the bus and moving props separate. Add campus views behind the windows, a serving counter and original background characters. Test those additions on a phone before enabling them across quality levels. A still frame with detailed fur and soft reflections is a useful target for high quality. The current browser build has simpler materials and fewer characters.

## Navigation checks

The [vascular map](xray.png) is a schematic of the game's 17 authored vessel landmarks and nine destinations. Connections can be travelled in either direction. The paths show where the bus can travel, not physiological flow or a patient scan. In the phone viewport, the renal vein returned its scan note and the lungs exit restored 3D flight.

With discovery unlocked for testing, fly to the hard palate in first person and scan after arrival. Check that the result is hard_palate rather than a neighboring ridge. Check moving collision in the esophagus, stomach and both intestinal zones. The shared displacement is a visual approximation, not a simulation of organ biomechanics.

## Digestive content checks

- The [liver anatomy review](https://pmc.ncbi.nlm.nih.gov/articles/PMC12916557/) distinguishes the four anatomical lobes from the eight Couinaud segments.
- The [bile formation review](https://pmc.ncbi.nlm.nih.gov/articles/PMC3831216/) covers active ileal transport and passive absorption.
- A [report of separate duct openings](https://pmc.ncbi.nlm.nih.gov/articles/PMC3936217/) illustrates variation at the major papilla.

These references support the edited entries. The full atlas still needs clinical and veterinary review.
