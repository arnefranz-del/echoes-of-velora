# The sound of two rooftops

A felt hammer plays D–A–F♯–E in the workshop. Two centuries later, glass answers with E–F♯–A–D. The last scene lets both voices play together, with the cats purring on opposite sides of the stereo field.

## Sources and rights

The score, sound design and synthesizers were written for Echoes of Velora with Codex. The original source in [src/audio](../src/audio) is covered by the [project MIT license](../LICENSE). The browser generates every sound locally. There are no sampled recordings, stock loops, external sound libraries, voice services, microphone requests or audio downloads.

| Module | What to listen for |
| --- | --- |
| [Waveforms](../src/audio/waveforms.ts) | A changing pitch excites three resonances as each cat opens and closes its mouth. The older city has the higher voice. Separate damped modes give the hammered keys, glass and bronze bells their timbres. |
| [Score](../src/audio/score.ts) | Each note specifies its position in the phrase, MIDI pitch and velocity. Motifs accompany waking, crossing time, solving a puzzle and the final meeting. Long rests leave room for the city. |
| [City](../src/audio/city.ts) | Seven filtered noise layers share one buffer. Location changes the balance of distant streets, wind, canal and leaves. The clock, birds, rustles, tram bell and passing vehicles add discrete events. |
| [Soundscape](../src/audio/index.ts) | A toe brushing the floor precedes the weight of the pad. Speed and the current surface determine the impact. Wood, stone, metal, glass and leaves have separate profiles. |
| [Mixer](../src/audio/mixer.ts) | Effects, music and ambience have independent gain controls. Two short wall reflections, a compressor, master gain and mute complete the mix. |

The wind chimes have five resonators. The order of the notes changes with the era. A spool taps the floor when it leaves the shelf, paper flutters on launch, the mouse key clicks as it turns and a neighbour answers a meow with taps on the counter. These cues use the game's own synthesizers. All text replies appear on screen.

## Integration

- Construct one `Soundscape` per session. Set the four levels in the range 0–1 and the `muted` flag. Call `void sound.unlock()` from the actual [user gesture](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices). Gameplay can continue if a browser refuses audio.
- Feed `update` the simulation delta in seconds and a `Place`. Water and foliage proximity both range from 0 to 1. Call `step` on a grounded pawfall. For `cue('shift', era)`, use the destination year. Near a moon basin, a call invites a filtered, reflected reply in the other cat’s voice. This cue is scheduled in simulation time and cancelled if you shift or leave before the reply. Bell indices 0, 1 and 2 sound D, G and A.
- Use `pause(true)` to [suspend the audio clock](https://developer.mozilla.org/en-US/docs/Web/API/AudioContext/suspend) while paused or hidden. Resume from a player gesture after an [OS interruption](https://developer.mozilla.org/en-US/docs/Web/API/BaseAudioContext/state). Call `dispose()` on teardown to stop the loops and close the context.

## Isolated audio checks

The development check used Playwright in desktop Headless Chrome 158 on macOS. A click unlocked a 44.1 kHz context. An analyser on the final gain showed a nonzero signal before mute, silence while muted and signal again after resuming. Suspension held the audio clock still. Sixty rapid pause and resume cycles retained a single context with seven persistent ambience sources. Closing twice was safe. A simulated unavailable device left the soundscape callable.

In a separate 48 kHz stereo `OfflineAudioContext` check, 32 scenarios covered the five surfaces, individual cues, alternate voices, four locations, mixed playback, deliberately overlapping events and each muted bus. The highest absolute sample in that run was 0.88823 on a scale where 1 is full scale. Each isolated muted bus returned zero. Event timings and variations change between sessions. These checks cover synthesized signals. Loudspeaker response, real mobile devices and interruption by an incoming call remain unverified.

At the workbench, a swat trips a pair of bells after 0.21 seconds. The alarm makes seven quick strikes in 1926 and only two, slightly lower, in 2126. These strikes use the existing synthesized bronze sound. Two short brushes of filtered noise accompany a tap on the yarn. Neither sound is needed to follow the story.

To repeat a listening check in the game, start a fresh session with audio enabled, listen to the workshop pendulum, walk outside and change era. Compare both meows and the sound of feet on different materials. Adjust one bus at a time, mute, pause, switch tabs and return. Confirm that sound resumes once, with the chosen levels.
