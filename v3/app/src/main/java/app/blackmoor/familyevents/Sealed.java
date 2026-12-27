package app.blackmoor.familyevents;

import android.content.Context;
import android.content.pm.PackageManager;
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
import java.util.Arrays;
import java.util.regex.Pattern;

import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/**
 * 2.12: what's kept sealed on this phone, as the child's details are (Vault): his saved tickets and reservations (their list and
 * their pictures), and the newest emails the widget shows. Files in a folder Android never backs up, each encrypted with
 * AES-256-GCM under a key made inside the phone's secure hardware (the Android Keystore, StrongBox when the phone has it). The key
 * never leaves that hardware and works only for this app on this phone. Nothing here goes over the network, to her phone or into
 * a backup.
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

    /** The bytes of a sealed file, or null. */
    static byte[] open(Context c, File f) {
        if (!f.isFile()) return null;
        try {
            byte[] all = bytes(f);
            if (all.length <= IV) return null;
            Cipher x = Cipher.getInstance("AES/GCM/NoPadding");
            x.init(Cipher.DECRYPT_MODE, key(c, false), new GCMParameterSpec(TAG, Arrays.copyOfRange(all, 0, IV)));
            return x.doFinal(all, IV, all.length - IV);
        } catch (GeneralSecurityException | IOException | RuntimeException e) {
            fail(e);
            return null;
        }
    }

    /** Seal bytes into a file: written whole to a new file, then put in place. 2.12.3: if the phone's key can't seal (a StrongBox
     *  key that made but won't work, say) while nothing is sealed under it yet, it's made again in the phone's ordinary secure
     *  hardware and tried once more; what went wrong is kept for the email check. */
    static boolean seal(Context c, File f, byte[] data) {
        if (sealOnce(c, f, data)) return true;
        if (nothingSealed(c, f)) {
            try { KeyStore ks = KeyStore.getInstance("AndroidKeyStore"); ks.load(null); ks.deleteEntry(ALIAS); noStrong = true; }
            catch (GeneralSecurityException | IOException e) { return false; }
            return sealOnce(c, f, data);
        }
        return false;
    }

    /** 2.12.3: no sealed file but this one (and no ticket pictures): a new key loses nothing */
    private static boolean nothingSealed(Context c, File f) {
        File[] a = dir(c).listFiles(), t = new File(c.getNoBackupFilesDir(), "tix").listFiles();
        if (a != null) for (File x : a) if (x.getName().endsWith(".sealed") && !x.getName().equals(f.getName())) return false;
        return t == null || t.length == 0;
    }
    private static volatile boolean noStrong;

    private static boolean sealOnce(Context c, File f, byte[] data) {
        File part = new File(f.getParentFile(), f.getName() + ".part");
        try {
            Cipher x = Cipher.getInstance("AES/GCM/NoPadding");
            x.init(Cipher.ENCRYPT_MODE, key(c, !noStrong && c.getPackageManager().hasSystemFeature(PackageManager.FEATURE_STRONGBOX_KEYSTORE)));
            byte[] iv = x.getIV(), sealed = x.doFinal(data);
            if (iv == null || iv.length != IV) { err = "no IV"; return false; }
            try (FileOutputStream out = new FileOutputStream(part)) { out.write(iv); out.write(sealed); out.getFD().sync(); }
            if (part.renameTo(f)) return true;
            err = "couldn't put the file in place";
            return false;
        } catch (GeneralSecurityException | IOException | RuntimeException e) {
            fail(e);
            part.delete();
            return false;
        }
    }

    /** Settings, "Clear what the app knows": every sealed file and the key, gone. */
    static synchronized void forget(Context c) {
        files(c);
        try { KeyStore ks = KeyStore.getInstance("AndroidKeyStore"); ks.load(null); ks.deleteEntry(ALIAS); }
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

    /** The key, made when there's none. 3.3: one made while sealed files are there (the old key gone from the phone's keystore) means
     *  they can never be opened again: they're deleted first, so they don't read "!" forever and saving tickets works again (the page
     *  won't save over a list it can't open). Synchronized, so two threads can't each make one. */
    private static synchronized SecretKey key(Context c, boolean strong) throws GeneralSecurityException, IOException {
        KeyStore ks = KeyStore.getInstance("AndroidKeyStore");
        ks.load(null);
        Key k = ks.getKey(ALIAS, null);
        if (k instanceof SecretKey) return (SecretKey) k;
        files(c);
        KeyGenerator g = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
        KeyGenParameterSpec.Builder spec = new KeyGenParameterSpec.Builder(ALIAS, KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .setKeySize(256)
                .setRandomizedEncryptionRequired(true);
        if (strong) {   // 2.12.3: any failure to make it in StrongBox (not only "unavailable") falls back to the ordinary hardware
            try { g.init(spec.setIsStrongBoxBacked(true).build()); return g.generateKey(); }
            catch (GeneralSecurityException | RuntimeException e) { fail(e); spec.setIsStrongBoxBacked(false); try { ks.deleteEntry(ALIAS); } catch (GeneralSecurityException ignored) { } }
        }
        g.init(spec.build());
        return g.generateKey();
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
