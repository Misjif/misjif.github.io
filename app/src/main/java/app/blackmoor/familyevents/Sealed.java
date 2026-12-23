package app.blackmoor.familyevents;

import android.content.Context;
import android.content.pm.PackageManager;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.security.keystore.StrongBoxUnavailableException;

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
            x.init(Cipher.DECRYPT_MODE, key(false), new GCMParameterSpec(TAG, Arrays.copyOfRange(all, 0, IV)));
            return x.doFinal(all, IV, all.length - IV);
        } catch (GeneralSecurityException | IOException | RuntimeException e) {
            return null;
        }
    }

    /** Seal bytes into a file: written whole to a new file, then put in place. */
    static boolean seal(Context c, File f, byte[] data) {
        File part = new File(f.getParentFile(), f.getName() + ".part");
        try {
            Cipher x = Cipher.getInstance("AES/GCM/NoPadding");
            x.init(Cipher.ENCRYPT_MODE, key(c.getPackageManager().hasSystemFeature(PackageManager.FEATURE_STRONGBOX_KEYSTORE)));
            byte[] iv = x.getIV(), sealed = x.doFinal(data);
            if (iv == null || iv.length != IV) return false;
            try (FileOutputStream out = new FileOutputStream(part)) { out.write(iv); out.write(sealed); out.getFD().sync(); }
            return part.renameTo(f);
        } catch (GeneralSecurityException | IOException | RuntimeException e) {
            part.delete();
            return false;
        }
    }

    /** Settings, "Clear what the app knows": every sealed file and the key, gone. */
    static synchronized void forget(Context c) {
        File d = new File(c.getNoBackupFilesDir(), "sealed");
        File[] all = d.listFiles();
        if (all != null) for (File f : all) f.delete();
        File t = new File(c.getNoBackupFilesDir(), "tix");
        File[] tx = t.listFiles();
        if (tx != null) for (File f : tx) f.delete();
        try { KeyStore ks = KeyStore.getInstance("AndroidKeyStore"); ks.load(null); ks.deleteEntry(ALIAS); }
        catch (GeneralSecurityException | IOException e) { /* nothing left to open it with either way */ }
    }

    private static SecretKey key(boolean strong) throws GeneralSecurityException, IOException {
        KeyStore ks = KeyStore.getInstance("AndroidKeyStore");
        ks.load(null);
        Key k = ks.getKey(ALIAS, null);
        if (k instanceof SecretKey) return (SecretKey) k;
        KeyGenerator g = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
        KeyGenParameterSpec.Builder spec = new KeyGenParameterSpec.Builder(ALIAS, KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .setKeySize(256)
                .setRandomizedEncryptionRequired(true);
        if (strong) {
            try { g.init(spec.setIsStrongBoxBacked(true).build()); return g.generateKey(); }
            catch (StrongBoxUnavailableException e) { spec.setIsStrongBoxBacked(false); }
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
