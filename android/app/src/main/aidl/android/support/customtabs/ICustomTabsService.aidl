// Protocolo público de Chrome Custom Tabs (androidx.browser). Los números identifican cada llamada: no se cambian.
package android.support.customtabs;

import android.support.customtabs.ICustomTabsCallback;

interface ICustomTabsService {
    boolean warmup(long flags) = 1;
    boolean newSession(in ICustomTabsCallback callback) = 2;
}
