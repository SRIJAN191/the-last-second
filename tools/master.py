"""Offline dialogue mastering. Pass the voice asset folder as argv[1]."""
from pathlib import Path
from subprocess import check_call
import sys

root = Path(sys.argv[1])
for directory in ('masters', 'mp3'):
    (root / directory).mkdir(exist_ok=True)

# Source take, in/out in seconds, clip gain after analysis (dB).
edits = {
    'intro': ('intro', 0, 31, 19.69),
    'restore': ('endings', 0, 13, 22.35),
    'preserve': ('endings', 13.45, 28, 20.65),
    'power': ('chapters', 0, 4.65, 20.6),
    'village': ('chapters', 4.92, 8.95, 22.06),
    'mill': ('chapters', 9.15, 13.35, 21.12),
    'tower': ('chapters', 13.49, 18, 22.7),
    'engine': ('chapters', 18.35, 24, 25.6),
    'letter': ('memories', 0, 12.6, 10.8),
    'watch': ('memories', 12.9, 25, 12.88),
    'cup': ('cup', 0, 6, 21.05),
}
for name, (take, start, end, gain) in edits.items():
    source = root / 'raw' / (take + '.wav')
    target = root / 'masters' / (name + '.wav')
    deploy = root / 'mp3' / (name + '.mp3')
    filters = ('pan=mono|c0=0.5*c0+0.5*c1,highpass=f=65,afade=t=in:d=0.045,'
               f'afade=t=out:st={end-start-.08}:d=0.08')
    if name in ['letter', 'watch']:
        # Bring up the quieter speaker at the handover, inside the pause.
        filters += ",volume='if(gt(t,8.72),3.45,1)':eval=frame"
    filters += f',volume={gain}dB,alimiter=limit=0.78:attack=4:release=65:level=0:latency=1'
    check_call(['ffmpeg', '-n', '-loglevel', 'error', '-ss', str(start), '-t',
                str(round(end-start,3)), '-i', source, '-af', filters, '-ar','48000',target])
    check_call(['ffmpeg', '-n', '-loglevel','error','-i',target,'-b:a','112k',deploy])
