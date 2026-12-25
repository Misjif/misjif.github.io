# signs an APK the way Android 9+ wants it (signature schemes v2 and v3): sign_pem.py in.apk out.apk key.pem
import struct, hashlib, sys, re
from cryptography.hazmat.primitives.serialization import Encoding, PublicFormat, load_pem_private_key
from cryptography import x509
from cryptography.hazmat.primitives.asymmetric import padding
from cryptography.hazmat.primitives import hashes
RSA = 0x0103   # RSASSA-PKCS1-v1_5 with SHA2-256
u32 = lambda n: struct.pack('<I', n); u64 = lambda n: struct.pack('<Q', n); lp = lambda b: u32(len(b)) + b; seq = lambda xs: lp(b''.join(lp(x) for x in xs))
def parts(d):
    e = d.rfind(b'PK\x05\x06'); assert e > 0 and e + 22 + struct.unpack('<H', d[e+20:e+22])[0] == len(d), 'end of the zip'
    size, cd = struct.unpack('<II', d[e+12:e+20]); assert cd + size == e, 'zip directory'; assert d[cd-16:cd] != b'APK Sig Block 42', 'already signed'
    return d[:cd], d[cd:e], d[e:], cd
def digest(sections):
    c = [hashlib.sha256(b'\xa5' + u32(len(x)) + x).digest() for s in sections for x in (s[o:o+(1 << 20)] for o in range(0, len(s), 1 << 20))]
    return hashlib.sha256(b'\x5a' + u32(len(c)) + b''.join(c)).digest()
def whole(path):   # the key file's two parts, their lines put back as they should be: copied on a phone and pasted into a secret, they can lose their line breaks or gain spaces
    p = {k: re.sub(r'\s+', '', b) for k, b in re.findall(r'-----BEGIN ([A-Z ]+)-----(.*?)-----END \1-----', open(path, encoding='utf8', errors='replace').read(), re.S)}
    key, cert = next((k for k in p if k.endswith('PRIVATE KEY')), None), 'CERTIFICATE' if 'CERTIFICATE' in p else None
    if not key or not cert: sys.exit('the key is not whole: it needs all of the file, the private key and the certificate' + (' (the certificate is missing)' if key else ' (the private key is missing)' if cert else ''))
    return ''.join(f'-----BEGIN {k}-----\n' + '\n'.join(p[k][i:i+64] for i in range(0, len(p[k]), 64)) + f'\n-----END {k}-----\n' for k in (key, cert)).encode()
def sign(src, dst, pem_path):
    pem = whole(pem_path); key = load_pem_private_key(pem, None); cert = x509.load_pem_x509_certificate(pem[pem.index(b'-----BEGIN CERTIFICATE'):]); der = cert.public_bytes(Encoding.DER); pub = key.public_key().public_bytes(Encoding.DER, PublicFormat.SubjectPublicKeyInfo)
    files, directory, end, cd = parts(open(src, 'rb').read()); dg = seq([u32(RSA) + lp(digest([files, directory, end]))]); sig = lambda b: seq([u32(RSA) + lp(key.sign(b, padding.PKCS1v15(), hashes.SHA256()))])
    two = dg + seq([der]) + seq([u32(0xbeeff00d) + u32(3)]) + lp(b''); v2 = seq([lp(two) + sig(two) + lp(pub)])
    lo, hi = u32(28), u32(0x7fffffff); three = dg + seq([der]) + lo + hi + lp(b''); v3 = seq([lp(three) + lo + hi + sig(three) + lp(pub)])
    pairs = b''.join(u64(len(v) + 4) + u32(i) + v for i, v in ((0x7109871a, v2), (0xf05368c0, v3))); pad = -(len(pairs) + 8 + 4 + 32) % 4096; pairs += u64(pad + 4) + u32(0x42726577) + bytes(pad)
    size = u64(len(pairs) + 24); block = size + pairs + size + b'APK Sig Block 42'; assert len(block) % 4096 == 0
    open(dst, 'wb').write(files + block + directory + end[:16] + u32(cd + len(block)) + end[20:]); print('signed', dst, len(files) + len(block) + len(directory) + len(end), 'bytes'); print('certificate', ':'.join(f'{b:02X}' for b in hashlib.sha256(der).digest()))
if __name__ == '__main__':
    sign(sys.argv[1], sys.argv[2], sys.argv[3])
