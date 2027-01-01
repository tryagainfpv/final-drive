// shots.mjs DIR: the computed shots from js/gunsynth.js as raw sound, for tools/sounds.py to put under the recorded ones
import {GUNS, shot} from '../js/gunsynth.js'; import fs from 'fs';
fs.mkdirSync(process.argv[2], {recursive: true}); for (const n in GUNS) for (let v = 1; v < 4; v++) fs.writeFileSync(`${process.argv[2]}/${n}-${v}.f32`, Buffer.from(shot(n, v, 44100).buffer));
