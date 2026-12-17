# Is the signed APK the same app as this build? same.py unsigned.apk signed.apk
# Only one file may differ: the build notes there which source commit it came from.
import re, struct, sys, zipfile
NOTE = 'META-INF/version-control-info.textproto'
def bare(p):
    d = open(p, 'rb').read(); e = d.rfind(b'PK\x05\x06'); size, cd = struct.unpack('<II', d[e+12:e+20])
    if d[cd-16:cd] == b'APK Sig Block 42':
        n = struct.unpack('<Q', d[cd-24:cd-16])[0]; start = cd - n - 8
        return d[:start] + d[cd:e] + d[e:e+16] + struct.pack('<I', start) + d[e+20:]
    return d
if bare(sys.argv[1]) == bare(sys.argv[2]): print('same contents as this build: byte for byte, but the signature'); sys.exit(0)
z = [zipfile.ZipFile(p) for p in sys.argv[1:3]]; x, y = ({i.filename: (i.CRC, i.file_size) for i in q.infolist()} for q in z)
other = [k for k in sorted(set(x) | set(y)) if x.get(k) != y.get(k)]
if other in ([], [NOTE]):
    made = re.search(rb'revision: "([0-9a-f]{7})', z[1].read(NOTE)) if NOTE in y else None
    print('same contents as this build: every file the same' + (f', built from commit {made[1].decode()}' if other else '')); sys.exit(0)
print('DIFFERENT from this build:', other[:10]); sys.exit(1)
