from io import BytesIO
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle
from app.schemas.trips import HydratedTripResponse


class TripExportService:
    """
    Generates a polished multi-page VEYRA PDF travel document using only
    user-authored trip details, expenses, packing, notes, and permitted Place IDs/links.
    Never embeds restricted Google Maps content or photos.
    """

    def generate_pdf(self, hydrated: HydratedTripResponse) -> bytes:
        buffer = BytesIO()
        doc = SimpleDocTemplate(
            buffer,
            pagesize=A4,
            title=f"VEYRA - {hydrated.trip.title}",
            author="VEYRA Travel Planner",
        )
        styles = getSampleStyleSheet()
        title_style = ParagraphStyle(
            "VeyraTitle",
            parent=styles["Heading1"],
            fontSize=20,
            textColor=colors.HexColor("#20231F"),
            spaceAfter=6,
        )
        h2_style = ParagraphStyle(
            "VeyraH2",
            parent=styles["Heading2"],
            fontSize=13,
            textColor=colors.HexColor("#5C6B4B"),
            spaceBefore=14,
            spaceAfter=6,
        )
        body_style = ParagraphStyle(
            "VeyraBody",
            parent=styles["Normal"],
            fontSize=10,
            textColor=colors.HexColor("#20231F"),
            leading=14,
        )
        muted_style = ParagraphStyle(
            "VeyraMuted",
            parent=styles["Normal"],
            fontSize=9,
            textColor=colors.HexColor("#777A72"),
            leading=12,
        )

        story = []
        t = hydrated.trip

        story.append(Paragraph("VEYRA — Your Journey, Thoughtfully Planned.", muted_style))
        story.append(Spacer(1, 4))
        story.append(Paragraph(t.title, title_style))
        story.append(
            Paragraph(
                f"Dates: {t.departure_date} to {t.return_date} ({t.duration_days} days) · "
                f"Travellers: {t.traveller_count} · Status: {t.status.upper()} · Version {t.itinerary_version}",
                body_style,
            )
        )
        story.append(
            Paragraph(
                f"Transport: {t.intercity_transport} (intercity) / {t.local_transport.replace('_', ' ')} (local) · "
                f"Pace: {t.travel_pace} · Budget Tier: {t.budget_preference}",
                muted_style,
            )
        )
        story.append(
            Paragraph(
                "Note: Live third-party place details, hours, and directions must be viewed online in VEYRA or via the Google Place IDs listed below.",
                muted_style,
            )
        )

        # Days & User-Confirmed Activities
        if hydrated.days:
            story.append(Paragraph("Planned Schedule", h2_style))
            for day in hydrated.days:
                story.append(
                    Paragraph(
                        f"<b>Day {day.day_number} ({day.trip_date})</b> — {day.theme or day.title}",
                        body_style,
                    )
                )
                if day.user_notes:
                    story.append(Paragraph(f"Notes: {day.user_notes}", muted_style))

                for act in day.activities:
                    time_str = (
                        f"{act.user_selected_time_start}–{act.user_selected_time_end}"
                        if act.user_selected_time_start and act.user_selected_time_end
                        else (act.preferred_time_window or "Flexible")
                    )
                    label = act.user_title or (f"Google Place ID: {act.place_id}" if act.place_id else "Custom Activity")
                    link_note = (
                        f" (https://www.google.com/maps/place/?q=place_id:{act.place_id})"
                        if act.place_id
                        else ""
                    )
                    story.append(
                        Paragraph(f"• <b>{time_str}</b>: {label}{link_note}", body_style)
                    )
                story.append(Spacer(1, 6))

        # Recorded Expenses
        if hydrated.expenses:
            story.append(Paragraph("Recorded Trip Expenses", h2_style))
            table_data = [["Date", "Title", "Category", "Payer", "Amount"]]
            for exp in hydrated.expenses:
                table_data.append(
                    [
                        exp.expense_date,
                        exp.title,
                        exp.category,
                        exp.payer_label,
                        f"{exp.amount} {exp.currency}",
                    ]
                )
            tbl = Table(table_data, hAlign="LEFT")
            tbl.setStyle(
                TableStyle(
                    [
                        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#F0EEE8")),
                        ("TEXTCOLOR", (0, 0), (-1, 0), colors.HexColor("#20231F")),
                        ("FONTSIZE", (0, 0), (-1, -1), 8.5),
                        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#E8E6DF")),
                        ("PADDING", (0, 0), (-1, -1), 5),
                    ]
                )
            )
            story.append(tbl)

        # Packing Checklist
        if hydrated.packing_items:
            story.append(Paragraph("Packing Checklist", h2_style))
            for item in hydrated.packing_items:
                mark = "[x]" if item.is_packed else "[ ]"
                story.append(
                    Paragraph(f"{mark} {item.item_name} ({item.category})", body_style)
                )

        # User Notes
        if hydrated.notes:
            story.append(Paragraph("Personal Travel Notes", h2_style))
            for n in hydrated.notes:
                story.append(
                    Paragraph(f"<b>{n.title}</b> ({n.note_type}): {n.content}", body_style)
                )

        def add_page_number(canvas, doc_obj):
            canvas.saveState()
            canvas.setFont("Helvetica", 8)
            canvas.setFillColor(colors.HexColor("#777A72"))
            canvas.drawRightString(A4[0] - 40, 24, f"VEYRA · Page {doc_obj.page}")
            canvas.restoreState()

        doc.build(story, onFirstPage=add_page_number, onLaterPages=add_page_number)
        return buffer.getvalue()
