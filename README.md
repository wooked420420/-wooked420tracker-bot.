# wooked420tracker-bot

A mobile-first OSINT and authorized-audit dashboard for iPhone and desktop browsers.

## Run locally

```bash
python -m pip install -r requirements.txt
uvicorn server:app --host 0.0.0.0 --port 8000
```

Open `http://localhost:8000` on the machine running the server.

## Optional API protection

Set an API key and allowed browser origin before starting the backend:

```bash
WOOKED420_API_KEY="replace-with-a-random-secret" \
WOOKED420_CORS_ORIGINS="https://your-github-pages.example" \
uvicorn server:app --host 0.0.0.0 --port 8000
```

Enter the same API key in the **Node & Logs** tab.

## Install as an iPhone PWA

1. Serve the app over HTTPS.
2. Open the HTTPS URL in Safari.
3. Tap **Share** > **Add to Home Screen**.

For the CLI node, serve the PWA and API from the same HTTPS origin or configure `WOOKED420_CORS_ORIGINS` for the PWA origin. Avoid exposing the FastAPI port directly to untrusted networks.
