package com.phex.dotface;

import android.app.Activity;
import android.content.Intent;
import android.os.Bundle;

/** Back from the Google sign-in page in the browser (SignInLink, docs/lms/google.md): hands the link to the game that waits for it, as it is, and is gone. */
public class LinkActivity extends Activity {
    @Override protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        startActivity(new Intent(this, PackActivity.class).setData(getIntent().getData()).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP));
        finish();
    }
}
