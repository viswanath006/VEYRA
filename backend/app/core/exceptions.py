from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from app.schemas.response import ApiErrorResponse, ErrorDetail
from app.services.ai.ai_provider import AIProviderError
from app.services.maps.base_provider import MapsProviderError
from app.services.weather.weather_provider import WeatherProviderError


class VeyraException(Exception):
    """Base application exception for VEYRA."""

    def __init__(self, message: str, status_code: int = 400, code: str = "BAD_REQUEST"):
        self.message = message
        self.status_code = status_code
        self.code = code
        super().__init__(message)


def register_exception_handlers(app: FastAPI) -> None:
    """Register global exception handlers on the FastAPI app."""

    @app.exception_handler(VeyraException)
    async def veyra_exception_handler(_: Request, exc: VeyraException) -> JSONResponse:
        payload = ApiErrorResponse(
            message=exc.message,
            error=ErrorDetail(code=exc.code, detail=exc.message),
        )
        return JSONResponse(status_code=exc.status_code, content=payload.model_dump())

    @app.exception_handler(MapsProviderError)
    async def maps_exception_handler(_: Request, exc: MapsProviderError) -> JSONResponse:
        payload = ApiErrorResponse(
            message=exc.message,
            error=ErrorDetail(code=exc.code, detail=exc.message),
        )
        return JSONResponse(status_code=exc.status_code, content=payload.model_dump())

    @app.exception_handler(AIProviderError)
    async def ai_exception_handler(_: Request, exc: AIProviderError) -> JSONResponse:
        payload = ApiErrorResponse(
            message=exc.message,
            error=ErrorDetail(code=exc.code, detail=exc.message),
        )
        return JSONResponse(status_code=exc.status_code, content=payload.model_dump())

    @app.exception_handler(WeatherProviderError)
    async def weather_exception_handler(_: Request, exc: WeatherProviderError) -> JSONResponse:
        payload = ApiErrorResponse(
            message=exc.message,
            error=ErrorDetail(code=exc.code, detail=exc.message),
        )
        return JSONResponse(status_code=exc.status_code, content=payload.model_dump())

    @app.exception_handler(HTTPException)
    async def http_exception_handler(_: Request, exc: HTTPException) -> JSONResponse:
        payload = ApiErrorResponse(
            message=str(exc.detail),
            error=ErrorDetail(code=f"HTTP_{exc.status_code}", detail=str(exc.detail)),
        )
        return JSONResponse(status_code=exc.status_code, content=payload.model_dump())

    @app.exception_handler(RequestValidationError)
    async def validation_exception_handler(
        _: Request, exc: RequestValidationError
    ) -> JSONResponse:
        payload = ApiErrorResponse(
            message="Validation error",
            error=ErrorDetail(code="VALIDATION_ERROR", detail=str(exc.errors())),
        )
        return JSONResponse(status_code=422, content=payload.model_dump())

    @app.exception_handler(Exception)
    async def unhandled_exception_handler(_: Request, exc: Exception) -> JSONResponse:
        payload = ApiErrorResponse(
            message="An unexpected internal error occurred.",
            error=ErrorDetail(code="INTERNAL_SERVER_ERROR", detail=type(exc).__name__),
        )
        return JSONResponse(status_code=500, content=payload.model_dump())
