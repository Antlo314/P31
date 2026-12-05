"""Writes docs/P31-Strategist-Guide.pdf, the social media strategist's quick guide.
   python3 scripts/strategist-guide.py   (needs reportlab and Pillow)"""
import os
from io import BytesIO
from PIL import Image
from reportlab.lib.pagesizes import letter
from reportlab.lib.units import inch
from reportlab.lib import colors
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import (BaseDocTemplate, PageTemplate, Frame, Paragraph, Spacer, Table, TableStyle,
                                PageBreak, KeepTogether, Image as RLImage)

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'docs', 'P31-Strategist-Guide.pdf')
PLUM, PLUM3, GOLD, GOLD2, THISTLE3, LINE, INK2, DIM = (colors.HexColor(c) for c in
    ('#3A1C36', '#21101E', '#D9A93A', '#F2CE4D', '#F8F3FA', '#E3D0EA', '#4E3A4B', '#74657A'))

S = {
  'eyebrow': ParagraphStyle('eyebrow', fontName='Helvetica-Bold', fontSize=8, leading=10, textColor=GOLD, spaceAfter=4),
  'h1': ParagraphStyle('h1', fontName='Times-Roman', fontSize=24, leading=28, textColor=PLUM, spaceAfter=8),
  'h2': ParagraphStyle('h2', fontName='Times-Roman', fontSize=15, leading=19, textColor=PLUM, spaceBefore=12, spaceAfter=6),
  'body': ParagraphStyle('body', fontName='Helvetica', fontSize=10, leading=14.5, textColor=colors.HexColor('#2A1526'), spaceAfter=6),
  'lead': ParagraphStyle('lead', fontName='Helvetica', fontSize=11.5, leading=16, textColor=INK2, spaceAfter=8),
  'small': ParagraphStyle('small', fontName='Helvetica', fontSize=8.6, leading=12, textColor=DIM),
  'cell': ParagraphStyle('cell', fontName='Helvetica', fontSize=9, leading=12.5),
  'cellb': ParagraphStyle('cellb', fontName='Helvetica-Bold', fontSize=9, leading=12.5, textColor=PLUM),
  'step': ParagraphStyle('step', fontName='Helvetica', fontSize=10, leading=14.5, leftIndent=16, bulletIndent=0, spaceAfter=3),
  'coverh': ParagraphStyle('coverh', fontName='Times-Roman', fontSize=34, leading=38, textColor=colors.white),
  'coverl': ParagraphStyle('coverl', fontName='Helvetica', fontSize=12.5, leading=18, textColor=colors.HexColor('#EDE3F1')),
  'covere': ParagraphStyle('covere', fontName='Helvetica-Bold', fontSize=8.5, leading=11, textColor=GOLD2),
}

def P(t, s='body'): return Paragraph(t, S[s])
def steps(items): return [Paragraph(t, S['step'], bulletText=f'{i}.') for i, t in enumerate(items, 1)]
def bullets(items): return [Paragraph(t, S['step'], bulletText='•') for t in items]

def note(text, tone='gold'):
    t = Table([[Paragraph(text, S['body'])]], colWidths=[6.9 * inch])
    t.setStyle(TableStyle([('BACKGROUND', (0, 0), (-1, -1), colors.HexColor('#FCF6E4') if tone == 'gold' else THISTLE3),
        ('LINEBEFORE', (0, 0), (0, -1), 4, GOLD if tone == 'gold' else colors.HexColor('#9B71B2')),
        ('LEFTPADDING', (0, 0), (-1, -1), 12), ('RIGHTPADDING', (0, 0), (-1, -1), 12),
        ('TOPPADDING', (0, 0), (-1, -1), 8), ('BOTTOMPADDING', (0, 0), (-1, -1), 4)]))
    return KeepTogether([t, Spacer(1, 8)])

def table(rows, widths):
    data = [[Paragraph(c, S['cellb'] if j == 0 else S['cell']) for j, c in enumerate(r)] for r in rows]
    t = Table(data, colWidths=widths)
    style = [('VALIGN', (0, 0), (-1, -1), 'TOP'), ('LINEBELOW', (0, 0), (-1, -1), 0.5, LINE),
             ('TOPPADDING', (0, 0), (-1, -1), 5), ('BOTTOMPADDING', (0, 0), (-1, -1), 5)]
    style += [('BACKGROUND', (0, i), (-1, i), THISTLE3) for i in range(1, len(rows), 2)]
    t.setStyle(TableStyle(style))
    return t

def part(eyebrow, title, text):
    t = Table([[[P(eyebrow.upper(), 'covere'), Paragraph(title, ParagraphStyle('ph', parent=S['h2'], textColor=colors.white, fontSize=18, leading=22, spaceBefore=0)),
                 Paragraph(text, ParagraphStyle('pp', parent=S['body'], textColor=colors.HexColor('#E6DAEA')))]]], colWidths=[6.9 * inch])
    t.setStyle(TableStyle([('BACKGROUND', (0, 0), (-1, -1), PLUM), ('LEFTPADDING', (0, 0), (-1, -1), 18),
        ('RIGHTPADDING', (0, 0), (-1, -1), 18), ('TOPPADDING', (0, 0), (-1, -1), 14), ('BOTTOMPADDING', (0, 0), (-1, -1), 10),
        ('ROUNDEDCORNERS', [12, 12, 12, 12])]))
    return KeepTogether([t, Spacer(1, 10)])

def logo():
    try:
        im = Image.open(os.path.join(ROOT, 'src/assets/web/p31-market-mark-192.webp')).convert('RGBA')
        buf = BytesIO(); im.save(buf, 'PNG'); buf.seek(0)
        return RLImage(buf, width=0.95 * inch, height=0.95 * inch)
    except Exception:
        return Spacer(1, 0.95 * inch)

def cover():
    inner = [Spacer(1, 10), P('P31 MARKETPLACE &amp; THE P31 COLLECTIVE', 'covere'), Spacer(1, 8),
             Paragraph('Your strategist<br/>dashboard', S['coverh']), Spacer(1, 14),
             P('A quick guide for the social media and marketing strategist: signing in, uploading approved content, '
               'scheduling Instagram and TikTok posts, reading performance, and sending AI-drafted batches to Nova.', 'coverl'),
             Spacer(1, 3.0 * inch),
             Table([[[P('WHERE', 'covere'), P('thep31collective.org/portal', 'coverl')], [P('WHAT IT COVERS', 'covere'), P('Instagram and TikTok, both brands', 'coverl')]],
                    [[P('APPROVALS', 'covere'), P('Nova, at marketing@p31market.com', 'coverl')], [P('UPDATED', 'covere'), P('December 2026', 'coverl')]]],
                   colWidths=[3.1 * inch, 3.1 * inch], style=[('LEFTPADDING', (0, 0), (-1, -1), 0), ('BOTTOMPADDING', (0, 0), (-1, -1), 10)])]
    t = Table([[inner]], colWidths=[6.9 * inch], rowHeights=[9.0 * inch])
    t.setStyle(TableStyle([('BACKGROUND', (0, 0), (-1, -1), PLUM3), ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ('LEFTPADDING', (0, 0), (-1, -1), 36), ('RIGHTPADDING', (0, 0), (-1, -1), 36), ('TOPPADDING', (0, 0), (-1, -1), 40),
        ('ROUNDEDCORNERS', [18, 18, 18, 18])]))
    return [t, PageBreak()]

story = cover()

story += [part('1 · Getting in', 'Sign in and set your password',
               'Your login is your own email address. P31 never sends a password by email; you choose it yourself.')]
story += steps([
    'Open the invite email from P31 and tap its link to confirm your email and choose a password. '
    'No invite? Go to <b>thep31collective.org/portal</b>, tap <b>On the P31 team? Create an account</b>, and use the email P31 set up for you.',
    'Confirm the email the site sends you, then sign in at <b>thep31collective.org/portal</b>.',
    'Open <b>Strategist dashboard</b> (it is also on your Today page). Bookmark it: it lives at thep31collective.org/studio.',
    'Forgot your password? Use <b>Forgot password</b> on the sign-in page, or ask the P31 team to send you a reset link.',
])
story += [Spacer(1, 6), note('<b>Your dashboard has four pages:</b> Overview, Calendar, Create post and For Nova. '
                             'It covers the Marketplace Instagram (@proverbs31market), the Collective Instagram (@the.p31collective) and the Marketplace TikTok.', 'plum')]

story += [part('2 · Create post', 'Upload approved content and schedule it',
               'Use this for content that is already approved and edited. Everything you schedule goes out from P31’s own accounts.')]
story += steps([
    '<b>Post to:</b> tap the accounts this post is for. Each account shows its brand (Marketplace or Collective).',
    '<b>Add media:</b> upload the finished photo or video (JPG, PNG, WebP, MP4, MOV or WebM, up to 10 files, 1 GB each). Add alt text when you can.',
    '<b>Caption:</b> write the main caption. Tick <b>Different caption for TikTok</b> to give TikTok its own. '
    'Instagram links aren’t clickable, so say “link in bio”. A <b>First comment</b> can go under Instagram photos and carousels.',
    '<b>Sound:</b> for a video, pick <b>Instagram audio</b> and <b>TikTok music</b> from the trending lists, or keep the video’s own sound. A reel can also get a cover.',
    '<b>Goes out (Eastern time):</b> pick the date and time, or tap one of the suggested times (when your audience engages most).',
    'Press <b>Schedule post</b>. It appears on the Calendar right away. <b>Post it now</b> sends it immediately.',
])
story += [Spacer(1, 4), table([
    ['Instagram', 'Needs a photo or a video. Up to 10 items makes a carousel; one video makes a reel. No WebM.'],
    ['TikTok', 'One video, or 1 to 35 photos (not a mix of both).'],
    ['Write it with help', 'Type what the post is about and press Draft for an AI caption and hashtags to edit.'],
], [1.6 * inch, 5.3 * inch]), Spacer(1, 4)]

story += [part('3 · Calendar', 'Everything scheduled and recently posted',
               'Grouped by day, with each post’s accounts, time and status.')]
story += bullets([
    '<b>Edit</b> a scheduled post to change its media, caption, accounts or time. <b>Duplicate</b> reuses it for another day.',
    '<b>Post now</b> sends a scheduled post immediately. <b>Try again</b> resends a post that failed.',
    '<b>Delete</b> removes a post that hasn’t gone out yet. Posts that also go to Facebook belong to the P31 team, so they can’t be changed from your login.',
])

story += [part('4 · Overview', 'How Instagram and TikTok are doing',
               'Numbers for the last 30 days. Insights can lag up to 48 hours; press Refresh for the latest.')]
story += [table([
    ['Accounts', 'Followers for each account, and whether it is connected. “Reconnect” means the P31 team needs to sign it in again in Zernio.'],
    ['Instagram', 'Accounts reached, views, accounts engaged and interactions, for each brand’s Instagram.'],
    ['TikTok', 'Views, likes, comments and shares across the month’s posts, and the top posts by views.'],
    ['Best times', 'The days and hours that have done best. Tap one to start a post at that time.'],
], [1.6 * inch, 5.3 * inch]), Spacer(1, 4)]

story += [part('5 · For Nova', 'AI-drafted batches, approved by Nova',
               'The autopilot drafts posts in P31’s quote-card template looks, with captions and good times, for the stretch the posting schedule asks for.')]
story += steps([
    'Open <b>For Nova</b> and press <b>Draft a batch and email Nova</b>.',
    'The page says how many posts were drafted and for which days. Nova gets the review link at <b>marketing@p31market.com</b>.',
    'On that page Nova can change a caption or remove a post, then approve. Only then are the posts scheduled; you’ll see them on the Calendar.',
])
story += [Spacer(1, 4), note('One batch waits at a time. If the page says a batch is already waiting, Nova needs to approve or decline it first. '
                             'A batch that isn’t approved within a week expires and nothing from it posts.')]

story += [KeepTogether([part('6 · Good to know', 'What your login does and doesn’t include', '')] + bullets([
    'Included: Instagram and TikTok for both brands, uploading, scheduling, editing your scheduled posts, performance and batches for Nova.',
    'Not included: direct messages, comments, Facebook, Systems and admin pages. Carla and the P31 team handle messages and comments.',
    'Post only content that has been approved. Anything you schedule publishes from P31’s own accounts.',
    'Something not working, or an account says Reconnect? Tell the P31 team.',
]))]

def on_page(c, doc):
    if doc.page == 1:
        return
    c.saveState()
    c.setFont('Helvetica', 7.5); c.setFillColor(DIM)
    c.drawString(0.8 * inch, 0.45 * inch, 'P31 strategist dashboard guide · December 2026')
    c.drawRightString(letter[0] - 0.8 * inch, 0.45 * inch, f'Page {doc.page}')
    c.restoreState()

doc = BaseDocTemplate(OUT, pagesize=letter, leftMargin=0.8 * inch, rightMargin=0.8 * inch, topMargin=0.7 * inch, bottomMargin=0.75 * inch,
                      title='P31 strategist dashboard guide', author='P31', pageCompression=1)
frame = Frame(doc.leftMargin, doc.bottomMargin, doc.width, doc.height, id='f', leftPadding=0, rightPadding=0, topPadding=0, bottomPadding=0)
doc.addPageTemplates([PageTemplate(id='p', frames=[frame], onPage=on_page)])
doc.build(story)
print('written', OUT)
