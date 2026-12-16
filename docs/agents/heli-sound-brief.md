# Helicopter sound must play in every major browser, music on every stage

Repo: D:\beavergaming. Edit only:

- app/games/helicopter/sound.ts
- public/sw.js

Do not edit index.tsx, drawing.ts, constants, helpers, biomes, or music mp3 files. index.tsx already calls initAudio, startRotor, and setMusicForBiome(0..6) on biome change. Keep that contract.

## What is broken

Two audio pipelines: Web Audio for the rotor and SFX, HTMLAudioElement for biome music.

1. public/sw.js intercepts every /music/* request and builds its own 206 response. Safari, Firefox, and some Chrome builds reject service-worker media responses, so the mp3 never plays. Vercel already serves Range correctly. The worker must stop intercepting music.

2. initAudio resumes AudioContext only when it is already suspended, and startRotor returns if ctx is null. A first call outside a user gesture leaves the context dead. Later clicks do not retry the rotor.

3. Music play() retries only on NotAllowedError, and only once. A decode failure is logged and dropped. Volume starts at 0 and fades up. If the fade loop never runs, the track stays silent even after play() succeeds.

4. iOS needs playsInline. Do not set crossOrigin (same-origin files; anonymous without CORS headers mutes the element). Do not set currentTime before readyState >= 1.

## Required behavior

- New sw.js: skipWaiting on install, on activate delete every cache whose name starts with heli-music- and clients.claim(). The fetch handler must not call respondWith. No music precache. Already-controlled tabs must update to this worker and then load mp3s from the network.

- Unlock on the first pointerdown, touchend, or keydown (window, capture). Create AudioContext with a webkitAudioContext fallback, resume it, play a one-sample silent buffer, then if a track is active call play() on it, and if the game has asked for the rotor, start it. Keep this listener until a play() actually succeeds, not a single once-listener that can fire before the element exists.

- initAudio() must be safe to call from the existing start button. It creates and resumes the context and starts the rotor if requested.

- Every biome index 0 through 6 plays its existing file: cave, dawn, deep-ocean, storm, volcano, neon-city, deep-space. Do not wire last-corridor, sector-seven-breach, or thrust-into-orbit. Those files are duplicate hashes and stay unused.

- After a successful play(), set volume to the target (about 0.32) if not muted. A fade is fine only if it cannot leave a playing track at volume 0. Mute (local and platform subscribeMute) still silences rotor and music. Pause, resume, and stop keep their current exports.

- SFX (tone, crash noise, gems) play once the context is running. Do not replace them with files.

- Clamp volume to [0,1] so Firefox does not throw IndexSizeError.

## Done when

A code read shows the worker no longer answers music requests, unlock covers Web Audio and the active music element, and all seven biome indexes have a track. Do not commit. Do not print any env value.
