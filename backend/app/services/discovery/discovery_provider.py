from abc import ABC, abstractmethod
from typing import Any, Dict, List, Optional, Tuple


class DiscoveryProvider(ABC):
    """Abstract interface for destination discovery and place details."""

    provider_name: str = "base"

    @abstractmethod
    async def search_nearby_raw(
        self,
        latitude: float,
        longitude: float,
        radius_meters: int,
        included_types: Optional[List[str]] = None,
        max_result_count: int = 20,
    ) -> Dict[str, Any]:
        ...

    @abstractmethod
    async def search_text_raw(
        self,
        text_query: str,
        latitude: Optional[float] = None,
        longitude: Optional[float] = None,
        radius_meters: Optional[int] = None,
        included_type: Optional[str] = None,
        page_token: Optional[str] = None,
        page_size: int = 20,
    ) -> Dict[str, Any]:
        ...

    @abstractmethod
    async def get_place_details_raw(
        self,
        place_id: str,
    ) -> Dict[str, Any]:
        ...

    @abstractmethod
    async def fetch_photo_bytes(
        self,
        photo_name: str,
        max_width_px: int = 900,
    ) -> Tuple[bytes, str]:
        ...
