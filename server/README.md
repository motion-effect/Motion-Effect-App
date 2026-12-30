# ME AI secure backend

This small Node.js 20+ server keeps the Gemini API key off the client and Android APK.

## Run locally

PowerShell:

```powershell
$env:GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
$env:GEMINI_MODEL="gemini-2.5-flash"
node .\server\me-ai-server.mjs
```

Health check: `http://localhost:8787/health`

In ME AI > AI settings, set the endpoint to the server base URL, for example `http://localhost:8787` when testing in a desktop browser.

For Android devices, `localhost` means the phone itself. Deploy this server to a HTTPS host and enter that HTTPS URL in the app. Configure `ALLOWED_ORIGIN` to the exact app origin when your hosting setup requires it.

Do not put the Gemini API key in `www/`, `app.html`, `capacitor.config.json`, or any client-side file.

The current offline fallback in the app is deliberately limited. A real intelligent offline mode requires packaging or downloading a compatible on-device language model and runtime; that is a separate Android integration stage.
