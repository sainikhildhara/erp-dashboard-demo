package com.constelli.signals;

import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.webkit.WebSettings;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        
        // Configure WebView to block mixed content after it's initialized
        new Handler(Looper.getMainLooper()).postDelayed(new Runnable() {
            @Override
            public void run() {
                configureWebViewSettings();
            }
        }, 200);
    }
    
    @Override
    public void onResume() {
        super.onResume();
        // Also configure in onResume as a fallback
        configureWebViewSettings();
    }
    
    private void configureWebViewSettings() {
        try {
            WebView webView = getBridge().getWebView();
            if (webView != null) {
                WebSettings webSettings = webView.getSettings();
                if (webSettings != null) {
                    // Block mixed content (HTTP from HTTPS pages)
                    // This will prevent HTTP requests from being made from HTTPS pages
                    webSettings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
                }
            }
        } catch (Exception e) {
            // WebView might not be ready yet, will be configured when ready
        }
    }
}
