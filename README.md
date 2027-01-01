# 🍕 Who Stole My Pizza?!

A 2D cartoon detective adventure (Phaser 3 + React + TypeScript).

## Play
    npm install
    npm run build
Then open `dist/index.html` in any modern browser (it is a single, self-contained file).
For development: `npm run dev`.

## Controls
Move: WASD / arrows / tap / joystick · Interact: click, tap, E or Space
Notebook: N · Inventory: I · Map: M · Mute: V · Pause: Esc

## Layout
    src/game      state & saves, story data, dialogue trees, rooms, audio
    src/phaser    menu and house scenes, movement, collision, pathfinding
    src/art       original vector character sprites and item illustrations
    src/ui        menus, HUD, dialogue, notebook, mini-games, endings
    src/assets    painted backgrounds and cutscene art
