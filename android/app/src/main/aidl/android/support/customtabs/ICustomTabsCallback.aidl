// Protocolo público de Chrome Custom Tabs (androidx.browser). Los números identifican cada llamada: no se cambian.
package android.support.customtabs;

import android.net.Uri;
import android.os.Bundle;

interface ICustomTabsCallback {
    oneway void onNavigationEvent(int navigationEvent, in Bundle extras) = 1;
    oneway void extraCallback(String callbackName, in Bundle args) = 2;
    void onMessageChannelReady(in Bundle extras) = 3;
    void onPostMessage(String message, in Bundle extras) = 4;
    oneway void onRelationshipValidationResult(int relation, in Uri origin, boolean result, in Bundle extras) = 5;
    Bundle extraCallbackWithResult(String callbackName, in Bundle args) = 6;
}
