# Motion Effect — ME AI update

This update replaces the previous ME AI Studio media landing screen with a ChatGPT-inspired chat workspace and adds a secure Gemini proxy starter.

## What's included
- Chat UI with responsive sidebar, new chat, saved local conversation history, quick prompts, Markdown/code rendering, streaming responses, and image/TXT/Markdown attachment selection.
- Gemini requests go through `server/me-ai-server.mjs`; the Gemini API key is never stored in the web app or APK.
- A clearly-labeled limited local fallback when Gemini/backend is unavailable.
- Existing Android manifest keeps `INTERNET` permission. The file attachment flow uses Android's system document/photo picker through the file input, so broad storage permissions are not added.

## Connect Gemini
1. Deploy `server/me-ai-server.mjs` on a Node.js 20+ HTTPS host.
2. Set `GEMINI_API_KEY` in the host's environment variables. Optionally set `GEMINI_MODEL` and `ALLOWED_ORIGIN`.
3. In ME AI Studio, open **AI settings** and enter the deployed server base URL, for example `https://ai-api.example.com`.
4. Send a message. The UI will stream Gemini's response.

See `server/README.md` for local test instructions. A backend URL and API key are not included in this archive.

## Android build refresh
After editing `www/`, run `npx cap sync android` from the project root before building in Android Studio. The Android manifest currently requests Internet only; microphone, camera, and notification permissions should be added only when those native features are implemented and should be requested at runtime.

## Offline capability
The included Local Fallback is intentionally basic and transparent. It is not a local large language model. A genuinely capable offline assistant requires a compatible on-device model/runtime and device memory testing; that is not included in this first UI/backend stage.
