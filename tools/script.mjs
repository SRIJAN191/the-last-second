// Rebuild the transcript and local cue sheets from the playback manifest.
import { tracks } from '../src/dialogue.ts';
import { writeFileSync, mkdirSync } from 'node:fs';
const folder = process.argv[2];
if (folder) mkdirSync(folder, { recursive: true });
const order = {
  intro: 'Opening',
  power: 'I · First successful extraction',
  cup: 'I · The cup',
  village: 'II · The village path',
  jar: 'II · The falling jar',
  mill: 'III · The mill bridge',
  letter: 'III · A letter from the mill',
  tower: 'IV · The tower entrance',
  watch: 'IV · The watch bell',
  engine: 'V · The final engine',
  restore: 'Restore the Village',
  preserve: 'Preserve the Last Second',
};
let doc = `# THE LAST SECOND · Dialogue and timing

**v1.0.2 · Srijan Bisural · English**
This document includes both endings. Times are seconds from the beginning of each clip. The camera cuts at the pauses listed below. Each subtitle holds until the next line or the end of its track.

The Clockmaker begins as a storyteller and gradually admits responsibility. The daughter addresses her mother at an empty place at the table. In the mill and tower, a villager reads the Clockmaker’s words before his own voice breaks through. The second echo remains written. Its recording was blocked and is absent from the asset set.

## Picture cues

| Film | First shot | Second shot | Last shot |
| --- | --- | --- | --- |
| Opening | Child and spring | 7.03 s · Tower clock | 19.23 s · Amber relic |
| Restore | Engine and noon bell | 3.12 s · The village | 7.65 s · The cup |
| Preserve | Sealed engine | 3.61 s · The village | 7.02 s · The cup |

The opening impact lands at 10.35 s as the ridge gives way. The freeze sound follows at 18.15 s. In Restore, the returning bell and cup follow the moving mechanism and child. Preserve leaves them silent.

`;
const timestamp = (t) => new Date(Math.round(t * 1000)).toISOString().slice(11, 23);
for (const [key, title] of Object.entries(order)) {
  const track = tracks[key];
  doc +=
    '## ' +
    title +
    '\n\n' +
    (key === 'jar' ? 'Written only' : key + '.wav · ' + key + '.mp3') +
    ' · ' +
    track.duration.toFixed(2) +
    ' seconds\n\n| Start | Speaker | Text |\n| ---: | --- | --- |\n';
  let vtt = 'WEBVTT\n\n';
  for (const [i, [t, text, speaker = 'Clockmaker']] of track.lines.entries()) {
    doc += '| ' + t.toFixed(2) + ' | ' + speaker + ' | ' + text + ' |\n';
    vtt +=
      timestamp(t) +
      ' --> ' +
      timestamp(track.lines[i + 1]?.[0] ?? track.duration) +
      '\n<v ' +
      speaker +
      '>' +
      text +
      '</v>\n\n';
  }
  if (folder) writeFileSync(folder + '/' + key + '.vtt', vtt);
  doc += '\n';
}
writeFileSync('DIALOGUE.md', doc.trimEnd() + '\n');
