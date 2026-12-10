/**
 * Note: When using the Node.JS APIs, the config file
 * doesn't apply. Instead, pass options directly to the APIs.
 *
 * All configuration options: https://remotion.dev/docs/config
 */

import { Config } from "@remotion/cli/config";

Config.setRspack(true);
Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
Config.setDefaultPremountInSeconds(2);

// Use the Chromium headless shell that is pre-installed in this environment.
Config.setBrowserExecutable(
  "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell",
);

// Maximum player compatibility (phones, WhatsApp, Instagram): standard-range
// yuv420p instead of full-range yuvj420p, and always include an audio track.
Config.setPixelFormat("yuv420p");
Config.setColorSpace("bt709");
Config.setEnforceAudioTrack(true);
