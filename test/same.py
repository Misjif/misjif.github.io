# Is the signed APK the same app as this build? Compares both without their signatures: same.py unsigned.apk signed.apk
import struct, sys, zipfile
def bare(p):
    d = open(p, 'rb').read(); e = d.rfind(b'PK\x05\x06'); size, cd = struct.unpack('<II', d[e+12:e+20])
    if d[cd-16:cd] == b'APK Sig Block 42':
        n = struct.unpack('<Q', d[cd-24:cd-16])[0]; start = cd - n - 8
        return d[:start] + d[cd:e] + d[e:e+16] + struct.pack('<I', start) + d[e+20:]
    return d
a, b = bare(sys.argv[1]), bare(sys.argv[2])
if a == b: print('same contents as this build: byte for byte, but the signature'); sys.exit(0)
x, y = ([(i.filename, i.CRC, i.file_size) for i in zipfile.ZipFile(p).infolist()] for p in sys.argv[1:3])
if x == y: print('same contents as this build: every file the same, the packing differs'); sys.exit(0)
print('DIFFERENT from this build:', sorted(set(x) ^ set(y))[:10]); sys.exit(1)
