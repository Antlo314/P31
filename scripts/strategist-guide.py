"""Writes docs/P31-Social-Media-Strategist-Guide.pdf, the guide for the Social Media Strategist / Content Creator
   (the shared marketing@p31market.com login; Melanie JC asked for this title on Dec 7 2026).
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
OUT = os.path.join(ROOT, 'docs', 'P31-Social-Media-Strategist-Guide.pdf')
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
  'coverh': ParagraphStyle('coverh', fontName='Times-Roman', fontSize=32, leading=37, textColor=colors.white),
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
             Paragraph('Social Media Strategist /<br/>Content Creator', S['coverh']), Spacer(1, 14),
             P('Your guide to the P31 strategist dashboard: signing in, uploading approved content, scheduling Instagram '
               'and TikTok posts, approving AI-drafted batches, fixing posts that didn’t go out, and reading performance.', 'coverl'),
             Spacer(1, 2.7 * inch),
             Table([[[P('SIGN IN AT', 'covere'), P('thep31collective.org/portal', 'coverl')], [P('YOUR LOGIN', 'covere'), P('marketing@p31market.com', 'coverl')]],
                    [[P('WHAT IT COVERS', 'covere'), P('Instagram and TikTok, both brands', 'coverl')], [P('UPDATED', 'covere'), P('December 2026', 'coverl')]]],
                   colWidths=[3.1 * inch, 3.1 * inch], style=[('LEFTPADDING', (0, 0), (-1, -1), 0), ('BOTTOMPADDING', (0, 0), (-1, -1), 10)])]
    t = Table([[inner]], colWidths=[6.9 * inch], rowHeights=[9.0 * inch])
    t.setStyle(TableStyle([('BACKGROUND', (0, 0), (-1, -1), PLUM3), ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ('LEFTPADDING', (0, 0), (-1, -1), 36), ('RIGHTPADDING', (0, 0), (-1, -1), 36), ('TOPPADDING', (0, 0), (-1, -1), 40),
        ('ROUNDEDCORNERS', [18, 18, 18, 18])]))
    return [t, PageBreak()]

story = cover()

story += [part('1 · Getting in', 'Sign in with the team login',
               'The Social Media Strategist / Content Creator signs in with the role’s own email, marketing@p31market.com. '
               'The login belongs to the role, so it stays the same when the person in the role changes.')]
story += steps([
    'Your password is in your <b>setup email</b> from Melanie JC (P31). Keep it to yourself and don’t forward that email.',
    'Go to <b>thep31collective.org/portal</b>, enter <b>marketing@p31market.com</b> and your password, and press <b>Sign in</b>.',
    'Open <b>Strategist dashboard</b> (it is also on your Today page). Bookmark it: it lives at thep31collective.org/studio.',
    'Forgot the password, or it stopped working? Ask Melanie JC or another P31 admin for a new one, or use '
    '<b>Forgot password</b> on the sign-in page (the reset link goes to the marketing@p31market.com inbox).',
])
story += [Spacer(1, 6), note('<b>Your dashboard has four pages:</b> Overview, Calendar, Create post and AI batches. '
                             'It covers the Marketplace Instagram (@proverbs31market), the Collective Instagram (@the.p31collective) and the Marketplace TikTok.', 'plum'),
          note('<b>Who manages this login.</b> P31’s admins approve team members and run every team login in Systems → Team &amp; dashboards. '
               'When someone leaves the role, an admin sets a new password and every device signed in with the old one is signed out. '
               'An admin can also <b>pause</b> the login; then the portal says your team access is paused until it is resumed.')]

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
    '<b>Posts that didn’t go out</b> show in a box at the top of the Calendar. Press <b>Try again</b> to resend one, or <b>Edit</b> to fix it first.',
    '<b>Edit</b> a scheduled post to change its media, caption, accounts or time. <b>Duplicate</b> reuses it for another day.',
    '<b>Post now</b> sends a scheduled post immediately. <b>Try again</b> also works from the Recent tab.',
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

story += [KeepTogether([part('5 · AI batches', 'Approve AI-drafted posts before they go out',
               'The autopilot drafts posts in P31’s quote-card template looks, with captions and good times, for the stretch the posting schedule asks for. '
               'Nothing from a batch posts until you approve it.')] + steps([
    'Open <b>AI batches</b>. Batches waiting for approval are listed at the top.',
    'No batch waiting? Press <b>Draft a batch</b>. The page says how many posts were drafted and for which days, and the review link is also emailed to marketing@p31market.com.',
    'Press <b>Review and approve</b>. Change a caption or remove a post, then approve. The posts are scheduled and show on the Calendar.',
]) + [Spacer(1, 4), note('One batch waits at a time: approve or decline it before drafting another. '
                         'A batch that isn’t approved within a week expires and nothing from it posts.')])]

story += [part('6 · Good to know', 'What your login does and doesn’t include', 'The login belongs to the role, not to one person.')] + bullets([
    'Included: Instagram and TikTok for both brands, the AI writing help, uploading, scheduling and posting now, the calendar, posts that didn’t go out, performance, and approving AI batches.',
    'Not included: direct messages, comments, Facebook, Systems and admin pages. Carla and the P31 team handle messages and comments.',
    'Post only content that has been approved. Anything you schedule publishes from P31’s own accounts.',
    'Something not working, or an account says Reconnect? Tell Melanie JC or the P31 team.',
])

def on_page(c, doc):
    if doc.page == 1:
        return
    c.saveState()
    c.setFont('Helvetica', 7.5); c.setFillColor(DIM)
    c.drawString(0.8 * inch, 0.45 * inch, 'P31 Social Media Strategist / Content Creator guide · December 2026')
    c.drawRightString(letter[0] - 0.8 * inch, 0.45 * inch, f'Page {doc.page}')
    c.restoreState()

doc = BaseDocTemplate(OUT, pagesize=letter, leftMargin=0.8 * inch, rightMargin=0.8 * inch, topMargin=0.7 * inch, bottomMargin=0.75 * inch,
                      title='P31 Social Media Strategist / Content Creator guide', author='P31', pageCompression=1)
frame = Frame(doc.leftMargin, doc.bottomMargin, doc.width, doc.height, id='f', leftPadding=0, rightPadding=0, topPadding=0, bottomPadding=0)
doc.addPageTemplates([PageTemplate(id='p', frames=[frame], onPage=on_page)])
doc.build(story)
print('written', OUT)
