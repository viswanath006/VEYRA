from typing import List, Literal, Optional
from pydantic import BaseModel, Field

DiscoveryCategoryId = Literal[
    "all",
    "nature",
    "adventure",
    "historical",
    "beaches",
    "food_and_culture",
    "shopping",
]


class PhotoAttribution(BaseModel):
    displayName: Optional[str] = None
    uri: Optional[str] = None
    photoUri: Optional[str] = None


class PlacePhotoRef(BaseModel):
    name: str
    widthPx: Optional[int] = None
    heightPx: Optional[int] = None
    proxyUrl: str
    authorAttributions: List[PhotoAttribution] = []


class OpeningHoursInfo(BaseModel):
    openNow: Optional[bool] = None
    weekdayDescriptions: List[str] = []
    nextOpenTime: Optional[str] = None
    nextCloseTime: Optional[str] = None


class Place(BaseModel):
    placeId: str
    name: str
    formattedAddress: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    primaryType: Optional[str] = None
    primaryTypeDisplayName: Optional[str] = None
    veyraCategory: Optional[str] = None
    types: List[str] = []
    rating: Optional[float] = None
    userRatingCount: Optional[int] = None
    priceLevel: Optional[str] = None
    businessStatus: Optional[str] = None
    editorialSummary: Optional[str] = None
    currentOpeningHours: Optional[OpeningHoursInfo] = None
    regularOpeningHours: Optional[OpeningHoursInfo] = None
    openingHoursDescription: Optional[str] = None
    websiteUri: Optional[str] = None
    googleMapsUri: Optional[str] = None
    photos: List[PlacePhotoRef] = []
    provider: str = "google_places"
    dataRetrievedAt: str


class CategoryDefinition(BaseModel):
    id: DiscoveryCategoryId
    label: str
    description: str
    includedTypes: List[str] = []


class DiscoverySearchResponse(BaseModel):
    places: List[Place] = []
    localFinds: List[Place] = []
    nextPageToken: Optional[str] = None
    appliedCategory: DiscoveryCategoryId = "all"
    searchMethod: Literal["nearby", "text"] = "text"


class SavedPlaceRecord(BaseModel):
    id: str
    place_id: str
    created_at: str


class SavedPlaceCreateRequest(BaseModel):
    place_id: str = Field(..., min_length=3, max_length=256)
