import { useEffect } from "react";
import { App as CapacitorApp } from "@capacitor/app";
import { Capacitor } from "@capacitor/core";
import { SplashScreen } from "@capacitor/splash-screen";
import { StatusBar, Style } from "@capacitor/status-bar";

/**
 * Ajustes que solo aplican dentro de la APK Android.
 * En la web este componente no hace nada.
 */
export function NativeAppHandler() {
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return undefined;

    let removeBackListener;

    // El WebView de Capacitor no implementa onCreateWindow, así que los
    // enlaces con target="_blank" (WhatsApp, soporte, etc.) se quedan sin
    // abrir. Navegar en la misma ventana hace que Capacitor lance el intent
    // externo correspondiente.
    const openExternal = (url) => {
      if (url) window.location.href = url;
    };

    const handleExternalClick = (event) => {
      const anchor =
        event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!anchor) return;
      if (anchor.getAttribute("target") !== "_blank") return;
      event.preventDefault();
      openExternal(anchor.href);
    };

    const nativeWindowOpen = window.open;
    window.open = (url) => {
      if (url) openExternal(typeof url === "string" ? url : url.toString());
      return null;
    };

    document.addEventListener("click", handleExternalClick);

    const configureNativeShell = async () => {
      try {
        await StatusBar.setStyle({ style: Style.Dark });
        await StatusBar.setBackgroundColor({ color: "#0f4c43" });
        await StatusBar.setOverlaysWebView({ overlay: false });
      } catch {
        // Android 15+ gestiona el edge-to-edge de forma distinta.
      }

      try {
        await SplashScreen.hide();
      } catch {
        // El splash pudo ocultarse automáticamente.
      }

      const listener = await CapacitorApp.addListener("backButton", ({ canGoBack }) => {
        if (canGoBack) {
          window.history.back();
        } else {
          CapacitorApp.exitApp();
        }
      });
      removeBackListener = () => listener.remove();
    };

    configureNativeShell();

    return () => {
      document.removeEventListener("click", handleExternalClick);
      window.open = nativeWindowOpen;
      removeBackListener?.();
    };
  }, []);

  return null;
}
