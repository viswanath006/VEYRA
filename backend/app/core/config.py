from functools import lru_cache
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application configuration loaded from environment variables."""

    APP_NAME: str = "VEYRA API"
    APP_VERSION: str = "0.1.0"
    ENVIRONMENT: str = "development"
    DEBUG: bool = True

    HOST: str = "0.0.0.0"
    PORT: int = 8000
    CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173"
    CORS_ALLOWED_ORIGINS: str = ""
    LOG_LEVEL: str = "INFO"
    ENABLE_API_DOCS: bool = True
    SENTRY_DSN: str = ""

    # Supabase / PostgreSQL
    SUPABASE_URL: str = ""
    SUPABASE_ANON_KEY: str = ""
    SUPABASE_SERVICE_ROLE_KEY: str = ""
    DATABASE_URL: str = ""

    # Google Maps Platform (server-side only)
    GOOGLE_MAPS_SERVER_API_KEY: str = ""
    GEOAPIFY_API_KEY: str = ""
    MAPS_REQUEST_TIMEOUT_SECONDS: float = 12.0
    MAPS_RATE_LIMIT_PER_MINUTE: int = 60

    # OpenAI Platform (server-side only)
    OPENAI_API_KEY: str = ""
    OPENAI_MODEL: str = "gpt-4o-mini"
    OPENAI_MAX_OUTPUT_TOKENS: int = 4096
    OPENAI_TIMEOUT_SECONDS: float = 45.0
    AI_DAILY_GENERATION_LIMIT: int = 15

    # Phase 6 AI Travel Assistant
    AI_CHAT_DAILY_MESSAGE_LIMIT: int = 40
    AI_CHAT_MAX_HISTORY_MESSAGES: int = 20
    AI_CHAT_MAX_TOOL_CALLS: int = 5
    AI_CHAT_TIMEOUT_SECONDS: float = 45.0
    AI_CHAT_MAX_MESSAGE_LENGTH: int = 1500
    AI_CHAT_STREAMING_ENABLED: bool = True

    # Phase 7 Weather Intelligence (server-side only)
    WEATHER_PROVIDER: str = "openweather"
    OPENWEATHER_API_KEY: str = ""
    WEATHER_REQUEST_TIMEOUT: float = 20.0

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )

    @property
    def cors_origins_list(self) -> List[str]:
        raw = self.CORS_ALLOWED_ORIGINS or self.CORS_ORIGINS
        return [origin.strip() for origin in raw.split(",") if origin.strip()]

    def validate_production_readiness(self) -> List[str]:
        """Return a list of configuration warnings/errors for non-development environments."""
        issues: List[str] = []
        if self.ENVIRONMENT in {"staging", "production"}:
            if not self.is_supabase_configured:
                issues.append("SUPABASE_URL and SUPABASE_ANON_KEY must be configured.")
            if "*" in self.cors_origins_list:
                issues.append("CORS origins must not contain wildcard '*' in staging/production.")
            if self.ENVIRONMENT == "production" and self.DEBUG:
                issues.append("DEBUG should be false in production.")
        return issues

    @property
    def is_supabase_configured(self) -> bool:
        return bool(
            self.SUPABASE_URL
            and self.SUPABASE_ANON_KEY
            and "your-project-id" not in self.SUPABASE_URL
        )

    @property
    def is_google_maps_configured(self) -> bool:
        return bool(
            self.GOOGLE_MAPS_SERVER_API_KEY
            and "your-google-maps" not in self.GOOGLE_MAPS_SERVER_API_KEY
        )

    @property
    def is_geoapify_configured(self) -> bool:
        return bool(
            self.GEOAPIFY_API_KEY
            and "your-geoapify" not in self.GEOAPIFY_API_KEY
        )

    @property
    def is_openai_configured(self) -> bool:
        return bool(
            self.OPENAI_API_KEY
            and "your-openai" not in self.OPENAI_API_KEY
        )

    @property
    def is_weather_configured(self) -> bool:
        return bool(
            self.OPENWEATHER_API_KEY
            and "your-openweather" not in self.OPENWEATHER_API_KEY
        )


@lru_cache
def get_settings() -> Settings:
    return Settings()
