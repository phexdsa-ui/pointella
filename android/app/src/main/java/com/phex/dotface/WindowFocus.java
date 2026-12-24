package com.phex.dotface;

/**
 * Whether a window over other apps takes the input focus. Without it Android
 * shows no keyboard for the window; with it the app below loses its own.
 * Plain maths, no Android: WindowFocusTest.
 */
final class WindowFocus {
    /** WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE */
    static final int NOT_FOCUSABLE = 0x8;

    private WindowFocus() { }

    static int flags(int flags, boolean focus) { return focus ? flags & ~NOT_FOCUSABLE : flags | NOT_FOCUSABLE; }
}
