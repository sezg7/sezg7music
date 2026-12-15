# sezg7music

**Live Demo:** [sezg7.github.io/sezg7music](https://sezg7.github.io/sezg7music/)

A browser-based, zero-installation music production studio (mini DAW). Start with built-in tracks, play with a MIDI or computer keyboard, edit notes, record audio, apply pitch correction, mix channels, and export as WAV.

## Story

This was my very first project, originally created in **December 2025**. Over time, I completely redesigned both its interface and feature set, evolving it into a much more capable and modern studio experience.

## Features

- **5 tabs:** Studio, Tracks, Mixer, Sound Lab, Settings
- **13 built-in tracks:** lofi, boom bap, house, pop, ambient, trap, synthwave, bossa nova, rock, hicaz, reggae, ballad, and cinematic (each opens in its own key and scale, with every note editable)
- **28 instruments:** piano, e-piano, organ, accordion, strings, guitar, saz, harp, flute, ney, clarinet, brass, marimba, vibraphone, synths, choir, bass types, and more
- **5 drum kits:** standard, 808, acoustic, lofi, and darbuka
- **Patterns (A–D) and song arrangement:** 4 patterns per channel, song sequencing up to 16 sections
- **Music theory and chord tool:** key and scale selection (major, minor, harmonic minor, dorian, mixolydian, pentatonics, blues, Hicaz), Do Re Mi or C D E notation, A4 reference tuning (415–466 Hz), scale snapping, and chord progressions
- **MIDI and keyboard support:** MIDI keyboard (including sustain pedal), computer keyboard, and on-screen piano; count-in and 1/8 or 1/16 note quantization during recording
- **Mixer and instrument designer:** per-channel volume, pan, reverb, delay, mute, solo, live level meters; custom sound design with waveform, envelope, filter, vibrato, and drive controls
- **Sound Lab:** microphone and mix recording, audio file upload, reverse, adding clips to audio tracks, pitch correction (autotune), and live tuner
- **Export and backup:** WAV export, browser auto-save, project saving, JSON import/export, light/dark theme, and 6 accent colors

## Shortcuts

| Key | Action |
|---|---|
| `A W S E D F T G Y H U J K O L P ;` | Piano keys (on drum track: `A S D F G H J K`) |
| `Z` / `X` | Octave down / up |
| `Ctrl + Z` | Undo |
| `Space` | Play / pause |

## Running the App

No setup required. Open [sezg7.github.io/sezg7music](https://sezg7.github.io/sezg7music/) directly, or open `index.html` in Chrome, Edge, or Firefox. *(Chrome or Edge is required for Web MIDI support.)*

## File Structure

- `index.html` — interface and page structure
- `style.css` — theme and layout
- `theory.js` — note, scale, chord, and melody rules
- `sound.js` — Web Audio synthesis engine, instruments, drum kits, and pitch correction
- `library.js` — built-in tracks, chord progressions, and drum patterns
- `app.js` — UI controls and playback engine

## Good to Know

- All audio is synthesized locally in the browser using the Web Audio API; no data is sent to any server.
- Pitch correction works on recorded audio rather than real-time microphone input (only the tuner runs live).
- The Hicaz scale is approximated to 12-tone equal temperament; microtones (komma) are not played.
- Recorded or uploaded audio clips reset when the page is refreshed; notes and settings are saved automatically in the browser.

## License

MIT