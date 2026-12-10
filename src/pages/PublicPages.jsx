import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, Building2, CalendarDays, Check, ChevronLeft, ChevronRight, Expand, Eye, EyeOff, MapPin, Search, Wifi, Plus, BedDouble, ShieldCheck, Sparkles, Phone, Mail, Heart } from "lucide-react";
import { api, queryString } from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";
import HotelCard, { hotelCover } from "../components/HotelCard.jsx";
import { Alert, EmptyState, ErrorMessage, formatDate, formatMoney, Loading, Modal, PageTitle, Pagination, Stars, StatusBadge } from "../components/Shared.jsx";

const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

export function HomePage() {
  const { user } = useAuth();
  const [hotels, setHotels] = useState([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [filters, setFilters] = useState({ search: "", city: "" });
  const [formFilters, setFormFilters] = useState(filters);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const homeNote = user?.role === "CUSTOMER"
    ? {
        eyebrow: "YOUR TRIPS, ALL IN ONE PLACE",
        title: "Your next getaway starts here.",
        description: "Pick up where you left off, check reservations, and keep your trip details close at hand.",
        action: "View my trips",
        to: "/my-bookings",
        icon: CalendarDays,
      }
    : user?.role === "MANAGER"
      ? {
          eyebrow: "YOUR HOSPITALITY DESK",
          title: "Your properties, at a glance.",
          description: "Stay on top of guest bookings, room availability, and your property details.",
          action: "Open your dashboard",
          to: "/dashboard",
          icon: Building2,
        }
      : user?.role === "ADMIN"
        ? {
            eyebrow: "STAYORA OVERVIEW",
            title: "A clearer view of every stay.",
            description: "Review platform activity, reservations, properties, and account access.",
            action: "Open administration",
            to: "/dashboard",
            icon: ShieldCheck,
          }
        : {
            eyebrow: "A BETTER WAY TO GET AWAY",
            title: "Find a stay worth looking forward to.",
            description: "Explore thoughtfully chosen stays, book with confidence, and keep every trip detail right at your fingertips.",
            action: "Create an account",
            to: "/auth?mode=register",
            icon: ShieldCheck,
          };
  const HomeNoteIcon = homeNote.icon;

  useEffect(() => {
    let active = true;
    setLoading(true);
    api(`/hotels${queryString({ page, limit: 9, ...filters })}`)
      .then((result) => {
        if (!active) return;
        const data = result?.data || {};
        setHotels(data.hotels || []);
        setPages(data.totalPages || 1);
      })
      .catch((requestError) => active && setError(requestError.message))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [page, filters]);

  function submitSearch(event) {
    event.preventDefault();
    setPage(1);
    setFilters({ search: formFilters.search.trim(), city: formFilters.city.trim() });
  }

  return (
    <>
      <section className="home-hero">
        <div className="hero-shape hero-shape-one" /><div className="hero-shape hero-shape-two" />
        <div className="hero-copy">
          <span className="eyebrow eyebrow-light"><Sparkles size={14} /> YOUR NEXT GOOD STORY STARTS HERE</span>
          <h1>Stay somewhere<br /><em>worth remembering.</em></h1>
          <p>Thoughtful places, warm welcomes, and a little more room to be wherever you are.</p>
        </div>
        <form className="search-panel" onSubmit={submitSearch}>
          <label className="search-field"><MapPin size={19} /><span><small>DESTINATION</small><input placeholder="City or destination" value={formFilters.city} onChange={(event) => setFormFilters({ ...formFilters, city: event.target.value })} /></span></label>
          <label className="search-field search-field-wide"><Search size={19} /><span><small>FIND YOUR STAY</small><input placeholder="Hotel name or keyword" value={formFilters.search} onChange={(event) => setFormFilters({ ...formFilters, search: event.target.value })} /></span></label>
          <button className="button button-dark search-button" type="submit"><Search size={17} /> Find a stay</button>
        </form>
        <div className="hero-trust"><div className="trust-avatars"><span>O</span><span>A</span><span>M</span></div><span>Find a place that feels like yours.</span><span className="trust-divider" /><span>Real stays, real reviews</span></div>
      </section>

      <section className="section-block" id="stays">
        <div className="section-heading">
          <div><span className="eyebrow">A GOOD PLACE TO BEGIN</span><h2>Stays with a little soul.</h2><p className="muted">Find the right kind of away, wherever you’re headed.</p></div>
          <span className="listing-count">{hotels.length} {hotels.length === 1 ? "stay" : "stays"} to explore</span>
        </div>
        {error && <Alert>{error}</Alert>}
        {loading ? <Loading label="Finding lovely places..." /> : hotels.length ? <>
          <div className="hotel-grid">{hotels.map((hotel, index) => <HotelCard key={hotel.id} hotel={hotel} index={index} />)}</div>
          <Pagination page={page} pages={pages} onChange={setPage} />
        </> : <EmptyState title="No stays found just yet">Try a different city or search term.</EmptyState>}
      </section>
      <section className="home-note"><div className="note-icon"><HomeNoteIcon size={22} /></div><div className="home-note-copy"><span className="eyebrow">{homeNote.eyebrow}</span><h3>{homeNote.title}</h3><p>{homeNote.description}</p></div><Link to={homeNote.to} className="text-link">{homeNote.action} <ArrowRight size={16} /></Link></section>
      <section className="home-story">
        <div className="home-story-image"><img src="/hotel.jpg" alt="Hotel lobby with warm wood accents and lounge seating" loading="lazy" /></div>
        <div className="home-story-content">
          <span className="eyebrow eyebrow-light"><Sparkles size={14} /> STAYS THAT FEEL LIKE YOURS</span>
          <h2>It’s not just<br />where you <em>sleep.</em></h2>
          <p>Find a place that sets the tone for your trip, with the thoughtful details and clear booking experience that let you enjoy every moment.</p>
          <div className="home-story-points">
            <div className="home-story-point"><span className="home-story-icon"><ShieldCheck size={18} /></span><span><strong>Book with confidence</strong><small>Clear details, no surprises.</small></span></div>
            <div className="home-story-point"><span className="home-story-icon"><Heart size={18} /></span><span><strong>Stay somewhere special</strong><small>Places with character and care.</small></span></div>
          </div>
          <a className="button home-story-button" href="#stays">Find your stay <ArrowRight size={16} /></a>
        </div>
      </section>
      <section className="home-closing">
        <span className="home-closing-mark"><Sparkles size={19} /></span>
        <span className="eyebrow">YOUR NEXT CHAPTER STARTS HERE</span>
        <h2>Go somewhere<br /><em>that feels like you.</em></h2>
        <a className="button button-dark" href="#stays">Explore all stays <ArrowRight size={16} /></a>
      </section>
    </>
  );
}

function BookingDialog({ hotel, room, onClose }) {
  const { user, token } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ checkIn: "", checkOut: "", guests: 1, paymentMethod: "CARD" });
  const [quote, setQuote] = useState(null);
  const [loadingQuote, setLoadingQuote] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [roomDetails, setRoomDetails] = useState(room);
  const minCheckout = form.checkIn
    ? new Date(Date.parse(`${form.checkIn}T00:00:00Z`) + 86400000).toISOString().slice(0, 10)
    : tomorrow;

  useEffect(() => {
    let active = true;
    api(`/hotels/${hotel.id}/rooms/${room.id}`)
      .then((result) => active && setRoomDetails(result?.data?.room || room))
      .catch((requestError) => active && setError(requestError.message));
    return () => { active = false; };
  }, [hotel.id, room]);

  async function checkPrice(event) {
    event.preventDefault();
    setError("");
    setQuote(null);
    setLoadingQuote(true);
    try {
      const body = { roomId: room.id, checkIn: new Date(`${form.checkIn}T00:00:00`).toISOString(), checkOut: new Date(`${form.checkOut}T00:00:00`).toISOString(), guests: Number(form.guests) };
      await api("/bookings/check-availability", { method: "POST", body });
      const result = await api("/bookings/calculate-price", { method: "POST", body });
      setQuote({ ...result?.data, body });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoadingQuote(false);
    }
  }

  async function reserveAndPay() {
    if (!user || !token) return;
    setSaving(true);
    setError("");
    try {
      const bookingResult = await api("/bookings", { method: "POST", token, body: quote.body });
      const booking = bookingResult?.data;
      if (!booking?.id) throw new Error("The booking was created without an ID. Check your bookings before continuing.");
      const paymentResult = await api("/payments", { method: "POST", token, body: { bookingId: booking.id, paymentMethod: form.paymentMethod } });
      const payment = paymentResult?.data?.payment;
      const authorizationUrl = paymentResult?.data?.authorizationUrl;
      if (!payment?.id || !authorizationUrl) throw new Error("Booking created, but checkout could not be opened. You can retry from My bookings.");
      sessionStorage.setItem("stayora_pending_payment", payment.id);
      window.location.assign(authorizationUrl);
    } catch (requestError) {
      setError(requestError.message);
      setSaving(false);
    }
  }

  const canCheck = Boolean(form.checkIn && form.checkOut && Number(form.guests) > 0 && Number(form.guests) <= Number(roomDetails.capacity));
  return <Modal title={`Book ${room.roomType}`} onClose={onClose}>
    {!user ? <div className="login-prompt"><div className="prompt-icon"><BedDouble /></div><h3>Make it yours.</h3><p className="muted">Sign in to reserve this room and keep your trip details together.</p><Link className="button button-dark button-full" to={`/auth?next=${encodeURIComponent(`/hotels/${hotel.id}`)}`} onClick={onClose}>Log in or create an account</Link></div> : <>
      <div className="booking-room-summary"><div className="room-icon"><BedDouble size={20} /></div><div><strong>{hotel.name}</strong><span>Room {roomDetails.roomNumber} · {roomDetails.roomType} · Up to {roomDetails.capacity} guests</span></div><strong className="booking-price">{formatMoney(roomDetails.pricePerNight)}<small> / night</small></strong></div>
      <form className="form-stack" onSubmit={checkPrice}>
        <div className="form-grid">
          <label className="field"><span>Check in</span><input type="date" min={tomorrow} required value={form.checkIn} onChange={(event) => setForm({ ...form, checkIn: event.target.value })} /></label>
          <label className="field"><span>Check out</span><input type="date" min={minCheckout} required value={form.checkOut} onChange={(event) => setForm({ ...form, checkOut: event.target.value })} /></label>
        </div>
        <label className="field"><span>Guests</span><select value={form.guests} onChange={(event) => setForm({ ...form, guests: event.target.value })}>{Array.from({ length: Math.max(1, Number(roomDetails.capacity) || 1) }, (_, index) => <option key={index} value={index + 1}>{index + 1} {index === 0 ? "guest" : "guests"}</option>)}</select></label>
        <ErrorMessage error={error} />
        {quote && <div className="quote-card"><div><span>{quote.nights} {quote.nights === 1 ? "night" : "nights"} · {quote.guests} guests</span><strong>{formatMoney(quote.totalAmount, quote.currency)}</strong></div><small>Includes your full room total. Payment is securely processed by Paystack.</small></div>}
        {quote ? <div className="checkout-actions"><label className="field"><span>Payment method</span><select value={form.paymentMethod} onChange={(event) => setForm({ ...form, paymentMethod: event.target.value })}><option value="CARD">Card</option><option value="BANK_TRANSFER">Bank transfer</option></select></label><button className="button button-dark button-full" type="button" disabled={saving} onClick={reserveAndPay}>{saving ? "Preparing checkout..." : "Reserve & continue to payment"}</button></div> : <button className="button button-dark button-full" type="submit" disabled={!canCheck || loadingQuote}>{loadingQuote ? "Checking availability..." : "Check availability & price"}</button>}
      </form>
    </>}
  </Modal>;
}

export function HotelDetailsPage() {
  const { hotelId } = useParams();
  const [hotel, setHotel] = useState(null);
  const [reviews, setReviews] = useState(null);
  const [stats, setStats] = useState(null);
  const [reviewsError, setReviewsError] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [viewingImage, setViewingImage] = useState(null);
  const [selectedReview, setSelectedReview] = useState(null);
  const [activeImage, setActiveImage] = useState(0);
  const mobileGalleryRef = useRef(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setActiveImage(0);
    Promise.all([
      api(`/hotels/${hotelId}`),
      api(`/reviews/hotels/${hotelId}?page=1&limit=6`).then((result) => ({ result })).catch((requestError) => ({ error: requestError })),
      api(`/reviews/hotels/${hotelId}/stats`).then((result) => ({ result })).catch((requestError) => ({ error: requestError })),
    ]).then(([hotelResult, reviewResponse, statsResponse]) => {
      if (!active) return;
      setHotel(hotelResult?.data?.hotel || null);
      setReviews(reviewResponse.result?.data || null);
      setStats(statsResponse.result?.data?.stats || null);
      setReviewsError([reviewResponse.error, statsResponse.error].filter(Boolean).map((item) => item.message).join(" "));
    }).catch((requestError) => active && setError(requestError.message))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [hotelId]);

  const images = useMemo(() => hotel?.images?.length ? hotel.images : [hotelCover(hotel)], [hotel]);
  const rooms = (hotel?.rooms || []).filter((room) => room.status === "AVAILABLE");
  const contactPhone = hotel?.contactPhone?.trim();
  const contactEmail = hotel?.contactEmail?.trim();
  const phoneHref = contactPhone?.replace(/[^\d+]/g, "");
  const totalReviews = Number(stats?.totalReviews || 0);
  const averageRating = Number(stats?.averageRating || 0);
  const hasGuestReviews = totalReviews > 0 && Number.isFinite(averageRating);

  function moveGalleryImage(offset) {
    const gallery = mobileGalleryRef.current;
    if (!gallery) return;
    const nextImage = Math.max(0, Math.min(images.length - 1, activeImage + offset));
    gallery.scrollTo({ left: nextImage * gallery.clientWidth, behavior: "smooth" });
  }

  function updateActiveImage(event) {
    const gallery = event.currentTarget;
    if (!gallery.clientWidth) return;
    const nextImage = Math.round(gallery.scrollLeft / gallery.clientWidth);
    setActiveImage((currentImage) => currentImage === nextImage ? currentImage : nextImage);
  }

  if (loading) return <Loading label="Opening this stay..." />;
  if (error || !hotel) return <div className="page-container"><Alert>{error || "This stay could not be found."}</Alert><Link className="text-link" to="/"><ArrowLeft size={16} /> Back to stays</Link></div>;

  return <div className="page-container detail-page">
    <Link className="back-link" to="/"><ArrowLeft size={16} /> All stays</Link>
    <div className="detail-heading"><div><span className="eyebrow">{hotel.starRating || 3} STAR STAY · {hotel.country}</span><h1>{hotel.name}</h1><p className="detail-location"><MapPin size={16} />{[hotel.address, hotel.city, hotel.state, hotel.country].filter(Boolean).join(", ")}</p></div><div className="detail-rating">{hasGuestReviews ? <><strong>{averageRating.toFixed(1)}</strong><Stars rating={averageRating} /><span>{totalReviews} reviews</span></> : <><strong>—</strong><span>No guest reviews yet</span></>}</div></div>
    <div className="gallery">
      <div className="gallery-main">
        <button className="gallery-image-button" type="button" aria-label={`Enlarge ${hotel.name} photo`} onClick={() => setViewingImage({ src: images[activeImage] || hotelCover(hotel), alt: `${hotel.name} photo` })}>
          <img className="gallery-desktop-image" src={images[activeImage] || hotelCover(hotel)} alt="" />
        </button>
        <div className="gallery-mobile-track" ref={mobileGalleryRef} role="region" aria-label={`${hotel.name} photos`} tabIndex={0} onScroll={updateActiveImage}>
          {images.map((image, index) => <button className="gallery-mobile-slide" type="button" key={`${image}-${index}`} aria-label={`Enlarge ${hotel.name} view ${index + 1}`} onClick={() => setViewingImage({ src: image, alt: `${hotel.name} view ${index + 1}` })}><img src={image} alt="" /></button>)}
        </div>
        {images.length > 1 && <div className="gallery-mobile-controls">
          <button type="button" aria-label="Previous hotel image" disabled={activeImage === 0} onClick={() => moveGalleryImage(-1)}><ChevronLeft size={18} /></button>
          <span aria-live="polite" aria-label={`Image ${activeImage + 1} of ${images.length}`}>{activeImage + 1} / {images.length}</span>
          <button type="button" aria-label="Next hotel image" disabled={activeImage >= images.length - 1} onClick={() => moveGalleryImage(1)}><ChevronRight size={18} /></button>
        </div>}
      </div>
      <div className="gallery-thumbs">{[0, 1, 2, 3].map((index) => <button key={index} className={`gallery-thumb ${index === activeImage ? "gallery-thumb-active" : ""}`} onClick={() => setActiveImage(index)}><img src={images[index] || hotelCover(hotel, index)} alt={`${hotel.name} view ${index + 1}`} /></button>)}</div>
    </div>
    <div className="detail-columns">
      <section className="detail-main-column">
        <div className="detail-copy"><span className="eyebrow">A LITTLE ABOUT THE PLACE</span><h2>Make yourself at home.</h2><p>{hotel.description || "A considered stay, made for slowing down and settling in."}</p>{hotel.amenities?.length > 0 && <div className="amenity-list">{hotel.amenities.map((amenity) => <span className="amenity-chip" key={amenity}><Check size={14} />{amenity}</span>)}</div>}</div>
        <div className="rooms-section"><div className="section-heading section-heading-compact"><div><span className="eyebrow">FIND YOUR FIT</span><h2>Rooms & suites</h2></div><span className="listing-count">{rooms.length} available</span></div>
          {rooms.length ? <div className="room-list">{rooms.map((room) => <article className="room-card" key={room.id}>
            <div className="room-card-image">{room.images?.[0] ? <button className="room-card-image-button" type="button" aria-label={`Enlarge ${room.roomType} room photo`} onClick={() => setViewingImage({ src: room.images[0], alt: `${hotel.name} ${room.roomType} room` })}><img src={room.images[0]} alt="" /><span className="room-image-expand"><Expand size={16} /></span></button> : <div className="room-image-placeholder"><BedDouble size={25} /></div>}</div>
            <div className="room-card-info"><div className="room-card-top"><div><span className="eyebrow">ROOM {room.roomNumber}</span><h3>{room.roomType}</h3></div><StatusBadge status={room.status} /></div><p>{room.description || `${room.capacity} guest${room.capacity === 1 ? "" : "s"} · ${room.amenities?.slice(0, 3).join(" · ") || "A comfortable stay"}`}</p><div className="room-card-bottom"><strong>{formatMoney(room.pricePerNight)} <small>/ night</small></strong><button className="button button-dark button-small" onClick={() => setSelectedRoom(room)}>Choose room <ArrowRight size={15} /></button></div></div>
          </article>)}</div> : <EmptyState title="No rooms currently available">Check back later for availability at this stay.</EmptyState>}
        </div>
        <section className="reviews-section"><div className="section-heading section-heading-compact"><div><span className="eyebrow">GUEST NOTES</span><h2>What guests say</h2></div><div className="reviews-score">{hasGuestReviews ? <><strong>{averageRating.toFixed(1)}</strong><Stars rating={averageRating} /><span>{totalReviews} reviews</span></> : <><strong>—</strong><span>No guest reviews yet</span></>}</div></div>
          {reviewsError && <Alert>{`Guest reviews could not be fully loaded. ${reviewsError}`}</Alert>}
          {reviews?.reviews?.length ? <div className="review-grid">{reviews.reviews.map((review) => <button className="review-card review-card-button" key={review.id} onClick={() => setSelectedReview(review.id)} aria-label={`Read review by ${review.user?.firstName || "guest"}`}><Stars rating={review.rating} /><p>{review.comment || "A lovely stay."}</p><div><span className="avatar avatar-small">{review.user?.firstName?.[0]}{review.user?.lastName?.[0]}</span><span><strong>{review.user?.firstName} {review.user?.lastName}</strong><small>{formatDate(review.createdAt)}</small></span></div></button>)}</div> : !reviewsError && <p className="muted">No reviews yet. Be the first to share your experience.</p>}
        </section>
      </section>
      <aside className="detail-aside"><div className="aside-note"><div className="aside-note-icon"><Wifi size={19} /></div><strong>Easy, considered stays</strong><p>Choose your room, check your dates, and book with confidence.</p></div>{contactPhone && <div className="aside-detail-row"><span><Phone size={13} /> Phone</span><strong><a href={`tel:${phoneHref}`}>{contactPhone}</a></strong></div>}{contactEmail && <div className="aside-detail-row"><span><Mail size={13} /> Email</span><strong><a href={`mailto:${contactEmail}`}>{contactEmail}</a></strong></div>}{!contactPhone && !contactEmail && <div className="aside-detail-row"><span>Contact</span><strong>Available on request</strong></div>}<div className="aside-detail-row"><span>Location</span><strong>{[hotel.city, hotel.country].filter(Boolean).join(", ")}</strong></div><div className="aside-security"><ShieldCheck size={17} /><span>Secure online payments</span></div></aside>
    </div>
    {selectedRoom && <BookingDialog hotel={hotel} room={selectedRoom} onClose={() => setSelectedRoom(null)} />}
    {selectedReview && <ReviewDetailsDialog reviewId={selectedReview} onClose={() => setSelectedReview(null)} />}
    {viewingImage && <Modal title="Photo preview" onClose={() => setViewingImage(null)} wide><img className="photo-preview" src={viewingImage.src} alt={viewingImage.alt} /></Modal>}
  </div>;
}

function ReviewDetailsDialog({ reviewId, onClose }) {
  const [review, setReview] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    api(`/reviews/${reviewId}`).then((result) => active && setReview(result?.data?.review || null))
      .catch((requestError) => active && setError(requestError.message));
    return () => { active = false; };
  }, [reviewId]);
  return <Modal title="A guest's note" onClose={onClose}>
    {error ? <Alert>{error}</Alert> : !review ? <Loading label="Loading review..." /> : <div className="review-detail"><Stars rating={review.rating} size={17} /><p>{review.comment || "A lovely stay."}</p><div className="review-detail-person"><span className="avatar">{review.user?.firstName?.[0]}{review.user?.lastName?.[0]}</span><span><strong>{review.user?.firstName} {review.user?.lastName}</strong><small>{formatDate(review.createdAt)} · {review.hotel?.name}</small></span></div>{review.booking && <div className="review-booking-note"><span>Stay dates</span><strong>{formatDate(review.booking.checkIn)} — {formatDate(review.booking.checkOut)}</strong></div>}</div>}
  </Modal>;
}

export function AuthPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { signIn, user } = useAuth();
  const [mode, setMode] = useState(searchParams.get("mode") === "register" ? "register" : "login");
  const [form, setForm] = useState({ firstName: "", lastName: "", email: "", password: "", phone: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => { if (user) navigate(searchParams.get("next") || "/dashboard", { replace: true }); }, [user, navigate, searchParams]);
  useEffect(() => { setMode(searchParams.get("mode") === "register" ? "register" : "login"); }, [searchParams]);

  async function submit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);
    try {
      if (mode === "register") {
        await api("/auth/register", { method: "POST", body: { firstName: form.firstName, lastName: form.lastName, email: form.email, password: form.password, phone: form.phone || undefined } });
        setSuccess("Your account is ready. Sign in to start planning your stay.");
        setMode("login");
        setForm((current) => ({ ...current, password: "" }));
      } else {
        await signIn({ email: form.email, password: form.password });
        navigate(searchParams.get("next") || "/dashboard", { replace: true });
      }
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  return <div className="auth-page">
    <div className="auth-visual"><div className="auth-visual-image" /><div className="auth-visual-content"><span className="eyebrow eyebrow-light">A DIFFERENT KIND OF GETAWAY</span><h2>More than a place<br />to sleep.</h2><p>Stay somewhere that makes the whole trip feel a little more like you.</p><div className="auth-quote"><Stars rating={5} /><p>“A lovely stay from the first hello to the last goodbye.”</p><small>— A happy guest</small></div></div></div>
    <div className="auth-form-side"><Link className="back-link auth-back" to="/"><ArrowLeft size={16} /> Back to exploring</Link><div className="auth-form-wrap">
      <span className="eyebrow">{mode === "login" ? "WELCOME BACK" : "YOUR NEXT STAY AWAITS"}</span><h1>{mode === "login" ? "Come on in." : "Let's get you settled."}</h1><p className="muted">{mode === "login" ? "Sign in to pick up where you left off." : "Create an account and find your kind of away."}</p>
      {success && <Alert tone="success">{success}</Alert>}{error && <Alert>{error}</Alert>}
      <form className="form-stack auth-form" onSubmit={submit}>
        {mode === "register" && <div className="form-grid"><label className="field"><span>First name</span><input autoComplete="given-name" minLength={2} required value={form.firstName} onChange={(event) => setForm({ ...form, firstName: event.target.value })} placeholder="Jamie" /></label><label className="field"><span>Last name</span><input autoComplete="family-name" minLength={2} required value={form.lastName} onChange={(event) => setForm({ ...form, lastName: event.target.value })} placeholder="Morgan" /></label></div>}
        <label className="field"><span>Email address</span><input type="email" autoComplete="email" required value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="you@example.com" /></label>
        {mode === "register" && <label className="field"><span>Phone <small>Optional</small></span><input type="tel" autoComplete="tel" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} placeholder="+234 800 000 0000" /></label>}
        <div className="field"><span><label htmlFor="auth-password">Password</label></span><div className="password-control"><input id="auth-password" type={showPassword ? "text" : "password"} autoComplete={mode === "login" ? "current-password" : "new-password"} minLength={mode === "register" ? 8 : undefined} required value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} placeholder={mode === "register" ? "At least 8 characters" : "Your password"} /><button className="password-toggle" type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword}>{showPassword ? <EyeOff size={16} /> : <Eye size={16} />}<span>{showPassword ? "Hide" : "Show"}</span></button></div></div>
        <button className="button button-dark button-full auth-submit" disabled={loading}>{loading ? "One moment..." : mode === "login" ? "Sign in" : "Create my account"} <ArrowRight size={16} /></button>
      </form>
      <p className="auth-switch">{mode === "login" ? "New around here?" : "Already have an account?"} <button onClick={() => { setMode(mode === "login" ? "register" : "login"); setShowPassword(false); setError(""); setSuccess(""); }}>{mode === "login" ? "Create an account" : "Sign in"}</button></p>
      <div className="auth-footnote"><ShieldCheck size={15} /> Your account details are protected and private.</div>
    </div></div>
  </div>;
}
