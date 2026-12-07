import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, ArrowRight, ArrowLeft, ArrowUpRight, Check, ArrowDown } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { fetchUpcomingEvents, parseEventDate, showDate, showMonth, monthLabel, ticketLabel } from '../lib/events';
import { gsap, reducedMotion } from '../lib/motion';
import { openJoin } from '../lib/join';
import LazyVideo from '../components/LazyVideo';
import FounderNote from '../components/FounderNote';
import './Home.css';

// Web-optimised copies of the original footage and photos (same media,
// re-encoded: no audio track, 720px, fast-start). See src/assets/web/.
import heroVid from '../assets/web/hero.mp4';
import heroPhoneVid from '../assets/web/hero-phone.mp4';
import heroPoster from '../assets/web/hero-poster.webp';
import faithVid from '../assets/web/faith.mp4';
import faithPoster from '../assets/web/faith-poster.webp';
import missionVid from '../assets/web/p31market2.mp4';
import missionPoster from '../assets/web/p31market2-poster.webp';
import curatorVid from '../assets/web/curator.mp4';
import curatorPoster from '../assets/web/curator-poster.webp';
import productVid from '../assets/web/product.mp4';
import productPoster from '../assets/web/product-poster.webp';
import bentoJewelry from '../assets/web/vendor_jewelry.webp';
import bentoCeramics from '../assets/web/vendor_ceramics.webp';
import bentoCandles from '../assets/web/vendor_candles.webp';
import bentoSkincare from '../assets/web/vendor_skincare.webp';
import bentoCommunity from '../assets/web/p31_community_impact_editorial_1776544076592.webp';
import partnerImg from '../assets/web/p31_partner_hero_editorial.webp';
import Ornaments from '../components/Ornaments';
import PodcastFeature from '../components/PodcastFeature';
import { ITEMS, DESIGNS, TYPES, fromPrice, money } from '../../supabase/functions/_shared/merch-catalog.js';

const CATEGORIES = ['Art', 'Wellness', 'Clothing', 'Food', 'Literature', 'Community', 'Services'];
const WAYS = [
  { title: 'Shop', body: 'Handmade goods and P31 pieces, from women you can know by name.', cta: 'Shop the marketplace', to: '/shop' },
  { title: 'Gather', body: 'Seasonal markets across Metro Atlanta, with live music and room to linger.', cta: 'See market dates', to: '/calendar' },
  { title: 'Sell', body: 'A storefront of your own and a table at our markets, alongside women of faith.', cta: 'Become a curator', to: '/apply' },
];
const WORLDS = [
  { img: bentoJewelry, label: 'adornment', note: 'Jewelry and pieces made to be kept.', to: '/shop' },
  { img: bentoCeramics, label: 'art & home', note: 'Ceramics, prints and things for the table.', to: '/shop?c=Art' },
  { img: bentoSkincare, label: 'wellness', note: 'Skincare and rituals, made in small batches.', to: '/shop?c=Wellness' },
  { img: bentoCandles, label: 'gifts', note: 'Candles and keepsakes worth wrapping.', to: '/shop' },
  { img: bentoCommunity, label: 'community', note: 'The gatherings, and the women who come.', to: '/calendar' },
];
const PERKS = [['3 months free', 'Your own storefront on p31market.com'], ['10 listings', 'Products or services, with P31 marketing'], ['4 markets a year', 'A table at our seasonal markets']];
const STATS = [['7', 'Curated categories'], ['4', 'Seasonal markets a year'], ['100%', 'Hand-selected curators'], ['1K+', 'Community members']];

const monthShort = (iso) => parseEventDate(iso).toLocaleDateString('en-US', { month: 'short' });

const Home = () => {
  const [events, setEvents] = useState([]);
  const [eventsLoaded, setEventsLoaded] = useState(false);
  const [curators, setCurators] = useState([]);
  const [featured, setFeatured] = useState([]);
  const [news, setNews] = useState({ name: '', email: '', trap: '' });
  const [newsState, setNewsState] = useState('idle'); // idle | sending | done | error
  const [products, setProducts] = useState([]);
  const [shops, setShops] = useState({});
  const [merchPhotos, setMerchPhotos] = useState({});
  const [rail, setRail] = useState('merch');
  const heroRef = useRef(null);
  const railRef = useRef(null);

  const shopProducts = products.filter((p) => shops[p.curator_id]);
  const merch = ITEMS.filter((i) => merchPhotos[i.id]).slice(0, 14);
  const showMerch = merch.length > 0 && (rail === 'merch' || shopProducts.length === 0);
  const slide = (dir) => railRef.current?.scrollBy({ left: dir * railRef.current.clientWidth * 0.8, behavior: 'smooth' });

  useEffect(() => {
    fetchUpcomingEvents().then((rows) => {
      setEvents(rows);
      setEventsLoaded(true);
    });
    // Live curator spotlight — only approved, published storefronts.
    supabase
      ?.from('curator_data')
      .select('id, slug, business_name, tagline, custom_title, logo_url, banner_url, location')
      .eq('status', 'approved')
      .eq('is_published', true)
      .order('is_featured', { ascending: false })
      .limit(8)
      .then(({ data }) => setCurators(data || []));
    // Featured this month (v53): the CEO pick and the shops on a Featured plan.
    supabase?.rpc('featured_shops').then(({ data }) => setFeatured(Array.isArray(data) ? data : []));
    // The collection rail: P31 merch photos, plus curator pieces from published shops.
    supabase?.from('curator_data').select('id, slug, business_name').eq('status', 'approved').eq('is_published', true)
      .then(({ data }) => setShops(Object.fromEntries((data || []).map((r) => [r.id, r]))));
    supabase?.from('products').select('id, curator_id, name, price, image_url, category').eq('is_active', true).not('image_url', 'is', null)
      .order('created_at', { ascending: false }).limit(16)
      .then(({ data }) => setProducts(data || []));
    supabase?.from('merch_mockups').select('item, url, gallery')
      .then(({ data }) => setMerchPhotos(Object.fromEntries((data || []).map((r) => [r.item, r.gallery?.[0] || r.url]))));
  }, []);

  // Hero: the film slowly pushes in and the copy lifts away as you scroll.
  useEffect(() => {
    if (reducedMotion() || !heroRef.current) return undefined;
    const ctx = gsap.context(() => {
      const st = { trigger: heroRef.current, start: 'top top', end: 'bottom top', scrub: true };
      gsap.to('.h26-hero__media', { scale: 1.14, yPercent: 6, ease: 'none', scrollTrigger: st });
      gsap.to('.h26-hero__inner', { yPercent: -18, opacity: 0.15, ease: 'none', scrollTrigger: { ...st, start: 'top top', end: '80% top' } });
    }, heroRef);
    return () => ctx.revert();
  }, []);

  const handleNewsletter = async (e) => {
    e.preventDefault();
    setNewsState('sending');
    const { error } = await supabase.rpc('subscribe_lead', {
      p_name: news.name.trim(), p_email: news.email.trim(), p_source: 'home', p_trap: news.trap,
    });
    if (error) return setNewsState('error');
    try { localStorage.setItem('p31_subscribed', '1'); } catch { /* private mode */ }
    setNewsState('done');
  };

  return (
    <div className="h26 hx">

      {/* ── HERO ─────────────────────────────────────────────── */}
      <section className="h26-hero hx-hero k-dark" ref={heroRef}>
        <LazyVideo src={heroVid} phoneSrc={heroPhoneVid} poster={heroPoster} className="h26-hero__media" eager />
        <div className="h26-hero__scrim" />
        <Ornaments />
        <span className="hx-frame" aria-hidden="true" />

        <div className="h26-hero__inner hx-hero__inner">
          <p className="k-eyebrow" data-intro="0.05">Proverbs 31 Marketplace · Atlanta</p>
          <h1 className="k-display hx-hero__title" data-split="intro" data-delay="0.1">
            Where her gifts <em>make room.</em>
          </h1>
          <div className="hx-hero__foot">
            <div className="hx-hero__say">
              <p className="k-lede h26-hero__lead" data-intro="0.45">
                Handmade goods, seasonal markets, and the women of faith who make them. Every curator hand-selected.
              </p>
              <div className="k-actions h26-hero__ctas" data-intro="0.6">
                <Link to="/shop" className="k-btn k-btn--gold k-btn--lg">
                  Shop the marketplace <ArrowUpRight size={18} />
                </Link>
                <Link to="/apply" className="k-btn k-btn--light k-btn--lg">Become a curator</Link>
              </div>
            </div>
            <a href="#edit" className="hx-seal" aria-label="Scroll to explore" data-intro="0.9">
              <svg viewBox="0 0 200 200" aria-hidden="true">
                <defs><path id="hx-seal-path" d="M100,100 m-78,0 a78,78 0 1,1 156,0 a78,78 0 1,1 -156,0" /></defs>
                <text><textPath href="#hx-seal-path" textLength="484">HAND-SELECTED ✦ FAITH-LED ✦ WOMEN-OWNED ✦ ATLANTA ✦ </textPath></text>
              </svg>
              <ArrowDown size={22} />
            </a>
          </div>
        </div>

        <div className="h26-marquee" aria-hidden="true">
          <div className="h26-marquee__track">
            {[...CATEGORIES, ...CATEGORIES].map((w, i) => <span key={i}>{w}<i>✦</i></span>)}
          </div>
        </div>
      </section>

      {/* ── MANIFESTO ───────────────────────────────────────── */}
      <section className="hx-manifesto" id="story">
        <p className="k-eyebrow" data-reveal="fade">The marketplace</p>
        <p className="hx-manifesto__line" data-scrub>
          Part gallery, part gathering, part storefront. Built for the woman of influence, and for everyone who loves what she makes.
        </p>
        <div className="hx-ways" data-reveal-group>
          {WAYS.map((w, i) => (
            <Link to={w.to} className="hx-way" key={w.title}>
              <span className="hx-way__num">0{i + 1}</span>
              <h3>{w.title}</h3>
              <p>{w.body}</p>
              <span className="hx-way__go">{w.cta} <ArrowRight size={16} /></span>
            </Link>
          ))}
        </div>
      </section>

      {/* ── THE EDIT: two film panels ───────────────────────── */}
      <section className="hx-edit" id="edit">
        <Link to="/directory" className="hx-panel" data-reveal="clip">
          <LazyVideo src={curatorVid} poster={curatorPoster} className="h26-fill" />
          <div className="hx-panel__copy">
            <span className="hx-panel__tag">The curators</span>
            <h2>Made by women <em>who build.</em></h2>
            <p>Each one chosen for her craft, her story and her purpose.</p>
            <span className="k-btn k-btn--light k-btn--sm">Meet the curators <ArrowRight size={16} /></span>
          </div>
        </Link>
        <Link to="/merch" className="hx-panel hx-panel--drop" data-reveal="clip">
          <LazyVideo src={productVid} poster={productPoster} className="h26-fill" />
          <div className="hx-panel__copy">
            <span className="hx-panel__tag">P31 merch</span>
            <h2>Wear <em>the word.</em></h2>
            <p>Proverbs 31 pieces, printed for you when you order.</p>
            <span className="k-btn k-btn--gold k-btn--sm">Shop the collection <ArrowRight size={16} /></span>
          </div>
        </Link>
      </section>

      {/* ── THE COLLECTION: live rail (merch, and curator pieces when there are some) ── */}
      {(merch.length > 0 || shopProducts.length > 0) && (
        <section className="hx-rail">
          <div className="hx-rail__head">
            <div>
              <p className="k-eyebrow" style={{ margin: '0 0 14px' }} data-reveal="fade">New in</p>
              <h2 className="k-h2" data-split>The <em>collection</em></h2>
            </div>
            <div className="hx-rail__tools" data-reveal>
              {merch.length > 0 && shopProducts.length > 0 && (
                <div className="hx-tabs" role="tablist">
                  <button type="button" role="tab" aria-selected={showMerch} className={showMerch ? 'is-on' : ''} onClick={() => setRail('merch')}>P31 merch</button>
                  <button type="button" role="tab" aria-selected={!showMerch} className={!showMerch ? 'is-on' : ''} onClick={() => setRail('curators')}>From our curators</button>
                </div>
              )}
              <button type="button" className="hx-arrow" aria-label="Scroll back" onClick={() => slide(-1)}><ArrowLeft size={18} /></button>
              <button type="button" className="hx-arrow" aria-label="Scroll forward" onClick={() => slide(1)}><ArrowRight size={18} /></button>
            </div>
          </div>
          <div className="hx-rail__track" ref={railRef}>
            {showMerch
              ? merch.map((i) => (
                <Link key={i.id} to="/merch" className="hx-card">
                  <div className="hx-card__img"><img src={merchPhotos[i.id]} alt="" loading="lazy" decoding="async" /></div>
                  <small>{TYPES[i.type].label}</small>
                  <strong>{DESIGNS[i.design].name}</strong>
                  <span>from {money(fromPrice(i))}</span>
                </Link>
              ))
              : shopProducts.map((p) => (
                <Link key={p.id} to={`/${shops[p.curator_id]?.slug || p.curator_id}`} className="hx-card">
                  <div className="hx-card__img"><img src={p.image_url} alt="" loading="lazy" decoding="async" /></div>
                  <small>{shops[p.curator_id]?.business_name || p.category}</small>
                  <strong>{p.name}</strong>
                  <span>${Number(p.price).toFixed(2)}</span>
                </Link>
              ))}
            <Link to={showMerch ? '/merch' : '/shop'} className="hx-card hx-card--more">
              <span>See everything</span>
              <ArrowUpRight size={28} />
            </Link>
          </div>
        </section>
      )}

      {/* ── SCRIPTURE ───────────────────────────────────────── */}
      <section className="h26-scripture k-dark">
        <LazyVideo src={faithVid} poster={faithPoster} className="h26-scripture__media" />
        <div className="h26-scripture__scrim" />
        <figure className="k-quote k-center h26-scripture__body">
          <p className="k-eyebrow k-eyebrow--center" style={{ margin: 0 }} data-reveal="fade">Proverbs 31:31</p>
          <blockquote data-scrub>“Give her of the fruit of her hands; and let her own works praise her in the gates.”</blockquote>
        </figure>
      </section>

      {/* ── SHOP BY WORLD: panels that open as you point ────── */}
      <section className="hx-worlds" id="marketplace">
        <div className="hx-worlds__head">
          <p className="k-eyebrow" data-reveal="fade">Inside the marketplace</p>
          <h2 className="k-h2" data-split>Many worlds, <em>one roof</em></h2>
        </div>
        <div className="hx-cats" data-reveal="up">
          {WORLDS.map((t) => (
            <Link key={t.label} to={t.to} className="hx-cat">
              <img src={t.img} alt="" loading="lazy" decoding="async" />
              <span className="hx-cat__word">{t.label}</span>
              <span className="hx-cat__more">
                <em>{t.note}</em>
                <span className="k-btn k-btn--light k-btn--sm">Shop {t.label} <ArrowRight size={16} /></span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* ── MISSION ─────────────────────────────────────────── */}
      <section className="k-section k-section--night k-dark" id="about">
        <div className="k-split k-split--wide-right">
          <div className="k-arch k-arch--ring h26-mission__media" data-reveal="clip">
            <LazyVideo src={missionVid} poster={missionPoster} label="A Proverbs 31 Marketplace market" />
          </div>
          <div className="k-head" style={{ marginBottom: 0 }}>
            <p className="k-eyebrow" data-reveal="fade">Our mission</p>
            <h2 className="k-h2" data-split>A stage as excellent as <em>her work</em></h2>
            <p className="k-lede" data-reveal>
              Proverbs 31 Marketplace honors the modern woman of influence with a premium platform for her gifts.
              Every curator is hand-selected, and every market is built with purposeful elegance.
            </p>
            <FounderNote dark />
            <div className="k-actions" data-reveal>
              <Link to="/about" className="k-btn k-btn--light">Our story <ArrowRight size={18} /></Link>
            </div>
          </div>
        </div>
        <dl className="k-stats hx-stats" data-reveal>
          {STATS.map(([n, l]) => <div key={l}><dt data-count>{n}</dt><dd>{l}</dd></div>)}
        </dl>
      </section>

      {/* ── FEATURED THIS MONTH (CEO pick + Featured plans; hidden when empty) ── */}
      {featured.length > 0 && (
        <section className="k-section">
          <div className="k-head k-head--row">
            <div style={{ display: 'grid', gap: 16 }}>
              <p className="k-eyebrow" style={{ margin: 0 }} data-reveal="fade">Featured this month</p>
              <h2 className="k-h2" data-split>Shops we <em>love</em></h2>
            </div>
            <Link to="/directory" className="k-link" data-reveal>All curators <ArrowRight size={16} /></Link>
          </div>
          <div className="h26-rail" data-reveal-group>
            {featured.map((c) => (
              <Link to={`/${c.slug || c.id}`} className="h26-curator h26-curator--featured" key={c.id}>
                <div className="h26-curator__banner">
                  {c.banner_url && <img src={c.banner_url} alt="" loading="lazy" decoding="async" />}
                  <span className="h26-curator__badge">{c.kind === 'ceo' ? 'CEO Selected' : 'Featured'}</span>
                </div>
                <div className="h26-curator__body">
                  {c.logo_url
                    ? <img className="h26-curator__logo" src={c.logo_url} alt="" loading="lazy" decoding="async" />
                    : <span className="h26-curator__logo h26-curator__logo--blank">{(c.business_name || '?').charAt(0)}</span>}
                  <h3>{c.business_name}</h3>
                  {c.tagline && <p>{c.tagline}</p>}
                  {c.location && <span className="h26-curator__loc"><MapPin size={12} /> {c.location}</span>}
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* ── CURATOR SPOTLIGHT (live; hidden until curators are approved) ── */}
      {curators.length > 0 && (
        <section className="k-section k-section--mist">
          <div className="k-head k-head--row">
            <div style={{ display: 'grid', gap: 16 }}>
              <p className="k-eyebrow" style={{ margin: 0 }} data-reveal="fade">Meet the curators</p>
              <h2 className="k-h2" data-split>The women <em>behind it</em></h2>
            </div>
            <Link to="/directory" className="k-link" data-reveal>View all <ArrowRight size={16} /></Link>
          </div>
          <div className="h26-rail" data-reveal-group>
            {curators.map((c) => (
              <Link to={`/${c.slug || c.id}`} className="h26-curator" key={c.id}>
                <div className="h26-curator__banner">
                  {c.banner_url && <img src={c.banner_url} alt="" loading="lazy" decoding="async" />}
                </div>
                <div className="h26-curator__body">
                  {c.logo_url
                    ? <img className="h26-curator__logo" src={c.logo_url} alt="" loading="lazy" decoding="async" />
                    : <span className="h26-curator__logo h26-curator__logo--blank">{(c.business_name || '?').charAt(0)}</span>}
                  <h3>{c.business_name}</h3>
                  {(c.custom_title || c.tagline) && <p>{c.custom_title || c.tagline}</p>}
                  {c.location && <span className="h26-curator__loc"><MapPin size={12} /> {c.location}</span>}
                </div>
              </Link>
            ))}
            <Link to="/apply" className="h26-curator hx-yours">
              <span className="hx-yours__plus">+</span>
              <h3>Your shop here</h3>
              <p>Open a storefront, free for your first 3 months.</p>
              <span className="k-link">Become a curator <ArrowRight size={16} /></span>
            </Link>
          </div>
        </section>
      )}

      {/* ── MARKET DATES ────────────────────────────────────── */}
      <section className="hx-dates k-dark" id="dates">
        <div className="hx-dates__head">
          <div>
            <p className="k-eyebrow" style={{ margin: '0 0 14px' }} data-reveal="fade">In person</p>
            <h2 className="k-h2" data-split>Market <em>dates</em></h2>
          </div>
          <Link to="/calendar" className="k-link" data-reveal>All dates &amp; RSVP <ArrowRight size={16} /></Link>
        </div>

        <div className="hx-dates__list" data-reveal-group>
          {events.map((ev, i) => (
            <article className={`hx-date ${i === 0 ? 'is-next' : ''}`} key={ev.id}>
              <div className="hx-date__cal">
                {showDate(ev) ? (
                  <>
                    <span className="hx-date__day">{String(parseEventDate(ev.event_date).getDate()).padStart(2, '0')}</span>
                    <span className="hx-date__mon">{monthShort(ev.event_date)} ’{String(parseEventDate(ev.event_date).getFullYear()).slice(2)}</span>
                  </>
                ) : (
                  <>
                    <span className="hx-date__day hx-date__day--soon">{showMonth(ev) ? monthShort(ev.event_date) : 'Soon'}</span>
                    <span className="hx-date__mon">Date coming</span>
                  </>
                )}
              </div>
              <div className="hx-date__info">
                {i === 0 && <span className="hx-date__flag">Up next</span>}
                <h3>{ev.title}</h3>
                <p>{showDate(ev) ? ([ev.start_time, ev.venue].filter(Boolean).join(' · ') || 'Details coming soon') : showMonth(ev) ? `${monthLabel(ev)} · date coming soon` : 'Date coming soon'}</p>
                {i === 0 && ev.address && (
                  <a className="hx-date__addr" href={`https://maps.google.com/?q=${encodeURIComponent(`${ev.venue || ''} ${ev.address}`)}`} target="_blank" rel="noreferrer">
                    <MapPin size={14} /> {ev.address}
                  </a>
                )}
              </div>
              {ev.rsvp_url ? (
                <a href={ev.rsvp_url} target="_blank" rel="noreferrer" className="k-btn k-btn--gold">{ticketLabel(ev.rsvp_url)} <ArrowUpRight size={18} /></a>
              ) : ev.rsvp_enabled !== false ? (
                <Link to="/calendar" className="k-btn k-btn--light">RSVP</Link>
              ) : i < 2 ? (
                <button type="button" onClick={openJoin} className="k-btn k-btn--light">Notify me</button>
              ) : (
                <span className="k-chip k-chip--glass">Incoming</span>
              )}
            </article>
          ))}
          {eventsLoaded && events.length === 0 && (
            <article className="hx-date">
              <div className="hx-date__info">
                <h3>New dates coming soon</h3>
                <p>Subscribe to our newsletter to hear first.</p>
              </div>
              <button type="button" onClick={openJoin} className="k-btn k-btn--light">Notify me</button>
            </article>
          )}
        </div>
      </section>

      {/* ── FAR ABOVE RUBIES: the curator invitation ────────── */}
      <section className="h26-gem hx-invite k-dark">
        <Ornaments variant="gem" />
        <div className="hx-invite__inner">
          <p className="k-eyebrow k-eyebrow--center" data-reveal="fade">Proverbs 31:10</p>
          <blockquote className="hx-invite__verse" data-scrub>“Who can find a virtuous woman? for her price is far above rubies.”</blockquote>
          <p className="k-lede" data-reveal>
            Every curator is chosen like a rare stone: for her craft, her story and her purpose. Bring your gift to a
            stage that treats it as precious.
          </p>
          <ul className="hx-perks" data-reveal-group>
            {PERKS.map(([big, small]) => <li key={big}><strong>{big}</strong><span>{small}</span></li>)}
          </ul>
          <div className="k-actions" data-reveal style={{ justifyContent: 'center' }}>
            <Link to="/apply" className="k-btn k-btn--gold k-btn--lg">Become a curator <ArrowUpRight size={18} /></Link>
            <Link to="/vendors" className="k-btn k-btn--light k-btn--lg">How it works</Link>
          </div>
        </div>
      </section>

      {/* ── PARTNER ─────────────────────────────────────────── */}
      <section className="k-section">
        <div className="k-split k-split--wide-left">
          <div className="k-head" style={{ marginBottom: 0 }}>
            <p className="k-eyebrow" data-reveal="fade">Partnerships</p>
            <h2 className="k-h2" data-split>Elevate your <em>presence</em></h2>
            <p className="k-lede" data-reveal>
              Proverbs 31 Marketplace is more than an event. It is a movement. Partner with us, sponsor a
              market, or work with our team on bespoke brand services.
            </p>
            <div className="k-actions" data-reveal>
              <Link to="/partner" className="k-btn k-btn--plum">Explore partnerships <ArrowRight size={18} /></Link>
              <Link to="/services" className="k-btn k-btn--outline">Services</Link>
            </div>
          </div>
          <div className="k-arch k-arch--ring" data-reveal="clip" style={{ maxWidth: 440, justifySelf: 'center', width: '100%' }}>
            <img src={partnerImg} alt="" loading="lazy" decoding="async" data-parallax="7" style={{ height: '116%', top: '-8%' }} />
          </div>
        </div>
      </section>

      {/* ── THE P31 PODCAST ─────────────────────────────────── */}
      <PodcastFeature />

      {/* ── NEWSLETTER ──────────────────────────────────────── */}
      <section className="k-section k-section--tight" id="newsletter">
        <div className="k-cta k-dark h26-news" data-reveal="scale">
          <p className="k-eyebrow">Stay connected</p>
          <h2 className="k-h2">Stay in the <em>Know</em></h2>
          <p className="k-lede">Subscribe to our newsletter for the latest news, marketplace highlights, upcoming events, and exclusive opportunities for faith-driven women in business and purpose.</p>
          {newsState === 'done' ? (
            <p className="h26-news__done"><Check size={18} /> You’re subscribed. Welcome!</p>
          ) : (
            <form className="h26-news__form" onSubmit={handleNewsletter}>
              <label className="sr-only" htmlFor="h26-name">First name</label>
              <input id="h26-name" className="k-input" required autoComplete="given-name" placeholder="First name"
                value={news.name} onChange={(e) => setNews({ ...news, name: e.target.value })} />
              <label className="sr-only" htmlFor="h26-email">Email address</label>
              <input id="h26-email" className="k-input" required type="email" autoComplete="email" inputMode="email" placeholder="Email address"
                value={news.email} onChange={(e) => setNews({ ...news, email: e.target.value })} />
              <input className="k-trap" tabIndex={-1} autoComplete="off" aria-hidden="true" value={news.trap} onChange={(e) => setNews({ ...news, trap: e.target.value })} />
              <button className="k-btn k-btn--gold" disabled={newsState === 'sending'}>
                {newsState === 'sending' ? 'Joining…' : <>Join <ArrowRight size={18} /></>}
              </button>
              {newsState === 'error' && <p className="k-error" role="alert">Something went wrong — please try again.</p>}
            </form>
          )}
        </div>
      </section>

    </div>
  );
};

export default Home;
