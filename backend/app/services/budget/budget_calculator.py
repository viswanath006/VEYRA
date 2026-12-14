from decimal import Decimal
from typing import List
from app.schemas.budget import (
    BudgetCategory,
    BudgetEstimateRequest,
    BudgetEstimateResponse,
    CostRecord,
)
from app.services.budget.cost_normalizer import build_cost_record, round_money


class BudgetCalculator:
    """Deterministic Decimal-based travel budget calculator."""

    def calculate(self, req: BudgetEstimateRequest) -> BudgetEstimateResponse:
        currency = req.currency.upper()
        records: List[CostRecord] = []
        unknown_categories: List[BudgetCategory] = []
        warnings: List[str] = []

        # 1. Intercity Transport
        if req.intercityMode == "car" and req.carFuel is not None:
            cf = req.carFuel
            total_distance = (
                cf.distanceKm * Decimal("2") if cf.roundTrip else cf.distanceKm
            ) + cf.extraLocalKm

            if cf.fuelPricePerLitre is not None:
                fuel_qty = total_distance / cf.vehicleMileageKmPerLitre
                fuel_cost = fuel_qty * cf.fuelPricePerLitre
                tolls = cf.tollsTotal or Decimal("0")
                total_car = fuel_cost + tolls
                records.append(
                    build_cost_record(
                        category="intercity_transport",
                        label=f"Car Fuel ({cf.fuelType}) & Tolls",
                        currency=currency,
                        source_type="calculated_estimate",
                        amount=total_car,
                        estimate_method="Distance / Mileage × Fuel Price + Tolls",
                        assumptions=[
                            f"Total driving distance: {round_money(total_distance)} km",
                            f"Mileage: {cf.vehicleMileageKmPerLitre} km/L @ {cf.fuelPricePerLitre} {currency}/L",
                        ],
                    )
                )
            else:
                unknown_categories.append("intercity_transport")
                records.append(
                    build_cost_record(
                        category="intercity_transport",
                        label="Car Fuel & Tolls",
                        currency=currency,
                        source_type="unknown",
                        assumptions=["Fuel price per litre was not supplied."],
                    )
                )
                warnings.append(
                    "Intercity car fuel price is unavailable; enter a fuel price to calculate driving cost."
                )
        elif req.intercityFareTotal is not None:
            records.append(
                build_cost_record(
                    category="intercity_transport",
                    label=f"Intercity {req.intercityMode.capitalize()} Fare",
                    currency=currency,
                    source_type=req.intercityFareSource,
                    amount=req.intercityFareTotal,
                )
            )
        else:
            unknown_categories.append("intercity_transport")
            records.append(
                build_cost_record(
                    category="intercity_transport",
                    label=f"Intercity {req.intercityMode.capitalize()} Fare",
                    currency=currency,
                    source_type="unknown",
                    assumptions=["No verified quote or user fare entered."],
                )
            )

        # 2. Local Transport
        if req.localTransportTotal is not None:
            records.append(
                build_cost_record(
                    category="local_transport",
                    label="Local Transport & Transfers",
                    currency=currency,
                    source_type="user_entered",
                    amount=req.localTransportTotal,
                )
            )
        else:
            unknown_categories.append("local_transport")
            records.append(
                build_cost_record(
                    category="local_transport",
                    label="Local Transport & Transfers",
                    currency=currency,
                    source_type="unknown",
                )
            )

        # 3. Accommodation
        if req.accommodation and req.accommodation.nightlyPrice is not None:
            acc = req.accommodation
            base = (
                Decimal(acc.nights) * acc.nightlyPrice * Decimal(acc.rooms)
            )
            taxes = acc.taxesAndFees or Decimal("0")
            records.append(
                build_cost_record(
                    category="accommodation",
                    label=acc.hotelName or "Accommodation",
                    currency=currency,
                    source_type="calculated_estimate"
                    if acc.sourceType == "user_entered"
                    else "verified_provider_quote",
                    amount=base + taxes,
                    estimate_method="Nights × Nightly Price × Rooms + Taxes",
                    assumptions=[
                        f"{acc.nights} night(s) × {acc.rooms} room(s) @ {acc.nightlyPrice} {currency}/night"
                    ],
                )
            )
        else:
            unknown_categories.append("accommodation")
            records.append(
                build_cost_record(
                    category="accommodation",
                    label="Accommodation",
                    currency=currency,
                    source_type="unknown",
                )
            )

        # 4. Food & Dining
        if req.dailyFoodPerPerson is not None:
            food_total = (
                req.dailyFoodPerPerson
                * Decimal(req.travellers)
                * Decimal(req.durationDays)
            )
            records.append(
                build_cost_record(
                    category="food",
                    label="Food & Dining",
                    currency=currency,
                    source_type="calculated_estimate",
                    amount=food_total,
                    estimate_method="Daily per-person food × Travellers × Days",
                    assumptions=[
                        f"{req.dailyFoodPerPerson} {currency}/person/day × {req.travellers} travellers × {req.durationDays} days"
                    ],
                )
            )
        else:
            unknown_categories.append("food")
            records.append(
                build_cost_record(
                    category="food",
                    label="Food & Dining",
                    currency=currency,
                    source_type="unknown",
                )
            )

        # 5. Attractions & Activities
        if req.attractionsTotal is not None:
            records.append(
                build_cost_record(
                    category="attractions",
                    label="Attractions & Entry Fees",
                    currency=currency,
                    source_type="user_entered",
                    amount=req.attractionsTotal,
                )
            )
        else:
            unknown_categories.append("attractions")
            records.append(
                build_cost_record(
                    category="attractions",
                    label="Attractions & Entry Fees",
                    currency=currency,
                    source_type="unknown",
                )
            )

        # 6. Miscellaneous
        if req.miscellaneousTotal is not None:
            records.append(
                build_cost_record(
                    category="miscellaneous",
                    label="Miscellaneous & Reserve",
                    currency=currency,
                    source_type="user_entered",
                    amount=req.miscellaneousTotal,
                )
            )
        else:
            unknown_categories.append("miscellaneous")
            records.append(
                build_cost_record(
                    category="miscellaneous",
                    label="Miscellaneous & Reserve",
                    currency=currency,
                    source_type="unknown",
                )
            )

        known_total = sum(
            (r.amount for r in records if r.amount is not None),
            Decimal("0.00"),
        )
        known_total = round_money(known_total)
        per_person = round_money(known_total / Decimal(req.travellers))
        daily_avg = round_money(known_total / Decimal(req.durationDays))

        is_complete = len(unknown_categories) == 0
        if not is_complete:
            warnings.append(
                f"Budget is incomplete: {len(unknown_categories)} category(ies) have unknown pricing and are not counted as zero."
            )

        remaining = None
        is_over = False
        if req.targetBudget is not None:
            remaining = round_money(req.targetBudget - known_total)
            is_over = known_total > req.targetBudget
            if is_over:
                warnings.append(
                    f"Known expenses ({known_total} {currency}) exceed your target budget ({req.targetBudget} {currency})."
                )

        return BudgetEstimateResponse(
            currency=currency,
            targetBudget=round_money(req.targetBudget) if req.targetBudget is not None else None,
            totalKnownEstimate=known_total,
            perPersonEstimate=per_person,
            dailyAverageEstimate=daily_avg,
            remainingBudget=remaining,
            isOverBudget=is_over,
            isBudgetComplete=is_complete,
            unknownCategories=unknown_categories,
            records=records,
            warnings=warnings,
        )
