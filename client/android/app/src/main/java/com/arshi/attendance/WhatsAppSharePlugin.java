package com.arshi.attendance;

import android.app.Activity;
import android.content.ClipData;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.net.Uri;
import android.util.Base64;
import android.util.Log;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.util.List;

@CapacitorPlugin(name = "WhatsAppShare")
public class WhatsAppSharePlugin extends Plugin {
    private static final String TAG = "WhatsAppShare";

    @PluginMethod
    public void share(PluginCall call) {
        String base64Image = call.getString("photo");
        String text = call.getString("text");
        Context context = getContext();

        try {
            Intent sendIntent = new Intent(Intent.ACTION_SEND);
            sendIntent.putExtra(Intent.EXTRA_TEXT, text != null ? text : "");
            sendIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);

            boolean attachedPhoto = false;
            Uri contentUri = null;

            if (base64Image != null && !base64Image.trim().isEmpty()) {
                String cleanBase64 = base64Image.contains(",")
                    ? base64Image.substring(base64Image.indexOf(",") + 1)
                    : base64Image;
                byte[] decodedBytes = Base64.decode(cleanBase64, Base64.DEFAULT);

                File cacheDir = context.getCacheDir();
                File imageFile = new File(cacheDir, "attendance_punch_" + System.currentTimeMillis() + ".jpg");
                try (FileOutputStream fos = new FileOutputStream(imageFile)) {
                    fos.write(decodedBytes);
                    fos.flush();
                }

                contentUri = FileProvider.getUriForFile(
                    context,
                    context.getPackageName() + ".fileprovider",
                    imageFile
                );

                sendIntent.setType("image/jpeg");
                sendIntent.putExtra(Intent.EXTRA_STREAM, contentUri);
                sendIntent.setClipData(ClipData.newRawUri("Attendance Selfie", contentUri));
                attachedPhoto = true;
                Log.d(TAG, "Prepared selfie JPEG at URI: " + contentUri + " (" + decodedBytes.length + " bytes)");
            } else {
                sendIntent.setType("text/plain");
            }

            // Grant explicit FileProvider read permissions to target packages (fixes Android 11+ / HyperOS image drop)
            if (contentUri != null) {
                context.grantUriPermission("com.whatsapp", contentUri, Intent.FLAG_GRANT_READ_URI_PERMISSION);
                context.grantUriPermission("com.whatsapp.w4b", contentUri, Intent.FLAG_GRANT_READ_URI_PERMISSION);
                PackageManager pm = context.getPackageManager();
                List<ResolveInfo> resInfoList = pm.queryIntentActivities(sendIntent, PackageManager.MATCH_DEFAULT_ONLY);
                for (ResolveInfo resolveInfo : resInfoList) {
                    String packageName = resolveInfo.activityInfo.packageName;
                    context.grantUriPermission(packageName, contentUri, Intent.FLAG_GRANT_READ_URI_PERMISSION);
                }
            }

            Activity activity = getActivity();
            Context launcher = activity != null ? activity : context;

            // Prefer regular WhatsApp, then WhatsApp Business, else system share sheet
            sendIntent.setPackage("com.whatsapp");
            try {
                launcher.startActivity(sendIntent);
            } catch (Exception e1) {
                Log.w(TAG, "com.whatsapp launch fallback: " + e1.getMessage());
                sendIntent.setPackage("com.whatsapp.w4b");
                try {
                    launcher.startActivity(sendIntent);
                } catch (Exception e2) {
                    Log.w(TAG, "com.whatsapp.w4b launch fallback: " + e2.getMessage());
                    sendIntent.setPackage(null);
                    Intent chooser = Intent.createChooser(sendIntent, "Share Attendance Selfie");
                    chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    launcher.startActivity(chooser);
                }
            }

            JSObject result = new JSObject();
            result.put("shared", true);
            result.put("withPhoto", attachedPhoto);
            call.resolve(result);
        } catch (Exception e) {
            Log.e(TAG, "WhatsAppShare failed: " + e.getMessage(), e);
            call.reject(e.getMessage(), e);
        }
    }
}
