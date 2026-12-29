# Pocket planet

A tiny 3D world you can hold. Shape the land, pour in the sea, sow some seeds and light a fire. Then leave it alone and see what happens.

Open `index.html` in a browser. There is nothing to install.

## Playing

| Tool | Key | What it does |
|---|---|---|
| Turn | 1 | Drag to spin the planet. Dragging beside the planet, or with two fingers, always turns it. |
| Raise land | 2 | Hold to push land up: beach, then grass, rock and snow. |
| Pour sea | 3 | Hold to let the sea in. |
| Sow seeds | 4 | Drag over land. What grows depends on the height and how near the sea is. |
| Light a fire | 5 | Tap land. People find it and a town begins. |
| Meteor | 6 | Makes a hole. |

Arrow keys turn the planet, Space uses the tool at the centre, and the scroll wheel or + and - zoom.

A town usually reaches the moon in 60 to 90 years, which is about a minute and a half. **Faster** makes that four times quicker. The planet is saved in this browser.

## Files

- `js/planet.js`: the world and its rules, with no graphics. `live(dt)` is one step of time. The diary jokes are here too.
- `js/models.js`: every tree, house, sheep and boat, built from simple shapes.
- `js/main.js`: drawing, tools, saving.
- `js/sound.js`: sounds, made in the browser.
- `lib/three.min.js`: three.js r159 (MIT licence).
