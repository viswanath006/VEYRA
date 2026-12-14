"""Structured logging, request-ID tracing, security headers, and optional Sentry setup."""

from __future__ import annotations

import json
import logging
import time
import uuid
from typing import Callable

from fastapi import Request, Response
from starlette.middleware.base import BaseHTTPMiddleware

from app.core.config import Settings

_SENSITIVE_QUERY_KEYS = {"token", "access_token", "refresh_token", "key", "api_key", "apikey"}


class StructuredFormatter(logging.Formatter):
    """JSON-structured log formatter that omits PII and secrets."""

    def format(self, record: logging.LogRecord) -> str:
        payload = {
            "timestamp": self.formatTime(record, "%Y-%m-%dT%H:%M:%S%z"),
            "level": record.levelname,
            "logger": record.name,
            "message": record.getMessage(),
        }
        for attr in ("request_id", "method", "path", "status_code", "duration_ms", "error_category"):
            val = getattr(record, attr, None)
            if val is not None:
                payload[attr] = val
        return json.dumps(payload, default=str)


def configure_logging(settings: Settings) -> logging.Logger:
    """Configure root/app structured logging once."""
    logger = logging.getLogger("veyra.api")
    level = getattr(logging, settings.LOG_LEVEL.upper(), logging.INFO)
    logger.setLevel(level)
    if not logger.handlers:
        handler = logging.StreamHandler()
        handler.setFormatter(StructuredFormatter())
        logger.addHandler(handler)
    logger.propagate = False
    return logger


def init_sentry(settings: Settings) -> bool:
    """Initialize Sentry error reporting when SENTRY_DSN is configured and sentry_sdk is installed."""
    if not settings.SENTRY_DSN:
        return False
    try:
        import sentry_sdk
        from sentry_sdk.integrations.fastapi import FastApiIntegration
    except ImportError:
        return False

    sentry_sdk.init(
        dsn=settings.SENTRY_DSN,
        environment=settings.ENVIRONMENT,
        release=settings.APP_VERSION,
        traces_sample_rate=0.1 if settings.ENVIRONMENT == "production" else 0.5,
        send_default_pii=False,
        integrations=[FastApiIntegration()],
    )
    return True


def _sanitize_path(raw_path: str) -> str:
    """Redact raw share tokens from logged paths."""
    if "/shared/trip/" in raw_path:
        return "/api/v1/shared/trip/[REDACTED]"
    return raw_path


class RequestContextMiddleware(BaseHTTPMiddleware):
    """Attach X-Request-ID, record request duration, and apply HTTP security headers."""

    def __init__(self, app, settings: Settings, logger: logging.Logger) -> None:
        super().__init__(app)
        self.settings = settings
        self.logger = logger

    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        request_id = request.headers.get("X-Request-ID") or str(uuid.uuid4())
        start = time.perf_counter()

        try:
            response = await call_next(request)
        except Exception as exc:
            duration_ms = round((time.perf_counter() - start) * 1000, 2)
            self.logger.error(
                "Unhandled request exception",
                extra={
                    "request_id": request_id,
                    "method": request.method,
                    "path": _sanitize_path(request.url.path),
                    "status_code": 500,
                    "duration_ms": duration_ms,
                    "error_category": type(exc).__name__,
                },
            )
            raise

        duration_ms = round((time.perf_counter() - start) * 1000, 2)
        response.headers["X-Request-ID"] = request_id
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "SAMEORIGIN"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=(self)"
        if self.settings.ENVIRONMENT == "production":
            response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"

        self.logger.info(
            "HTTP request completed",
            extra={
                "request_id": request_id,
                "method": request.method,
                "path": _sanitize_path(request.url.path),
                "status_code": response.status_code,
                "duration_ms": duration_ms,
            },
        )
        return response
