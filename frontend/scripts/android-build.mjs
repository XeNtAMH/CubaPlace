#!/usr/bin/env node
/**
 * Ejecuta Gradle con el JDK y el Android SDK correctos.
 *
 * `gradlew.bat` usa el `java` del PATH, que en este equipo es Java 8 y hace
 * fallar el build. Este script busca un JDK moderno (Android Studio incluye uno),
 * configura JAVA_HOME, ANDROID_HOME y ANDROID_SDK_ROOT si faltan, y ejecuta la
 * tarea que se le pase. Uso:
 *
 *   node scripts/android-build.mjs assembleDebug
 *   node scripts/android-build.mjs bundleRelease
 */

import { existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { homedir, platform } from "node:os";
import path from "node:path";
import process from "node:process";

const isWindows = platform() === "win32";
const androidDir = path.resolve(import.meta.dirname, "..", "android");

function javaHomeIsValid(home) {
  if (!home) return false;
  const javaBin = path.join(home, "bin", isWindows ? "java.exe" : "java");
  return existsSync(javaBin);
}

function detectJavaHome() {
  const candidates = [
    process.env.JAVA_HOME,
    platform() === "win32"
      ? "C:\\Program Files\\Android\\Android Studio\\jbr"
      : "/Applications/Android Studio.app/Contents/jbr/Contents/Home",
    platform() === "win32"
      ? "C:\\Program Files\\Java\\jdk-21"
      : "/usr/lib/jvm/java-21-openjdk-amd64",
  ];

  for (const candidate of candidates) {
    if (javaHomeIsValid(candidate)) return candidate;
  }
  return null;
}

function detectAndroidSdk() {
  const candidates = [
    process.env.ANDROID_HOME,
    process.env.ANDROID_SDK_ROOT,
    platform() === "win32"
      ? path.join(process.env.LOCALAPPDATA ?? path.join(homedir(), "AppData", "Local"), "Android", "Sdk")
      : path.join(homedir(), "Android", "Sdk"),
  ].filter(Boolean);

  for (const candidate of candidates) {
    if (existsSync(candidate)) return candidate;
  }
  return null;
}

const javaHome = detectJavaHome();
if (!javaHome) {
  console.error(
    "No se encontró un JDK válido. Instala JDK 21 o define JAVA_HOME antes de compilar.",
  );
  process.exit(1);
}

const androidSdk = detectAndroidSdk();
const env = { ...process.env, JAVA_HOME: javaHome };
if (androidSdk) {
  env.ANDROID_HOME = androidSdk;
  env.ANDROID_SDK_ROOT = androidSdk;
}

console.log(`JAVA_HOME=${javaHome}`);
if (androidSdk) console.log(`ANDROID_HOME=${androidSdk}`);
else console.warn("No se encontró el Android SDK; Android Studio deberá configurarlo.");

const tasks = process.argv.slice(2);
if (tasks.length === 0) {
  console.error("Indica una tarea de Gradle, por ejemplo: assembleDebug");
  process.exit(1);
}

const gradle = isWindows ? "gradlew.bat" : "./gradlew";
const result = spawnSync(gradle, [...tasks, "--no-daemon"], {
  cwd: androidDir,
  env,
  stdio: "inherit",
  shell: isWindows,
});

if (result.error) {
  console.error(result.error.message);
  process.exit(1);
}
process.exit(result.status ?? 1);
