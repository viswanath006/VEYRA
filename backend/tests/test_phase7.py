import asyncio
from datetime import datetime, timezone
from decimal import Decimal
import json
from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock, patch
from fastapi.testclient import TestClient
from app.main import app
from app.schemas.budget import (
    AccommodationInput,
    BudgetEstimateRequest,
    CarFuelInput,
    ExpenseSplitRequest,
    SplitParticipantInput,
)
from app.schemas.discovery import Place
from app.schemas.itinerary import GeneratedItinerary, ScheduledActivity, ScheduledDay
from app.services.assistant.action_proposals import ActionProposalManager
from app.services.assistant.tool_executor import AssistantToolExecutor
from app.services.budget.budget_calculator import BudgetCalculator
from app.services.budget.budget_optimizer import BudgetOptimizer
from app.services.budget.cost_providers import CurrencyConversionError, NoOpCurrencyProvider
from app.services.budget.expense_manager import ExpenseManager
from app.services.weather.weather_provider import (
    WeatherConfigurationError,
    WeatherRateLimitError,
    WeatherTimeoutError,
)

client = TestClient(app)


def test_budget_calculator_car_fuel_and_unknown_handling():
    calc = BudgetCalculator()
    req = BudgetEstimateRequest(
        currency="INR",
        targetBudget=Decimal("10000"),
        travellers=2,
        durationDays=3,
        intercityMode="car",
        carFuel=CarFuelInput(
            fuelType="Petrol",
            distanceKm=Decimal("150"),
            roundTrip=True,  # 300 km
            extraLocalKm=Decimal("20"),  # 320 km total
            vehicleMileageKmPerLitre=Decimal("16"),  # 20 L
            fuelPricePerLitre=Decimal("100"),  # 2000 INR
            tollsTotal=Decimal("300"),  # 2300 INR
        ),
        accommodation=AccommodationInput(
            nights=2, rooms=1, guests=2, nightlyPrice=Decimal("2500"), taxesAndFees=Decimal("200")
        ),  # 5200 INR
        dailyFoodPerPerson=Decimal("600"),  # 600 * 2 * 3 = 3600 INR
    )
    res = calc.calculate(req)
    assert res.totalKnownEstimate == Decimal("11100.00")
    assert res.perPersonEstimate == Decimal("5550.00")
    assert res.isOverBudget is True
    assert res.remainingBudget == Decimal("-1100.00")
    assert res.isBudgetComplete is False
    assert "attractions" in res.unknownCategories

    # Missing fuel price -> intercity_transport marked unknown
    req.carFuel.fuelPricePerLitre = None
    res_no_fuel = calc.calculate(req)
    assert "intercity_transport" in res_no_fuel.unknownCategories


def test_currency_mixing_rejected_and_optimizer():
    fx = NoOpCurrencyProvider()
    try:
        asyncio.run(fx.convert(Decimal("100"), "INR", "USD"))
        assert False, "Expected CurrencyConversionError"
    except CurrencyConversionError:
        pass

    calc = BudgetCalculator()
    est = calc.calculate(
        BudgetEstimateRequest(
            currency="INR",
            targetBudget=Decimal("5000"),
            travellers=2,
            durationDays=2,
            intercityFareTotal=Decimal("2000"),
            accommodation=AccommodationInput(nights=1, rooms=1, guests=2, nightlyPrice=Decimal("4000")),
        )
    )
    opt = BudgetOptimizer().optimize(est)
    assert opt.highestCostCategory == "accommodation"
    assert len(opt.recommendations) >= 2


def test_expense_crud_and_group_splitting():
    mgr = ExpenseManager()
    split_res = mgr.split_expense(
        ExpenseSplitRequest(
            totalAmount=Decimal("6000"),
            currency="INR",
            splitMethod="equal",
            participants=[
                SplitParticipantInput(name="Elena", paidAmount=Decimal("3000")),
                SplitParticipantInput(name="Marcus", paidAmount=Decimal("3000")),
                SplitParticipantInput(name="Priya", paidAmount=Decimal("0")),
                SplitParticipantInput(name="Sam", paidAmount=Decimal("0")),
            ],
        )
    )
    assert len(split_res.settlements) == 2
    assert split_res.settlements[0].amount == Decimal("1500.00")

    # Invalid percentage total != 100
    try:
        mgr.split_expense(
            ExpenseSplitRequest(
                totalAmount=Decimal("1000"),
                currency="INR",
                splitMethod="percentage",
                participants=[
                    SplitParticipantInput(name="A", paidAmount=Decimal("1000"), customPercentage=Decimal("40")),
                    SplitParticipantInput(name="B", paidAmount=Decimal("0"), customPercentage=Decimal("40")),
                ],
            )
        )
        assert False, "Expected 400 for invalid percentage sum"
    except Exception as exc:
        assert getattr(exc, "status_code", None) == 400


def test_weather_forecast_insights_and_errors():
    raw_ow = {
        "timezone": "Asia/Kolkata",
        "timezone_offset": 19800,
        "current": {
            "temp": 29.5,
            "feels_like": 31.0,
            "humidity": 70,
            "wind_speed": 3.5,
            "clouds": 40,
            "weather": [{"main": "Rain", "description": "light rain"}],
        },
        "daily": [
            {
                "dt": 1797235200,  # 2026-12-14 UTC
                "temp": {"min": 21.0, "max": 30.0},
                "pop": 0.85,
                "rain": 4.2,
                "weather": [{"main": "Rain", "description": "moderate rain"}],
            }
        ],
        "alerts": [
            {
                "sender_name": "IMD",
                "event": "Heavy Rain Advisory",
                "start": 1797235200,
                "end": 1797278400,
                "description": "Expect heavy showers in afternoon.",
            }
        ],
    }

    itin = GeneratedItinerary(
        itineraryId="it-1",
        requestId="req-1",
        destinationName="Hyderabad",
        originName="Mumbai",
        departureDate="2026-12-14",
        returnDate="2026-12-25",
        durationDays=2,
        travellers=2,
        intercityTransport="train",
        localTransport="mixed",
        budgetPreference="Moderate",
        travelPace="balanced",
        overviewSummary="Test",
        days=[
            ScheduledDay(
                dayNumber=1,
                date="2026-12-14",
                weekday="Monday",
                theme="Parks",
                summary="Outdoor",
                startTime="09:00",
                endTime="18:00",
                activities=[
                    ScheduledActivity(
                        activityId="a1",
                        placeId="p1",
                        place=Place(
                            placeId="p1",
                            name="KBR National Park",
                            veyraCategory="Nature",
                            dataRetrievedAt=datetime.now(timezone.utc).isoformat(),
                        ),
                        startTime="10:00",
                        endTime="12:00",
                        estimatedVisitDurationMinutes=120,
                        reasonForSelection="Nature",
                    )
                ],
            ),
            ScheduledDay(
                dayNumber=2,
                date="2026-12-25",
                weekday="Friday",
                theme="Future",
                summary="Out of horizon",
                startTime="09:00",
                endTime="18:00",
                activities=[],
            ),
        ],
        validation={"isFeasible": True, "qualityScore": 100, "errors": [], "warnings": [], "correctionsApplied": []},
        generatedAt=datetime.now(timezone.utc).isoformat(),
    )

    with patch(
        "app.services.weather.openweather_provider.OpenWeatherProvider.fetch_onecall_raw",
        new=AsyncMock(return_value=raw_ow),
    ):
        resp = client.post(
            "/api/v1/weather/forecast",
            json={"latitude": 17.385, "longitude": 78.4867, "itinerary": itin.model_dump(mode="json")},
        )
    assert resp.status_code == 200
    data = resp.json()["data"]
    assert len(data["alerts"]) == 1
    assert data["dayInsights"][0]["forecastAvailable"] is True
    assert len(data["dayInsights"][0]["conflicts"]) == 1
    assert data["dayInsights"][1]["forecastAvailable"] is False
    assert "not available yet" in data["dayInsights"][1]["summary"].lower()

    # Error states
    for exc, code in [
        (WeatherConfigurationError(), 503),
        (WeatherTimeoutError(), 504),
        (WeatherRateLimitError(), 429),
    ]:
        with patch(
            "app.services.weather.openweather_provider.OpenWeatherProvider.fetch_onecall_raw",
            new=AsyncMock(side_effect=exc),
        ):
            r = client.post("/api/v1/weather/forecast", json={"latitude": 17.385, "longitude": 78.4867})
            assert r.status_code == code


def test_packing_and_phase7_assistant_tools():
    mock_user = SimpleNamespace(
        id="11111111-1111-1111-1111-111111111111",
        email="elena@veyra.travel",
        user_metadata={"full_name": "Elena"},
        email_confirmed_at="2026-12-14T08:00:00Z",
    )
    mock_auth_client = MagicMock()
    mock_auth_client.auth.get_user.return_value = SimpleNamespace(user=mock_user)

    with patch("app.core.security.get_supabase_client", return_value=mock_auth_client), patch(
        "app.core.security.get_settings"
    ) as mock_sec:
        mock_sec.return_value.is_supabase_configured = True
        resp = client.post(
            "/api/v1/packing/generate",
            json={
                "durationDays": 4,
                "transportMode": "train",
                "interests": ["Hiking", "Beaches"],
                "weatherSummary": {
                    "provider": "openweather",
                    "latitude": 17.38,
                    "longitude": 78.48,
                    "retrievedAt": "2026-12-14T09:00:00Z",
                    "daily": [{"date": "2026-12-14", "precipitationProbability": 0.8, "condition": "Rain"}],
                    "alerts": [],
                    "dayInsights": [],
                },
            },
            headers={"Authorization": "Bearer valid-jwt"},
        )
    assert resp.status_code == 200
    names = [i["name"].lower() for i in resp.json()["data"]["items"]]
    assert any("umbrella" in n for n in names)
    assert any("swimwear" in n for n in names)

    # Assistant tool integration
    executor = AssistantToolExecutor(
        discovery_service=MagicMock(),
        routes_service=MagicMock(),
        proposal_manager=ActionProposalManager(),
        active_itinerary=None,
        user_id="u1",
        conversation_id="c1",
    )
    b_res = json.loads(
        asyncio.run(
            executor.execute(
                "get_budget_summary",
                json.dumps(
                    {
                        "currency": "INR",
                        "target_budget": 10000,
                        "travellers": 2,
                        "duration_days": 3,
                        "intercity_fare_total": 2000,
                        "accommodation_nightly": 2000,
                        "daily_food_per_person": 500,
                    }
                ),
            )
        )
    )
    assert float(b_res["totalKnownEstimate"]) == 9000.0
