import os
import re
import shutil
import subprocess

import phonenumbers
from fastapi import FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from phonenumbers import carrier, geocoder, timezone
from pydantic import BaseModel, Field


API_KEY = os.getenv("WOOKED420_API_KEY", "").strip()
cors_origins = [
    origin.strip()
    for origin in os.getenv("WOOKED420_CORS_ORIGINS", "http://localhost:8000").split(",")
    if origin.strip()
]

app = FastAPI(title="wooked420tracker-bot API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Authorization", "Content-Type"],
)


class ScanRequest(BaseModel):
    target_type: str = Field(pattern="^(phone|username)$")
    value: str = Field(min_length=1, max_length=100)


def require_api_key(authorization: str | None) -> None:
    if not API_KEY:
        return
    if authorization != f"Bearer {API_KEY}":
        raise HTTPException(status_code=401, detail="Missing or invalid API key")


@app.get("/", include_in_schema=False)
def dashboard() -> FileResponse:
    return FileResponse("index.html")


@app.get("/app.js", include_in_schema=False)
def frontend_script() -> FileResponse:
    return FileResponse("app.js", media_type="text/javascript")


@app.get("/manifest.webmanifest", include_in_schema=True)
def frontend_manifest() -> FileResponse:
    return FileResponse("manifest.webmanifest", media_type="application/manifest+json")


@app.get("/sw.js", include_in_schema=False)
def service_worker() -> FileResponse:
    return FileResponse("sw.js", media_type="text/javascript")


@app.get("/icon.svg", include_in_schema=False)
def frontend_icon() -> FileResponse:
    return FileResponse("icon.svg", media_type="image/svg+xml")


@app.get("/health")
def health_check() -> dict:
    return {
        "status": "online",
        "bot": "wooked420tracker-bot",
        "tools": {
            "phonenumbers": True,
            "ignorant": shutil.which("ignorant") is not None,
            "sherlock": shutil.which("sherlock") is not None,
        },
    }


@app.post("/scan")
def run_scan(
    req: ScanRequest,
    authorization: str | None = Header(default=None),
) -> dict:
    require_api_key(authorization)
    value = req.value.strip()

    if req.target_type == "phone":
        cleaned = re.sub(r"[^\d+]", "", value)
        if not cleaned.startswith("+"):
            cleaned = "+1" + cleaned

        try:
            parsed = phonenumbers.parse(cleaned, None)
            if not phonenumbers.is_valid_number(parsed):
                raise HTTPException(status_code=400, detail="Invalid phone number")

            metadata = {
                "input": cleaned,
                "e164": phonenumbers.format_number(
                    parsed, phonenumbers.PhoneNumberFormat.E164
                ),
                "international": phonenumbers.format_number(
                    parsed, phonenumbers.PhoneNumberFormat.INTERNATIONAL
                ),
                "region": geocoder.description_for_number(parsed, "en") or "Unknown",
                "carrier": carrier.name_for_number(parsed, "en") or "Unknown",
                "timezones": list(timezone.time_zones_for_number(parsed)),
            }
        except HTTPException:
            raise
        except Exception as error:
            raise HTTPException(status_code=400, detail=f"Phone parse error: {error}") from error

        output = "ignorant CLI is not installed on this host."
        ignorant = shutil.which("ignorant")
        if ignorant:
            try:
                process = subprocess.run(
                    [ignorant, str(parsed.country_code), str(parsed.national_number)],
                    capture_output=True,
                    text=True,
                    timeout=35,
                    check=False,
                )
                output = process.stdout.strip() or process.stderr.strip() or "No output returned."
            except subprocess.TimeoutExpired:
                output = "Scan timed out after 35 seconds."

        return {
            "status": "ok",
            "type": "phone",
            "metadata": metadata,
            "cli_output": output,
        }

    if not re.fullmatch(r"[A-Za-z0-9._-]{1,40}", value):
        raise HTTPException(status_code=400, detail="Invalid username format")

    sherlock = shutil.which("sherlock")
    if not sherlock:
        return {
            "status": "ok",
            "type": "username",
            "cli_output": "sherlock CLI is not installed on this host.",
        }

    try:
        process = subprocess.run(
            [sherlock, value, "--print-found", "--no-color", "--timeout", "10"],
            capture_output=True,
            text=True,
            timeout=45,
            check=False,
        )
        return {
            "status": "ok",
            "type": "username",
            "cli_output": process.stdout.strip() or "No accounts found.",
        }
    except subprocess.TimeoutExpired:
        return {
            "status": "ok",
            "type": "username",
            "cli_output": "Sherlock scan timed out after 45 seconds.",
        }
