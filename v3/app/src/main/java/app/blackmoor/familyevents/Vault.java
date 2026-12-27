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

import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/** 2.4: THE CHILD'S DETAILS (name, birthday month, daycare) live only on this phone, sealed. They sit in a file Android never
 *  backs up (the no-backup folder), encrypted with AES-256-GCM under a key made inside the phone's secure hardware (the Android
 *  Keystore, StrongBox when the phone has it). The key never leaves that hardware and works only for this app on this phone,
 *  so a copy of the file is useless anywhere else. Nothing here goes over the network, to her phone or into a backup. */
final class Vault {
    private static final String ALIAS = "fe-child-v1", FILE = "child.sealed";
    private static final int IV = 12, TAG = 128;

    private Vault() { }

    /** The details as the page keeps them (JSON); "" when there are none; "!" when the file is there but can't be opened. */
    static synchronized String read(Context c) {
        File f = new File(c.getNoBackupFilesDir(), FILE);
        if (!f.isFile()) return "";
        try {
            byte[] all = bytes(f);
            if (all.length <= IV) return "!";
            Cipher x = Cipher.getInstance("AES/GCM/NoPadding");
            x.init(Cipher.DECRYPT_MODE, key(c, false), new GCMParameterSpec(TAG, Arrays.copyOfRange(all, 0, IV)));
            return new String(x.doFinal(all, IV, all.length - IV), StandardCharsets.UTF_8);
        } catch (GeneralSecurityException | IOException | RuntimeException e) {
            return "!";
        }
    }

    /** Seal and keep them; "" removes them. Written whole to a new file, then put in place. 3.3: if the key can't seal (a StrongBox key
     *  that was made but won't work, say) while nothing is sealed under it yet, it's made again in the phone's ordinary secure hardware and
     *  tried once more, as Sealed does. Before, every save failed from then on, and the page wouldn't save its settings. */
    static synchronized boolean write(Context c, String json) {
        File dir = c.getNoBackupFilesDir(), f = new File(dir, FILE);
        if (json == null || json.isEmpty()) return !f.exists() || f.delete();
        if (json.length() > 8000) return false;
        if (sealOnce(c, dir, f, json)) return true;
        if (f.exists()) return false;   // what's sealed under this key stays as it is
        try { KeyStore ks = KeyStore.getInstance("AndroidKeyStore"); ks.load(null); ks.deleteEntry(ALIAS); noStrong = true; }
        catch (GeneralSecurityException | IOException e) { return false; }
        return sealOnce(c, dir, f, json);
    }
    private static volatile boolean noStrong;

    private static boolean sealOnce(Context c, File dir, File f, String json) {
        File part = new File(dir, FILE + ".part");
        try {
            Cipher x = Cipher.getInstance("AES/GCM/NoPadding");
            x.init(Cipher.ENCRYPT_MODE, key(c, true));   // the Keystore picks a fresh random IV each time
            byte[] iv = x.getIV(), sealed = x.doFinal(json.getBytes(StandardCharsets.UTF_8));
            if (iv == null || iv.length != IV) return false;
            try (FileOutputStream out = new FileOutputStream(part)) { out.write(iv); out.write(sealed); out.getFD().sync(); }
            return part.renameTo(f);
        } catch (GeneralSecurityException | IOException | RuntimeException e) {
            part.delete();
            return false;
        }
    }

    /** Settings, "Clear what the app knows": the file and its key, both gone. */
    static synchronized void forget(Context c) {
        new File(c.getNoBackupFilesDir(), FILE).delete();
        try { KeyStore ks = KeyStore.getInstance("AndroidKeyStore"); ks.load(null); ks.deleteEntry(ALIAS); }
        catch (GeneralSecurityException | IOException e) { /* nothing left to open it with either way */ }
    }

    private static SecretKey key(Context c, boolean make) throws GeneralSecurityException, IOException {
        KeyStore ks = KeyStore.getInstance("AndroidKeyStore");
        ks.load(null);
        Key k = ks.getKey(ALIAS, null);
        if (k instanceof SecretKey) return (SecretKey) k;
        if (!make) throw new GeneralSecurityException("no key");
        KeyGenerator g = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
        KeyGenParameterSpec.Builder spec = new KeyGenParameterSpec.Builder(ALIAS, KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .setKeySize(256)
                .setRandomizedEncryptionRequired(true);
        if (!noStrong && c.getPackageManager().hasSystemFeature(PackageManager.FEATURE_STRONGBOX_KEYSTORE)) {   // 3.3: any failure to make it in StrongBox (not only "unavailable") falls back to the ordinary hardware, as in Sealed
            try { g.init(spec.setIsStrongBoxBacked(true).build()); return g.generateKey(); }
            catch (GeneralSecurityException | RuntimeException e) { spec.setIsStrongBoxBacked(false); try { ks.deleteEntry(ALIAS); } catch (GeneralSecurityException ignored) { } }
        }
        g.init(spec.build());
        return g.generateKey();
    }

    private static byte[] bytes(File f) throws IOException {
        try (InputStream in = new FileInputStream(f); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            byte[] b = new byte[4096];
            for (int n; (n = in.read(b)) > 0; ) out.write(b, 0, n);
            return out.toByteArray();
        }
    }
}
