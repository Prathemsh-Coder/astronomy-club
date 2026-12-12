import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft, ArrowRight, CalendarDays, Clock3, MapPin, Megaphone,
  Sparkles, Telescope, Users, ChevronLeft, CheckCircle2, X, RefreshCw
} from 'lucide-react';
import './EventCenter.css';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api').replace(/\/$/, '');

// Clearly labelled demo content keeps the page populated while the club is preparing its live event data.
const DEMO_EVENTS = [
  {
    _id: 'demo-solar-workshop', title: 'Solar Eclipse & Sunspot Workshop', category: 'OBSERVATION WORKSHOP', badge: 'ASTRONOMY WORKSHOP',
    startDate: '2027-01-22T20:00:00+05:30', endDate: '2027-01-22T22:00:00+05:30', venue: 'I²IT Observatory, Hinjawadi',
    imageUrl: 'https://images.unsplash.com/photo-1506307365426-bea591f0501a?auto=format&fit=crop&w=1400&q=85',
    description: 'Explore the dynamic surface of our nearest star. Learn how sunspots form, understand solar activity and discover safe ways to observe the Sun with guided telescope demonstrations.',
    overview: 'A guided evening workshop introducing solar science, sunspot observation and the science behind eclipses. Club members will explain the instruments and observing techniques used by amateur astronomers.',
    activities: ['Introduction to solar activity and sunspots', 'Telescope and solar-filter demonstration', 'Interactive Q&A with club volunteers'], eligibility: 'Open to I²IT students and astronomy enthusiasts. Beginners are welcome.', registrationOpen: true, registrationStatus: 'Registration open'
  },
  {
    _id: 'demo-geminids-campout', title: 'Geminids Meteor Shower Campout', category: 'METEOR SHOWER', badge: 'NIGHT SKY EXPEDITION',
    startDate: '2026-12-13T20:00:00+05:30', endDate: '2026-12-14T05:30:00+05:30', venue: 'I²IT Campus Observation Ground',
    imageUrl: 'https://images.unsplash.com/photo-1484589065579-248aad0d8b13?auto=format&fit=crop&w=1400&q=85',
    description: 'Spend a night under the stars during the Geminids meteor shower. Learn to identify constellations, track meteors and enjoy a guided night-sky observation session.',
    overview: 'An overnight campus stargazing experience built around one of the year’s best-known meteor showers, with guided sky orientation and group observation.',
    activities: ['Constellation identification session', 'Guided meteor watching', 'Night-sky photography tips'], eligibility: 'I²IT students. Participants should follow the club’s campus safety instructions.', registrationOpen: true, registrationStatus: 'Registration open'
  }
];

const DEMO_COMPLETED = [
  {
    _id: 'demo-mahabaleshwar', title: 'Mahabaleshwar Dark Sky Expedition', category: 'DARK SKY EXPEDITION',
    startDate: '2026-11-14T18:00:00+05:30', endDate: '2026-11-15T05:00:00+05:30', venue: 'Mahabaleshwar, Maharashtra',
    imageUrl: 'https://images.unsplash.com/photo-1462331940025-496dfbfc7564?auto=format&fit=crop&w=1000&q=85',
    description: 'A club night away from city lights for deep-sky observation, constellation spotting and astrophotography.'
  }
];

const DEMO_ANNOUNCEMENTS = [
  { _id: 'demo-ann-1', type: 'registration', priority: 'important', title: 'Geminids Campout registration is open', message: 'Registration is open for the 13 December campus observation. Please complete your registration before the event. This is a sample announcement.' },
  { _id: 'demo-ann-2', type: 'general', title: 'Bring your curiosity; equipment will be provided', message: 'The club will arrange shared observation equipment for the listed sessions. Participants may bring binoculars if they have them.' },
  { _id: 'demo-ann-3', type: 'schedule', title: 'Workshop schedule preview', message: 'The Solar Eclipse & Sunspot Workshop is planned for 22 January 2027. Final session details will be confirmed by the club.' }
];

async function getJson(path, signal) {
  const response = await fetch(`${API_BASE}${path}`, { signal });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.message || `Request failed (${response.status})`);
  return payload;
}

function dateParts(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return { day: '—', month: 'TBA', year: '' };
  return { day: date.toLocaleDateString('en-IN', { day: '2-digit' }), month: date.toLocaleDateString('en-IN', { month: 'short' }).toUpperCase(), year: date.getFullYear() };
}
function dateRange(startValue, endValue) {
  const start = new Date(startValue); const end = new Date(endValue);
  if (Number.isNaN(start.getTime())) return 'Date to be announced';
  const d = (v) => v.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
  const t = (v) => v.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
  if (Number.isNaN(end.getTime()) || start.toDateString() === end.toDateString()) return `${d(start)} · ${t(start)}${Number.isNaN(end.getTime()) ? '' : ` – ${t(end)}`}`;
  return `${d(start)}, ${t(start)} – ${d(end)}, ${t(end)}`;
}

function EventRow({ event, completed, onDetails }) {
  const date = dateParts(event.startDate);
  const status = completed ? 'COMPLETED' : (event.registrationOpen === false ? 'REGISTRATION CLOSED' : 'REGISTRATION OPEN');
  return (
    <article className="ec-event-card">
      <div className="ec-card-image">
        <img src={event.imageUrl} alt={event.title} loading="lazy" />
        <span className="ec-card-image-shade" />
        <span className={`ec-status ${completed ? 'completed' : event.registrationOpen === false ? 'closed' : ''}`}>{status}</span>
        <div className="ec-card-date"><strong>{date.day}</strong><span>{date.month}</span><small>{date.year}</small></div>
      </div>
      <div className="ec-card-content">
        <span className="ec-category">{event.badge || event.category || 'ASTRONOMY CLUB EVENT'}</span>
        <h3>{event.title}</h3>
        <div className="ec-meta"><span><CalendarDays size={16}/>{dateRange(event.startDate, event.endDate)}</span><span><MapPin size={16}/>{event.venue || 'Venue to be announced'}</span></div>
        <button className="ec-card-cta" onClick={() => onDetails(event)} type="button">{completed ? 'Explore event' : 'View details'} <ArrowRight size={17}/></button>
      </div>
    </article>
  );
}

function Announcement({ item }) {
  const names = { event: 'EVENT NOTICE', registration: 'REGISTRATION', schedule: 'SCHEDULE UPDATE', venue: 'VENUE UPDATE', cancellation: 'CANCELLATION', general: 'CLUB NOTICE' };
  return <article className={`ec-announcement ${item.priority === 'important' ? 'important' : ''}`}><div className="ec-ann-icon"><Megaphone size={19}/></div><div><div className="ec-event-labels"><span className="ec-category">{names[item.type] || 'CLUB NOTICE'}</span>{item.priority === 'important' && <span className="ec-important">IMPORTANT</span>}</div><h3>{item.title}</h3><p>{item.message}</p>{item.linkedEvent?.title && <small>Related event: {item.linkedEvent.title}</small>}</div></article>;
}


function EventDetails({ event, onBack }) {
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    college: '',
  });
  const [notice, setNotice] = useState('');
  const [sending, setSending] = useState(false);
  const [showPoster, setShowPoster] = useState(false);

  const eventHasEnded =
    event.registrationOpen === false ||
    new Date(event.endDate || event.startDate).getTime() < Date.now();

  const submit = async (e) => {
    e.preventDefault();
    setSending(true);
    setNotice('');

    try {
      const response = await fetch(`${API_BASE}/registrations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, eventId: event._id }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.message || 'Registration endpoint is not available yet.'
        );
      }

      setNotice(data.message || 'Registration submitted successfully.');
      setForm({ name: '', email: '', phone: '', college: '' });
    } catch (error) {
      setNotice(
        `${error.message} This is demo event content; live registration will be connected after the registration API is configured.`
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="ec-detail-view">
      <button className="ec-back-link" onClick={onBack} type="button">
        <ChevronLeft size={17} /> Back to all events
      </button>

      {/* Event poster hero */}
      <div className="ec-detail-hero">
        {event.imageUrl && (
          <button
            type="button"
            className="ec-poster-open"
            onClick={() => setShowPoster(true)}
            aria-label="View full event poster"
          >
            <img
              src={event.imageUrl}
              alt={`${event.title} poster`}
            />
            <span className="ec-poster-hint">
              CLICK TO VIEW FULL POSTER
            </span>
          </button>
        )}

        <div className="ec-detail-hero-shade" />

        <div className="ec-detail-hero-title">
          <span className="ec-category">
            {event.category || 'ASTRONOMY CLUB EVENT'}
          </span>

          <h1>{event.title}</h1>

          <p>
            <CalendarDays size={16} />
            {dateRange(event.startDate, event.endDate)}
          </p>

          <p>
            <MapPin size={16} />
            {event.venue}
          </p>
        </div>
      </div>

      {/* Full-size poster popup */}
      {showPoster && event.imageUrl && (
        <div
          className="ec-poster-modal"
          onClick={() => setShowPoster(false)}
          role="presentation"
        >
          <button
            type="button"
            className="ec-poster-close"
            onClick={() => setShowPoster(false)}
            aria-label="Close poster"
          >
            <X size={26} />
          </button>

          <img
            src={event.imageUrl}
            alt={`${event.title} full poster`}
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}

     {/* Event information and registration */}
<div className="ec-detail-columns">
  <div className="ec-detail-main">
    <span className="ec-kicker">ABOUT THE EVENT</span>
    <h2>Discover more. Look closer.</h2>
    <p className="ec-event-description">
  {event.overview || event.description}
</p>
  </div>

  <aside className="ec-register-panel">
    <span className="ec-kicker">JOIN THE EXPERIENCE</span>
    <h2>Event registration</h2>

    <div className="ec-register-fact">
      <CalendarDays size={17} />
      <span>{dateRange(event.startDate, event.endDate)}</span>
    </div>

          <div className="ec-register-fact">
            <MapPin size={17} />
            <span>{event.venue}</span>
          </div>

          <div className="ec-register-fact">
            <Users size={17} />
            <span>
              {event.eligibility || 'Open to astronomy enthusiasts'}
            </span>
          </div>

          <div className="ec-open-label">
            <CheckCircle2 size={16} />
            {event.registrationStatus || 'Registration open'}
          </div>

          {eventHasEnded ? (
            <p className="ec-registration-closed">
              This event has concluded. Registration is closed.
            </p>
          ) : (
            <form className="ec-register-form" onSubmit={submit}>
              <label>
                Full name
                <input
                  required
                  value={form.name}
                  onChange={(e) =>
                    setForm({ ...form, name: e.target.value })
                  }
                  placeholder="Your name"
                />
              </label>

              <label>
                Email address
                <input
                  required
                  type="email"
                  value={form.email}
                  onChange={(e) =>
                    setForm({ ...form, email: e.target.value })
                  }
                  placeholder="you@example.com"
                />
              </label>

              <label>
                Phone number
                <input
                  required
                  value={form.phone}
                  onChange={(e) =>
                    setForm({ ...form, phone: e.target.value })
                  }
                  placeholder="Mobile number"
                />
              </label>

              <label>
                College / organisation
                <input
                  value={form.college}
                  onChange={(e) =>
                    setForm({ ...form, college: e.target.value })
                  }
                  placeholder="Optional"
                />
              </label>

              <button
                className="ec-primary-button"
                disabled={sending}
                type="submit"
              >
                {sending ? 'Submitting…' : 'Register interest'}
                <ArrowRight size={16} />
              </button>

              {notice && (
                <p className="ec-form-notice" role="status">
                  {notice}
                </p>
              )}
            </form>
          )}

          <small className="ec-demo-note">
            Demo event content. Registration submission requires the live
            registration API.
          </small>
        </aside>
      </div>
    </section>
  );
}


export default function EventCenter({ onClose }) {
  const [activeTab, setActiveTab] = useState('upcoming');
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [events, setEvents] = useState({ upcoming: [], completed: [] });
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [apiNote, setApiNote] = useState('');
  const carouselRef = useRef(null);
  const moveCarousel = (direction) => carouselRef.current?.scrollBy({ left: direction * Math.max(320, carouselRef.current.clientWidth * 0.72), behavior: 'smooth' });

  const load = useCallback(async (signal) => {
    setLoading(true);
    const results = await Promise.allSettled([getJson('/events/upcoming', signal), getJson('/events/completed', signal), getJson('/announcements', signal)]);
    if (signal.aborted) return;
    const liveUpcoming = results[0].status === 'fulfilled' ? (results[0].value.events || []) : [];
    const liveCompleted = results[1].status === 'fulfilled' ? (results[1].value.events || []) : [];
    const liveAnnouncements = results[2].status === 'fulfilled' ? (results[2].value.announcements || []) : [];
    setEvents({ upcoming: liveUpcoming.length ? liveUpcoming : DEMO_EVENTS, completed: liveCompleted.length ? liveCompleted : DEMO_COMPLETED });
    setAnnouncements(liveAnnouncements.length ? liveAnnouncements : DEMO_ANNOUNCEMENTS);
   // setApiNote(results.some((r) => r.status === 'rejected') || (!liveUpcoming.length && !liveCompleted.length && !liveAnnouncements.length) ? 'Showing illustrative sample content while live club updates are unavailable.' : (!liveUpcoming.length || !liveCompleted.length || !liveAnnouncements.length) ? 'Sample items are shown where live content has not been published yet.' : '');
    setLoading(false);
  }, []);

  useEffect(() => { const controller = new AbortController(); load(controller.signal); return () => controller.abort(); }, [load, refreshKey]);

  const visibleEvents = useMemo(() => events[activeTab], [events, activeTab]);
  const openDetails = (event) => { setSelectedEvent(event); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const closeDetails = () => { setSelectedEvent(null); window.scrollTo({ top: 0, behavior: 'smooth' }); };

  return <main className="event-center-overlay" role="dialog" aria-modal="true" aria-labelledby="event-center-title">
    <div className="ec-starfield" aria-hidden="true"/>
    <div className="event-center-shell">
      <header className="ec-topbar"><button className="ec-return" type="button" onClick={onClose}><ArrowLeft size={16}/> RETURN TO ORBIT</button><div className="ec-brand"><Telescope size={18}/> I²IT ASTRONOMY CLUB</div></header>
      {selectedEvent ? <EventDetails event={selectedEvent} onBack={closeDetails}/> : <>
        <section className="ec-hero"><div className="ec-hero-orbit" aria-hidden="true"><span/><i/></div><div className="ec-hero-content"><div className="ec-eyebrow"><Sparkles size={14}/> THE CLUB CALENDAR</div><h1 id="event-center-title">Upcoming Events <span>& Stargazing Nights</span></h1><p>Find your next moment under the stars. Join observations, workshops and expeditions led by the I²IT Astronomy Club.</p><div className="ec-hero-foot"><span><Telescope size={15}/> OBSERVE</span><b/><span>LEARN</span><b/><span>EXPLORE</span></div></div><div className="ec-star-divider"/></section>
        {apiNote && <div className="ec-demo-banner"><Sparkles size={15}/><span>{apiNote}</span><button type="button" onClick={()=>setRefreshKey(v=>v+1)} aria-label="Refresh live events"><RefreshCw size={15}/></button></div>}
        <section className="ec-section ec-upcoming" aria-labelledby="ec-upcoming-title"><div className="ec-section-head"><div><span className="ec-kicker">OBSERVATIONS · WORKSHOPS · EXPEDITIONS</span><h2 id="ec-upcoming-title">Upcoming events</h2><p>Make room for a little wonder.</p></div><div className="ec-tabs" role="tablist" aria-label="Event category"><button role="tab" aria-selected={activeTab==='upcoming'} className={activeTab==='upcoming'?'active':''} onClick={()=>setActiveTab('upcoming')}>Upcoming <span>02</span></button><button role="tab" aria-selected={activeTab==='completed'} className={activeTab==='completed'?'active':''} onClick={()=>setActiveTab('completed')}>Completed</button></div></div>
          {loading ? <div className="ec-loading"><span/> Loading the club calendar…</div> : visibleEvents.length ? <><div className="ec-carousel-controls"><span>{String(visibleEvents.length).padStart(2,'0')} EVENTS</span><div><button type="button" onClick={()=>moveCarousel(-1)} aria-label="Previous events"><ArrowLeft size={18}/></button><button type="button" onClick={()=>moveCarousel(1)} aria-label="Next events"><ArrowRight size={18}/></button></div></div><div className="ec-event-carousel" ref={carouselRef}>{visibleEvents.map(event=><EventRow key={event._id} event={event} completed={activeTab==='completed'} onDetails={openDetails}/>)}</div></> : <div className="ec-loading">No events are listed here yet.</div>}
        </section>
        <section className="ec-section ec-recent"><div className="ec-section-head"><div><span className="ec-kicker">MEMORIES UNDER THE STARS</span><h2>Recent / completed events</h2><p>A look back at moments worth remembering.</p></div><button className="ec-view-all" onClick={()=>{setActiveTab('completed');document.getElementById('ec-upcoming-title')?.scrollIntoView({behavior:'smooth'});}} type="button">View all <ArrowRight size={15}/></button></div><div className="ec-completed-grid">{DEMO_COMPLETED.map(event=><button className="ec-completed-card" key={event._id} onClick={()=>openDetails(event)} type="button"><img src={event.imageUrl} alt="" loading="lazy"/><span className="ec-completed-shade"/><span className="ec-completed-copy"><small>COMPLETED · {dateParts(event.startDate).month} {dateParts(event.startDate).year}</small><strong>{event.title}</strong><em>{event.venue}</em></span></button>)}</div></section>
        <section className="ec-section ec-announcements"><div className="ec-section-head"><div><span className="ec-kicker">LATEST FROM THE CLUB</span><h2>Announcements</h2><p>Important updates for our astronomy community.</p></div><div className="ec-live"><i/> CLUB UPDATES</div></div><div className="ec-announcement-list">{announcements.map(item=><Announcement key={item._id} item={item}/>)}</div></section>
        <footer className="ec-footer"><div className="ec-footer-mark"><Telescope size={19}/><span>I²IT ASTRONOMY CLUB</span></div><p>KEEP LOOKING UP.</p><button type="button" onClick={onClose}>RETURN TO ORBIT <ArrowRight size={14}/></button></footer>
      </>}
    </div>
  </main>;
}
