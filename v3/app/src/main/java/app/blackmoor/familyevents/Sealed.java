package app.blackmoor.familyevents;

import android.content.Context;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.Key;
import java.security.KeyStore;
import java.security.SecureRandom;
import java.util.Arrays;
import java.util.regex.Pattern;

import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;

/**
 * 2.12: what's kept sealed on this phone, as the child's details are (Vault): his saved tickets and reservations (their list and
 * their pictures), and the newest emails the widget shows. Files in a folder Android never backs up, each encrypted with
 * AES-256-GCM. 3.16: under a key of their own, which is itself locked by a key made inside the phone's secure hardware (the Android
 * Keystore); that one never leaves the hardware and works only for this app on this phone. Nothing here goes over the network, to her
 * phone or into a backup.
 */
final class Sealed {
    private static final String ALIAS = "fe-seal-v1";
    private static final int IV = 12, TAG = 128;
    private static final Pattern NAME = Pattern.compile("[a-z0-9-]{1,40}");

    private Sealed() { }

    /** 2.12.3: why the last seal or open failed (the kind of error and its message, never the data), for the email check */
    private static volatile String err = "";
    static String lastError() { return err; }
    private static void fail(Exception e) { String m = e.getMessage(); err = e.getClass().getSimpleName() + (m == null ? "" : ": " + (m.length() > 120 ? m.substring(0, 120) : m)); }

    static File dir(Context c) { File d = new File(c.getNoBackupFilesDir(), "sealed"); if (!d.isDirectory()) d.mkdirs(); return d; }

    /** A small sealed text (a list as JSON): "" when there's none, "!" when it's there but can't be opened. */
    static synchronized String read(Context c, String name) {
        if (!NAME.matcher(name == null ? "" : name).matches()) return "";
        byte[] b = open(c, new File(dir(c), name + ".sealed"));
        return b == null ? (new File(dir(c), name + ".sealed").isFile() ? "!" : "") : new String(b, StandardCharsets.UTF_8);
    }

    /** Seal and keep a small text; "" removes it. */
    static synchronized boolean write(Context c, String name, String text) {
        if (!NAME.matcher(name == null ? "" : name).matches()) return false;
        File f = new File(dir(c), name + ".sealed");
        if (text == null || text.isEmpty()) return !f.exists() || f.delete();
        if (text.length() > 400_000) return false;
        return seal(c, f, text.getBytes(StandardCharsets.UTF_8));
    }

    // ---------- 3.16: A LOCK FOR THE KEY, NOT FOR EVERY PICTURE ----------
    // Up to 3.15 each picture went through the phone's security chip itself, both ways. That chip is made for keys, not pictures: in a
    // published test (KeyDroid, arxiv.org/html/2507.07927v1) a Pixel 8's took 15.4 seconds for one megabyte, and about a minute for four, where
    // the phone's own processor took 0.02. So saving a screenshot, and showing it at the door, could each take that long, with nothing on the
    // screen to say so. Now the files are locked with a key of their own (AES-256-GCM still, by the processor), and only that key, 32
    // bytes, is locked by the phone's hardware. A file says which it is by its first four bytes; one from before still opens, the slow
    // way, and is locked again the new way in the background (upgrade)
    private static final byte[] MARK = {'F', 'E', 'S', '2'};
    private static final String ALIAS2 = "fe-seal-v2";
    private static volatile byte[] data;   // the files' own key, once it's been unlocked; only in memory
    private static final Object OLD = new Object();   // the chip does one thing at a time, so the slow way waits its turn

    private static boolean marked(byte[] b) { for (int i = 0; i < MARK.length; i++) if (b.length <= i || b[i] != MARK[i]) return false; return true; }

    /** The bytes of a sealed file, or null. */
    static byte[] open(Context c, File f) {
        if (!f.isFile()) return null;
        byte[] all;
        try { all = bytes(f); } catch (IOException e) { fail(e); return null; }
        if (marked(all)) {
            try {
                byte[] k = dataKey(c, false);
                if (k == null || all.length <= MARK.length + IV) return null;
                Cipher x = Cipher.getInstance("AES/GCM/NoPadding");
                x.init(Cipher.DECRYPT_MODE, new SecretKeySpec(k, "AES"), new GCMParameterSpec(TAG, Arrays.copyOfRange(all, MARK.length, MARK.length + IV)));
                return x.doFinal(all, MARK.length + IV, all.length - MARK.length - IV);
            } catch (GeneralSecurityException | RuntimeException e) { fail(e); return null; }
        }
        return openOld(all);
    }

    /** One from before 3.16, through the phone's hardware. Nothing is ever deleted here: a key that can't be had now may be there later */
    private static byte[] openOld(byte[] all) {
        if (all.length <= IV) return null;
        synchronized (OLD) {
            for (int tries = 0; ; tries++) {
                try {
                    KeyStore ks = KeyStore.getInstance("AndroidKeyStore"); ks.load(null);
                    Key k = ks.getKey(ALIAS, null);
                    if (!(k instanceof SecretKey)) throw new GeneralSecurityException("the key from before isn't there");
                    Cipher x = Cipher.getInstance("AES/GCM/NoPadding");
                    x.init(Cipher.DECRYPT_MODE, k, new GCMParameterSpec(TAG, Arrays.copyOfRange(all, 0, IV)));
                    return x.doFinal(all, IV, all.length - IV);
                } catch (GeneralSecurityException | IOException | RuntimeException e) {
                    fail(e);
                    if (tries >= 2) return null;
                    try { Thread.sleep(150L << tries); } catch (InterruptedException i) { Thread.currentThread().interrupt(); return null; }
                }
            }
        }
    }

    /** Seal bytes into a file: written whole to a new file, read back, then put in place */
    static boolean seal(Context c, File f, byte[] b) {
        File part = new File(f.getParentFile(), f.getName() + ".part");
        try {
            byte[] k = dataKey(c, true);
            if (k == null) return false;
            byte[] iv = new byte[IV]; new SecureRandom().nextBytes(iv);
            Cipher x = Cipher.getInstance("AES/GCM/NoPadding");
            x.init(Cipher.ENCRYPT_MODE, new SecretKeySpec(k, "AES"), new GCMParameterSpec(TAG, iv));
            byte[] sealed = x.doFinal(b);
            try (FileOutputStream out = new FileOutputStream(part)) { out.write(MARK); out.write(iv); out.write(sealed); out.getFD().sync(); }
            if (part.length() != MARK.length + IV + sealed.length) throw new IOException("not written whole");
            if (part.renameTo(f)) return true;
            err = "couldn't put the file in place";
            return false;
        } catch (GeneralSecurityException | IOException | RuntimeException e) {
            fail(e);
            part.delete();
            return false;
        }
    }

    private static File keyFile(Context c) { return new File(dir(c), "key2.lock"); }

    /** The files' own key: unlocked from its file by the phone's hardware, or made (make) when there isn't one yet. Null: not now. A key
     *  that's there and won't unlock is tried three times, then left alone: nothing is deleted, and the next try may work */
    private static synchronized byte[] dataKey(Context c, boolean make) throws GeneralSecurityException {
        if (data != null) return data;
        File f = keyFile(c);
        for (int tries = 0; ; tries++) {
            try {
                KeyStore ks = KeyStore.getInstance("AndroidKeyStore"); ks.load(null);
                if (f.isFile()) {
                    Key k = ks.getKey(ALIAS2, null);
                    if (k instanceof SecretKey) {
                        byte[] all = bytes(f);
                        Cipher x = Cipher.getInstance("AES/GCM/NoPadding");
                        x.init(Cipher.DECRYPT_MODE, k, new GCMParameterSpec(TAG, Arrays.copyOfRange(all, 0, IV)));
                        byte[] d = x.doFinal(all, IV, all.length - IV);
                        if (d.length != 32) throw new GeneralSecurityException("not a key");
                        return data = d;
                    }
                    if (tries < 2 || ks.containsAlias(ALIAS2)) throw new GeneralSecurityException("the phone's key isn't there");
                    // three times over, the phone says it has no such key: what it locked can't be opened again. It's set aside, not deleted
                    if (!make) return null;
                    File old = new File(dir(c), "key2.lost"); old.delete(); if (!f.renameTo(old)) return null;
                }
                if (!make) return null;
                KeyGenerator g = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
                g.init(new KeyGenParameterSpec.Builder(ALIAS2, KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
                        .setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                        .setKeySize(256).setRandomizedEncryptionRequired(true).build());
                SecretKey k = g.generateKey();
                byte[] d = new byte[32]; new SecureRandom().nextBytes(d);
                Cipher x = Cipher.getInstance("AES/GCM/NoPadding"); x.init(Cipher.ENCRYPT_MODE, k);
                byte[] iv = x.getIV(), w = x.doFinal(d);
                if (iv == null || iv.length != IV) throw new GeneralSecurityException("no IV");
                File part = new File(dir(c), "key2.part");
                try (FileOutputStream out = new FileOutputStream(part)) { out.write(iv); out.write(w); out.getFD().sync(); }
                if (!part.renameTo(f)) throw new IOException("couldn't keep the key");
                return data = d;
            } catch (GeneralSecurityException | IOException | RuntimeException e) {
                fail(e);
                if (tries >= 2) return null;
                try { Thread.sleep(120L << tries); } catch (InterruptedException i) { Thread.currentThread().interrupt(); return null; }
            }
        }
    }

    /** What's still locked the old way, locked again the new way, one file at a time: the old one stays until the new one has been read back.
     *  Run in the background, once a start; done, it finds nothing. How many it changed */
    private static final java.util.concurrent.atomic.AtomicBoolean UP = new java.util.concurrent.atomic.AtomicBoolean();
    static int upgrade(Context c) {
        if (!UP.compareAndSet(false, true)) return 0;
        int n = 0;
        try {
            for (File d : new File[]{dir(c), new File(c.getNoBackupFilesDir(), "tix")}) {
                File[] L = d.listFiles(); if (L == null) continue;
                Arrays.sort(L, (a, b) -> Long.compare(b.lastModified(), a.lastModified()));
                for (File f : L) {
                    if (!f.getName().endsWith(".sealed")) continue;
                    byte[] all; try { all = bytes(f); } catch (IOException e) { continue; }
                    if (marked(all)) continue;
                    long was = f.lastModified();
                    byte[] b = openOld(all); if (b == null) continue;
                    synchronized (Sealed.class) {   // changed meanwhile (a list saved again): that one is already the new way
                        if (!f.isFile() || f.lastModified() != was) continue;
                        File t = new File(f.getParentFile(), f.getName().replace(".sealed", ".new"));
                        if (seal(c, t, b) && Arrays.equals(b, open(c, t)) && t.renameTo(f)) n++; else t.delete();
                    }
                }
            }
        } finally { UP.set(false); }
        return n;
    }

    /** Is what's sealed readable? "" yes, or nothing's sealed; "locked": not now, try again; "lost": the phone has no such key any more */
    static String state(Context c, String name) {
        File f = new File(dir(c), name + ".sealed");
        if (!f.isFile()) return "";
        try {
            byte[] all = bytes(f);
            if (open(c, f) != null) return "";
            if (marked(all) && (dataKey(c, false) != null || !keyFile(c).isFile())) return "lost";   // its own key works, or is gone: another try won't change that
            KeyStore ks = KeyStore.getInstance("AndroidKeyStore"); ks.load(null);
            return ks.containsAlias(marked(all) ? ALIAS2 : ALIAS) ? "locked" : "lost";
        } catch (GeneralSecurityException | IOException | RuntimeException e) { fail(e); return "locked"; }
    }

    /** A list whose key is gone, set aside (never deleted), so a new one can be kept */
    static synchronized boolean aside(Context c, String name) {
        if (!NAME.matcher(name == null ? "" : name).matches() || !"lost".equals(state(c, name))) return false;
        File f = new File(dir(c), name + ".sealed"), to = new File(dir(c), name + ".lost");
        to.delete(); return f.renameTo(to);
    }

    /** Test builds only: locks a text the way 3.15 and before did, so the phone test can see one still open */
    static boolean sealOld(Context c, File f, byte[] b) {
        try {
            KeyStore ks = KeyStore.getInstance("AndroidKeyStore"); ks.load(null);
            Key k = ks.getKey(ALIAS, null);
            if (!(k instanceof SecretKey)) {
                KeyGenerator g = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
                g.init(new KeyGenParameterSpec.Builder(ALIAS, KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT).setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).setKeySize(256).build());
                k = g.generateKey();
            }
            Cipher x = Cipher.getInstance("AES/GCM/NoPadding"); x.init(Cipher.ENCRYPT_MODE, k);
            byte[] iv = x.getIV(), w = x.doFinal(b);
            try (FileOutputStream out = new FileOutputStream(f)) { out.write(iv); out.write(w); }
            return true;
        } catch (GeneralSecurityException | IOException | RuntimeException e) { fail(e); return false; }
    }

    /** Settings, "Clear what the app knows": every sealed file and the key, gone. */
    static synchronized void forget(Context c) {
        files(c);
        data = null;
        try { KeyStore ks = KeyStore.getInstance("AndroidKeyStore"); ks.load(null); ks.deleteEntry(ALIAS); ks.deleteEntry(ALIAS2); }
        catch (GeneralSecurityException | IOException e) { /* nothing left to open it with either way */ }
    }

    /** Every sealed file (the lists, the widget's emails, the tickets' pictures) deleted */
    private static void files(Context c) {
        File d = new File(c.getNoBackupFilesDir(), "sealed");
        File[] all = d.listFiles();
        if (all != null) for (File f : all) f.delete();
        File t = new File(c.getNoBackupFilesDir(), "tix");
        File[] tx = t.listFiles();
        if (tx != null) for (File f : tx) f.delete();
    }

    static byte[] bytes(File f) throws IOException {
        try (InputStream in = new FileInputStream(f)) { return bytes(in, 40 << 20); }
    }

    static byte[] bytes(InputStream in, int most) throws IOException {
        try (InputStream s = in; ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            byte[] b = new byte[16384];
            for (int n; (n = s.read(b)) > 0; ) { out.write(b, 0, n); if (out.size() > most) throw new IOException("too big"); }
            return out.toByteArray();
        }
    }
}
