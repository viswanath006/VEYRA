import re
from typing import Tuple
from app.services.discovery.discovery_provider import DiscoveryProvider
from app.services.maps.base_provider import MapsValidationError

PHOTO_NAME_PATTERN = re.compile(r"^places/[A-Za-z0-9_-]+/photos/[A-Za-z0-9_-]+$")


class PhotoService:
    """Controlled backend photo proxy service so server API keys stay hidden."""

    def __init__(self, provider: DiscoveryProvider):
        self.provider = provider

    async def get_photo(self, photo_name: str, max_width_px: int = 900) -> Tuple[bytes, str]:
        cleaned = photo_name.strip()
        if not PHOTO_NAME_PATTERN.match(cleaned):
            raise MapsValidationError("Invalid photo resource name.")
        return await self.provider.fetch_photo_bytes(
            photo_name=cleaned,
            max_width_px=max_width_px,
        )
