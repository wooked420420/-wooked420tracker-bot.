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

## Deploy the dashboard

This repository includes a GitHub Pages workflow for the static dashboard:

1. Push the repository to GitHub.
2. Open **Settings** > **Pages**.
3. Under **Build and deployment**, select **GitHub Actions**.
4. Use **Actions** > **Deploy Dashboard to GitHub Pages** > **Run workflow**.

GitHub Pages hosts only the dashboard. The phone and username CLI features require a separate HTTPS backend.

## Deploy the backend

The included `Dockerfile` starts the FastAPI API on the port assigned by the hosting provider:

```bash
docker build -t wooked420tracker-bot .
docker run --rm -p 8000:8000 wooked420tracker-bot
```

Set these environment variables on the backend host:

- `WOOKED420_API_KEY`: random secret shared with the dashboard.
- `WOOKED420_CORS_ORIGINS`: exact GitHub Pages origin, for example `https://username.github.io`.

After deployment, enter the backend HTTPS URL and API key in the dashboard's **Node & Logs** tab.
