# Where the sounds come from

The drum strokes are recordings of a real tabla by **dio_333** on Freesound, released as CC0 (public domain). I took them from the [Sonic Pi](https://github.com/sonic-pi-net/sonic-pi) sample set, in the CC0 npm package `supersonic-scsynth-samples` 0.106.3. Its notes say the original Freesound pages are no longer up, so the links below may not open.

| Here | Sonic Pi name | Freesound |
|---|---|---|
| Na | `tabla_na` | sounds/130421 |
| Tin | `tabla_tas3` | sounds/130430 |
| Tun | `tabla_tun3` | sounds/130420 |
| Te | `tabla_te1`, `tabla_te2` | sounds/130429, 130418 |
| Ge | `tabla_ghe3`, `tabla_ghe2` | sounds/130404, 130405 |
| Ke | `tabla_ke2`, `tabla_ke3` | sounds/130424, 130423 |

I matched recordings to stroke names partly by measuring their overtones, so a player may disagree with a choice. `tools/sounds.py` trims and levels them and packs them into `src/recordings.js`. The bass strokes get a little warmth so phone speakers can play them.

The drone, the small hand cymbals and the room echo are made by the code in `src/sound.js`.
