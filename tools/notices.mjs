import { readFileSync, writeFileSync } from 'node:fs';
const names = ['three', '@fontsource/manrope', '@fontsource/cinzel'];
const notices = names.map((n) => n + '\n\n' + readFileSync('node_modules/' + n + '/LICENSE', 'utf8'));
notices.push(
  '@dimforge/rapier3d-compat 0.19.0 · Dimforge contributors\n\n' +
    readFileSync('tools/Apache-2.0.txt', 'utf8'),
);
writeFileSync('THIRD_PARTY.txt', notices.join('\n\n'));
