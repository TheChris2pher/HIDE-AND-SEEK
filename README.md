# Flashlight Hide & Seek

Multiplayer hide and seek in the browser. One player is the seeker with a flashlight, everyone else hides behind walls, cars and inside bushes. Get caught in the light and you're out.

- 20 maps, from a small backyard to a huge maze, in four sizes (Small, Mid-size, Large, Huge)
- Easy, Medium, Hard and Expert difficulty: shorter and narrower flashlight, darker nights, more hiding spots and smarter bots
- Rooms with a share code, up to 24 players
- Bot practice mode (you seek)
- Keyboard, mouse and touch controls

## Controls
| Action | Computer | Phone |
|---|---|---|
| Move | W A S D or arrow keys | Touch and drag |
| Aim the flashlight (seeker) | Mouse | Points where you move |
| Hide in a bush / come out | Space or E | Hide button |

## Run it on your computer
```
npm install
npm start
```
Open http://localhost:3000. Open it in two tabs with the same room code to test multiplayer.

## Deploy on Render
New → Blueprint → pick this repository → Apply. `render.yaml` sets up a free Node web service.
