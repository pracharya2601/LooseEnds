"""Generate the LooseEnds 'Why it matters' deck as a .pptx (opens in PowerPoint & Keynote).

Run:  .venv/bin/python build_pptx.py
Out:  why-it-matters.pptx  (16:9, 5 slides + presenter notes)
"""
from pptx import Presentation
from pptx.util import Inches, Pt, Emu
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR

# ---- palette (LooseEnds) ----
CREAM   = RGBColor(0xF6, 0xF1, 0xE8)
PAPER   = RGBColor(0xFC, 0xFA, 0xF5)
INK     = RGBColor(0x2B, 0x27, 0x22)
INKSOFT = RGBColor(0x5C, 0x55, 0x4C)
SAGE    = RGBColor(0x6F, 0x8A, 0x6A)
CLAY    = RGBColor(0xB5, 0x70, 0x4A)
LINE    = RGBColor(0xE5, 0xDD, 0xCE)

SERIF = "Fraunces"        # falls back to a system serif if not installed
SANS  = "Inter"           # falls back to a system sans if not installed

prs = Presentation()
prs.slide_width  = Inches(13.333)
prs.slide_height = Inches(7.5)
BLANK = prs.slide_layouts[6]

SW, SH = prs.slide_width, prs.slide_height


def slide(bg=CREAM):
    s = prs.slides.add_slide(BLANK)
    s.background.fill.solid()
    s.background.fill.fore_color.rgb = bg
    return s


def box(s, l, t, w, h):
    tb = s.shapes.add_textbox(Inches(l), Inches(t), Inches(w), Inches(h))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    return tb, tf


def style(run, *, font=SANS, size=18, color=INK, bold=False, italic=False, spacing=None):
    run.font.name = font
    run.font.size = Pt(size)
    run.font.color.rgb = color
    run.font.bold = bold
    run.font.italic = italic
    if spacing is not None:
        # letter spacing via XML (python-pptx has no direct API)
        run.font._rPr.set("spc", str(int(spacing * 100)))


def para(tf, *, first=False, space_after=0, space_before=0, line=None, align=PP_ALIGN.LEFT):
    p = tf.paragraphs[0] if first else tf.add_paragraph()
    p.alignment = align
    p.space_after = Pt(space_after)
    p.space_before = Pt(space_before)
    if line is not None:
        p.line_spacing = line
    return p


def eyebrow(tf, text):
    p = para(tf, first=True, space_after=16)
    r = p.add_run(); r.text = text.upper()
    style(r, font=SANS, size=12, color=CLAY, bold=True, spacing=3.2)


def notes(s, text):
    s.notes_slide.notes_text_frame.text = text


# left margin used across slides
LX = 1.1

# ---------- Slide 1 — title ----------
s = slide(CREAM)
_, tf = box(s, LX, 2.35, 11.2, 3.2)
eyebrow(tf, "LooseEnds")
p = para(tf, line=1.04, space_before=4)
r = p.add_run(); r.text = "The things left unsaid\ndon’t go away."
style(r, font=SERIF, size=52, color=INK)
p2 = para(tf, space_before=18, line=1.45)
r = p2.add_run(); r.text = "They wait — quietly — in the back of the mind. LooseEnds is a calm place to close the relational tabs we carry."
style(r, font=SANS, size=21, color=INKSOFT)
notes(s, "Open warmly, slow down. Frame: everyone in this room is carrying a few of these right now. "
         "We're not selling software yet — we're naming a feeling. Pause after the title before moving on.")

# ---------- Slide 2 — the problem ----------
s = slide(CREAM)
_, tf = box(s, LX, 0.95, 11.2, 1.6)
eyebrow(tf, "The problem")
p = para(tf, line=1.08)
r = p.add_run(); r.text = "We all keep open loops."
style(r, font=SERIF, size=40, color=INK)

items = [
    ("The unsaid thing", "A thank-you, an apology, a question we never asked someone who mattered."),
    ("The drift", "People we meant to stay close to, slowly becoming people we used to know."),
    ("The new connection that fades", "Someone we just met, a good conversation — and no follow-up."),
]
top = 2.75
for i, (h, body) in enumerate(items):
    # dot
    dot = s.shapes.add_shape(1, Inches(LX), Inches(top + 0.10), Inches(0.16), Inches(0.16))
    dot.fill.solid(); dot.fill.fore_color.rgb = SAGE
    dot.line.fill.background(); dot.shadow.inherit = False
    _, tf = box(s, LX + 0.42, top, 9.8, 1.3)
    p = para(tf, first=True, space_after=4)
    r = p.add_run(); r.text = h
    style(r, font=SANS, size=20, color=INK, bold=True)
    p = para(tf, line=1.4)
    r = p.add_run(); r.text = body
    style(r, font=SANS, size=17, color=INKSOFT)
    top += 1.32
notes(s, "Make it concrete and personal. Pick ONE example and let it land — the friend you keep meaning "
         "to text. These aren't dramatic; that's the point. Small, common, constant. The third bullet maps "
         "to our 'just met someone' connect flow.")

# ---------- Slide 3 — why it matters ----------
s = slide(CREAM)
_, tf = box(s, LX, 1.6, 11.0, 4.2)
eyebrow(tf, "Why it matters")
p = para(tf, line=1.08)
r = p.add_run(); r.text = "An open loop is a quiet tax."
style(r, font=SERIF, size=40, color=INK)
p = para(tf, space_before=22, line=1.5)
r = p.add_run(); r.text = ("The mind refuses to let go of unfinished things. Each loose end takes a small, "
                           "constant cut of our attention — and left long enough, a small loop becomes a real regret.")
style(r, font=SANS, size=21, color=INKSOFT)
p = para(tf, space_before=18, line=1.5)
r = p.add_run(); r.text = "This isn’t pathology. It’s maintenance — "
style(r, font=SERIF, size=21, color=SAGE, italic=True)
r = p.add_run(); r.text = "the everyday upkeep of being close to people."
style(r, font=SANS, size=21, color=INKSOFT)
notes(s, "This is the 'why important' beat. Name the Zeigarnik effect in plain terms — the brain keeps "
         "unfinished tabs open. Key reframe: maintenance, not therapy. Don't claim we replace mental health "
         "care; say we reduce background noise so deeper care can focus on what matters.")

# ---------- Slide 4 — the differentiator ----------
s = slide(CREAM)
_, tf = box(s, LX, 0.95, 11.0, 2.4)
eyebrow(tf, "What makes it different")
p = para(tf, line=1.08)
r = p.add_run(); r.text = "Being met by your own words."
style(r, font=SERIF, size=40, color=INK)
p = para(tf, space_before=18, line=1.45)
r = p.add_run(); r.text = ("LooseEnds remembers what you wrote. When it helps you find the next move, it grounds "
                           "the advice in your real, dated history — not generic platitudes.")
style(r, font=SANS, size=19, color=INKSOFT)

# memory-moment card
card = s.shapes.add_shape(5, Inches(LX), Inches(4.55), Inches(9.6), Inches(2.05))  # rounded rect
card.fill.solid(); card.fill.fore_color.rgb = PAPER
card.line.color.rgb = LINE; card.line.width = Pt(1)
card.shadow.inherit = False
tf = card.text_frame
tf.word_wrap = True
tf.vertical_anchor = MSO_ANCHOR.MIDDLE
tf.margin_left = Inches(0.45); tf.margin_right = Inches(0.45)
tf.margin_top = Inches(0.3); tf.margin_bottom = Inches(0.3)
p = para(tf, first=True, line=1.35)
r = p.add_run(); r.text = "“On May 30th you wrote that Jamie felt far away. You didn’t drift — you got busy.”"
style(r, font=SERIF, size=22, color=INK)
p = para(tf, space_before=14)
r = p.add_run(); r.text = "A VOICE FROM THE COMMITTEE · CITED FROM MEMORY"
style(r, font=SANS, size=11, color=CLAY, bold=True, spacing=2.0)
notes(s, "Our differentiator — the memory moment. The card is a real example: a voice citing a dated "
         "entry from the user's own history (real retrieval via HydraDB, grounded in Postgres). Generic "
         "advice is forgettable; being accurately reflected back to yourself is what makes people feel seen.")

# ---------- Slide 5 — closing ----------
s = slide(CREAM)
_, tf = box(s, LX, 2.2, 11.2, 3.4)
eyebrow(tf, "Why it’s important")
p = para(tf, line=1.1)
r = p.add_run(); r.text = "It clears the relational backlog\nso the deeper work is free."
style(r, font=SERIF, size=44, color=INK)
p = para(tf, space_before=22, line=1.5)
r = p.add_run(); r.text = ("Therapy is for the deep patterns. LooseEnds handles the everyday loose ends — the unsaid, "
                           "the drifting, the almost-forgotten — so they stop weighing on you. Calm, never gamified. "
                           "Every closed tab is an exhale.")
style(r, font=SANS, size=20, color=INKSOFT)
notes(s, "Close on the exhale. Restate the boundary clearly (complements therapy, doesn't replace it) — "
         "honest and the safer claim. End on the product feeling: calm, no badges or streaks, every closed "
         "tab is a small relief. Then stop talking — let it breathe.")

# brand footer on every slide
for s in prs.slides:
    _, tf = box(s, LX, 6.95, 4, 0.4)
    p = para(tf, first=True)
    r = p.add_run(); r.text = "Loose"
    style(r, font=SERIF, size=14, color=INK)
    r = p.add_run(); r.text = "Ends"
    style(r, font=SERIF, size=14, color=CLAY)

out = "why-it-matters.pptx"
prs.save(out)
print("wrote", out, "-", len(prs.slides._sldIdLst), "slides")
