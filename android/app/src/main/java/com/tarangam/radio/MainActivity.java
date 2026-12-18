package com.tarangam.radio;

import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(RadioServicePlugin.class);
        super.onCreate(savedInstanceState);
    }
}
