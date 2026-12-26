package site.berea.app;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.ServiceConnection;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.RemoteException;
import android.support.customtabs.ICustomTabsCallback;
import android.support.customtabs.ICustomTabsService;
import android.widget.Toast;

/**
 * Abre berea.site a pantalla completa con el Chrome del teléfono (Trusted Web Activity): la misma web, siempre al día,
 * con la sesión de Google y la lectura sin conexión. Chrome quita su barra cuando comprueba en
 * /.well-known/assetlinks.json que la web y la aplicación son de la misma casa.
 */
public class Inicio extends Activity {
    private static final String SERVICIO = "android.support.customtabs.action.CustomTabsService";
    private static final String TWA = "androidx.browser.trusted.category.TrustedWebActivities";

    private final Handler reloj = new Handler(Looper.getMainLooper());
    private boolean unido, abierto;

    private final ServiceConnection chrome = new ServiceConnection() {
        @Override public void onServiceConnected(ComponentName quien, IBinder b) {
            ICustomTabsService s = ICustomTabsService.Stub.asInterface(b);
            ICustomTabsCallback.Stub sesion = new Sesion();
            boolean ok = false;
            try { s.warmup(0); ok = s.newSession(sesion); } catch (RemoteException | SecurityException e) { /* se abre sin sesión */ }
            abrir(quien.getPackageName(), ok ? sesion : null);
        }
        @Override public void onServiceDisconnected(ComponentName quien) { }
    };

    @Override protected void onCreate(Bundle antes) {
        super.onCreate(antes);
        if (antes != null) { finish(); return; } // Android recreó la tarea: el navegador ya se restaura solo
        String nav = navegador();
        if (nav != null) {
            unido = bindService(new Intent(SERVICIO).setPackage(nav), chrome, Context.BIND_AUTO_CREATE | Context.BIND_IMPORTANT);
            // Si el navegador no contesta, no se deja a nadie mirando la portada
            if (unido) reloj.postDelayed(() -> abrir(nav, null), 4000);
        }
        if (!unido) abrir(nav, null);
    }

    /** Al volver desde el navegador ya no queda nada que mostrar aquí. */
    @Override protected void onRestart() { super.onRestart(); if (abierto) finish(); }

    @Override protected void onDestroy() {
        reloj.removeCallbacksAndMessages(null);
        if (unido) unbindService(chrome);
        super.onDestroy();
    }

    /** El navegador que sabe abrir webs a pantalla completa; Chrome primero, porque el de fábrica no suele saber. */
    private String navegador() {
        PackageManager pm = getPackageManager();
        String otro = null;
        for (ResolveInfo r : pm.queryIntentServices(new Intent(SERVICIO), PackageManager.GET_RESOLVED_FILTER)) {
            String p = r.serviceInfo.packageName;
            boolean completo = r.filter != null && r.filter.hasCategory(TWA);
            if (p.equals("com.android.chrome")) return p;
            if (completo || otro == null) otro = p;
        }
        return otro;
    }

    private Uri destino() {
        Uri base = Uri.parse(BuildConfig.SITIO), u = getIntent().getData();
        return u != null && base.getHost().equals(u.getHost()) ? u.buildUpon().scheme(base.getScheme()).build() : base.buildUpon().path("/").build();
    }

    private void abrir(String nav, IBinder sesion) {
        if (abierto || isFinishing()) return;
        abierto = true;
        Bundle x = new Bundle();
        x.putBinder("android.support.customtabs.extra.SESSION", sesion); // aunque sea nula, pide una pestaña limpia
        x.putBoolean("android.support.customtabs.extra.LAUNCH_AS_TRUSTED_WEB_ACTIVITY", sesion != null);
        x.putInt("android.support.customtabs.extra.TOOLBAR_COLOR", getColor(R.color.fondo));
        x.putInt("androidx.browser.customtabs.extra.NAVIGATION_BAR_COLOR", getColor(R.color.fondo));
        x.putInt("androidx.browser.customtabs.extra.COLOR_SCHEME", 0);
        Intent i = new Intent(Intent.ACTION_VIEW, destino()).putExtras(x);
        if (nav != null) i.setPackage(nav);
        // Se pide «un navegador», porque berea.site a secas volvería a abrir esta misma aplicación
        else i.setSelector(new Intent(Intent.ACTION_VIEW, Uri.fromParts("https", "", null)).addCategory(Intent.CATEGORY_BROWSABLE));
        try { startActivity(i); }
        catch (ActivityNotFoundException e) { Toast.makeText(this, R.string.sin_navegador, Toast.LENGTH_LONG).show(); finish(); }
        overridePendingTransition(0, 0);
    }

    private static final class Sesion extends ICustomTabsCallback.Stub {
        @Override public void onNavigationEvent(int e, Bundle x) { }
        @Override public void extraCallback(String n, Bundle x) { }
        @Override public void onMessageChannelReady(Bundle x) { }
        @Override public void onPostMessage(String m, Bundle x) { }
        @Override public void onRelationshipValidationResult(int r, Uri o, boolean ok, Bundle x) { }
        @Override public Bundle extraCallbackWithResult(String n, Bundle x) { return null; }
    }
}
