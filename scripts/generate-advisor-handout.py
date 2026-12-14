from pathlib import Path

from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import inch
from reportlab.pdfgen.canvas import Canvas
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer

OUTPUT = Path(__file__).resolve().parents[1] / "public" / "downloads" / "advisor-handout.pdf"
INTRO = "Seller Transparency Hub is a free, independent reference that helps advisors answer one common client question: what will it actually cost to sell on Amazon, eBay, Walmart, Etsy or Shopify? Every fee record links to the official marketplace source, with an archived copy where available and a verification date."
USE_CASES = [
    ("Check a specific fee", "Search the Fee Database by marketplace and fee type; each record shows conditions, the official source, and when it was last verified."),
    ("See what changed", "The Fee Change Feed lists announced fee changes with effective dates and source links."),
    ("Estimate selling costs", "The Selling Cost Calculator compares Amazon, Walmart, Etsy and Shopify; costs it can't model are listed, not guessed."),
]
DISCLAIMER = "Coverage is curated, not exhaustive. For information only — not financial, tax or accounting advice. Always confirm with the marketplace before making decisions."


def build_handout() -> None:
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    document = SimpleDocTemplate(
        str(OUTPUT),
        pagesize=letter,
        leftMargin=0.7 * inch,
        rightMargin=0.7 * inch,
        topMargin=0.65 * inch,
        bottomMargin=0.65 * inch,
        title="For small-business advisors — Seller Transparency Hub",
        author="Chuhan Qu",
        subject="A one-page guide to Seller Transparency Hub for small-business advisors",
    )
    title = ParagraphStyle("title", fontName="Helvetica-Bold", fontSize=21, leading=25, textColor="black", alignment=TA_LEFT)
    heading = ParagraphStyle("heading", fontName="Helvetica-Bold", fontSize=12, leading=15, spaceBefore=12, spaceAfter=6, textColor="black")
    body = ParagraphStyle("body", fontName="Helvetica", fontSize=10.5, leading=15, textColor="black")
    small = ParagraphStyle("small", parent=body, fontSize=9.5, leading=13)

    story = [
        Paragraph("For small-business advisors", title),
        Spacer(1, 8),
        Paragraph("Seller Transparency Hub", ParagraphStyle("brand", parent=body, fontName="Helvetica-Bold")),
        Spacer(1, 16),
        Paragraph(INTRO, body),
        Paragraph("How advisors can use it", heading),
    ]
    for index, (name, description) in enumerate(USE_CASES, start=1):
        story.append(Paragraph(f"<b>{index}. {name}</b> — {description}", body))
        story.append(Spacer(1, 7))

    story.extend([
        Paragraph("Website", heading),
        Paragraph("https://sellertransparency.com", body),
        Paragraph("Coverage and limits", heading),
        Paragraph(DISCLAIMER, body),
        Paragraph("Contact", heading),
        Paragraph("Chuhan Qu, UX designer, New Jersey<br/>research@sellertransparency.com", body),
        Spacer(1, 20),
        Paragraph("Free and independent. No advertising, sponsorships or affiliate revenue.", small),
    ])
    document.build(story, onFirstPage=draw_page, onLaterPages=draw_page)


def draw_page(canvas: Canvas, document: SimpleDocTemplate) -> None:
    canvas.saveState()
    canvas.setStrokeColor("black")
    canvas.setLineWidth(0.5)
    canvas.line(document.leftMargin, 0.48 * inch, letter[0] - document.rightMargin, 0.48 * inch)
    canvas.setFillColor("black")
    canvas.setFont("Helvetica", 8)
    canvas.drawString(document.leftMargin, 0.32 * inch, "sellertransparency.com/for-advisors")
    canvas.restoreState()


if __name__ == "__main__":
    build_handout()
