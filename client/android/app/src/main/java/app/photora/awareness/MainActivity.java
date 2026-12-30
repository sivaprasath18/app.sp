package app.photora.awareness;

import android.content.ActivityNotFoundException;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import android.widget.Toast;

import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import androidx.activity.SystemBarStyle;
import androidx.core.content.FileProvider;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;

import com.getcapacitor.BridgeActivity;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;

public class MainActivity extends BridgeActivity {

    private static final int NAVY_PRIMARY = Color.parseColor("#0B1F3A");
    private static final int NAVY_DARK = Color.parseColor("#071528");
    private OnBackPressedCallback backCallback;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        try {
            EdgeToEdge.enable(
                this,
                SystemBarStyle.dark(NAVY_PRIMARY),
                SystemBarStyle.dark(NAVY_DARK)
            );
        } catch (Throwable ignored) {
            try {
                EdgeToEdge.enable(this);
            } catch (Throwable ignoredAgain) {
                // Keep app launchable even on customized OEM ROMs.
            }
        }

        try {
            WindowInsetsControllerCompat insetsController =
                new WindowInsetsControllerCompat(getWindow(), getWindow().getDecorView());
            insetsController.setAppearanceLightStatusBars(false);
            insetsController.setAppearanceLightNavigationBars(false);
        } catch (Throwable ignored) {
            // Optional status bar icon styling.
        }

        View root = findViewById(android.R.id.content);
        if (root != null) {
            root.setBackgroundColor(NAVY_PRIMARY);
            ViewCompat.setOnApplyWindowInsetsListener(root, (view, windowInsets) -> {
                Insets bars = windowInsets.getInsets(
                    WindowInsetsCompat.Type.systemBars()
                        | WindowInsetsCompat.Type.displayCutout()
                        | WindowInsetsCompat.Type.ime()
                );
                view.setPadding(bars.left, bars.top, bars.right, bars.bottom);
                return WindowInsetsCompat.CONSUMED;
            });
            ViewCompat.requestApplyInsets(root);
        }

        if (getBridge() != null && getBridge().getWebView() != null) {
            WebView webView = getBridge().getWebView();
            webView.addJavascriptInterface(new PhotoraNativeBridge(), "PhotoraNative");
        }

        backCallback = new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                WebView webView = getBridge() != null ? getBridge().getWebView() : null;
                if (webView != null && webView.canGoBack()) {
                    webView.goBack();
                } else {
                    setEnabled(false);
                    getOnBackPressedDispatcher().onBackPressed();
                    setEnabled(true);
                }
            }
        };
        getOnBackPressedDispatcher().addCallback(this, backCallback);
    }

    private final class PhotoraNativeBridge {

        @JavascriptInterface
        public String saveAndOpenPdf(String base64Data, String rawFilename) {
            try {
                if (base64Data == null || base64Data.isEmpty()) {
                    return "ERROR:Empty PDF content.";
                }

                String safeName = sanitizeFilename(rawFilename);
                byte[] pdfBytes = Base64.decode(base64Data, Base64.DEFAULT);

                Uri fileUri;
                String savedLocation;

                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    ContentResolver resolver = getContentResolver();
                    ContentValues values = new ContentValues();
                    values.put(MediaStore.Downloads.DISPLAY_NAME, safeName);
                    values.put(MediaStore.Downloads.MIME_TYPE, "application/pdf");
                    values.put(
                        MediaStore.Downloads.RELATIVE_PATH,
                        Environment.DIRECTORY_DOWNLOADS + "/PHOTORA"
                    );
                    values.put(MediaStore.Downloads.IS_PENDING, 1);

                    Uri collection = MediaStore.Downloads.EXTERNAL_CONTENT_URI;
                    fileUri = resolver.insert(collection, values);
                    if (fileUri == null) {
                        return "ERROR:Unable to create download entry.";
                    }

                    try (OutputStream out = resolver.openOutputStream(fileUri)) {
                        if (out == null) {
                            return "ERROR:Unable to open output stream.";
                        }
                        out.write(pdfBytes);
                        out.flush();
                    }

                    values.clear();
                    values.put(MediaStore.Downloads.IS_PENDING, 0);
                    resolver.update(fileUri, values, null, null);
                    savedLocation = "Downloads/PHOTORA/" + safeName;
                } else {
                    File dir = new File(getCacheDir(), "pdfs");
                    if (!dir.exists() && !dir.mkdirs()) {
                        return "ERROR:Unable to create temporary folder.";
                    }
                    File outFile = new File(dir, safeName);
                    try (FileOutputStream fos = new FileOutputStream(outFile)) {
                        fos.write(pdfBytes);
                        fos.flush();
                    }
                    fileUri = FileProvider.getUriForFile(
                        MainActivity.this,
                        getPackageName() + ".fileprovider",
                        outFile
                    );
                    savedLocation = safeName;
                }

                final Uri uriToOpen = fileUri;
                final String locationText = savedLocation;
                runOnUiThread(() -> {
                    Toast.makeText(
                        MainActivity.this,
                        "Saved PDF: " + locationText,
                        Toast.LENGTH_LONG
                    ).show();
                    openOrSharePdf(uriToOpen, safeName);
                });

                return "OK:" + savedLocation;
            } catch (Exception e) {
                return "ERROR:" + (e.getMessage() != null ? e.getMessage() : "PDF save failed.");
            }
        }

        private String sanitizeFilename(String name) {
            String base = (name == null || name.trim().isEmpty()) ? "photora-document.pdf" : name.trim();
            base = base.replaceAll("[^a-zA-Z0-9._-]", "_");
            if (!base.toLowerCase().endsWith(".pdf")) {
                base = base + ".pdf";
            }
            return base;
        }

        private void openOrSharePdf(Uri uri, String title) {
            Intent viewIntent = new Intent(Intent.ACTION_VIEW);
            viewIntent.setDataAndType(uri, "application/pdf");
            viewIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            try {
                startActivity(Intent.createChooser(viewIntent, "Open " + title));
            } catch (ActivityNotFoundException e) {
                Intent shareIntent = new Intent(Intent.ACTION_SEND);
                shareIntent.setType("application/pdf");
                shareIntent.putExtra(Intent.EXTRA_STREAM, uri);
                shareIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                try {
                    startActivity(Intent.createChooser(shareIntent, "Share " + title));
                } catch (ActivityNotFoundException ignored) {
                    // File is already saved to Downloads/PHOTORA.
                }
            }
        }
    }
}
