import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { ArrowRight, CalendarDays, CreditCard, KeyRound, MapPin, Plus, Star, UserRound, XCircle } from "lucide-react";
import { api } from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";
import { Alert, EmptyState, ErrorMessage, formatDate, formatMoney, Loading, Modal, PageTitle, Stars, StatusBadge } from "../components/Shared.jsx";
import { hotelCover } from "../components/HotelCard.jsx";

async function openCheckout(bookingId, paymentMethod, token) {
  const result = await api("/payments", { method: "POST", token, body: { bookingId, paymentMethod } });
  const payment = result?.data?.payment;
  const url = result?.data?.authorizationUrl;
  if (!payment?.id || !url) throw new Error("The payment provider did not return checkout details.");
  sessionStorage.setItem("stayora_pending_payment", payment.id);
  window.location.assign(url);
}

function ReviewDialog({ booking, existing, token, onClose, onSaved }) {
  const [rating, setRating] = useState(existing?.rating || 5);
  const [comment, setComment] = useState(existing?.comment || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      if (existing) await api(`/reviews/${existing.id}`, { method: "PATCH", token, body: { rating: Number(rating), comment } });
      else await api("/reviews", { method: "POST", token, body: { bookingId: booking.id, rating: Number(rating), comment } });
      onSaved();
      onClose();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!window.confirm("Delete this review? This cannot be undone.")) return;
    setSaving(true);
    setError("");
    try {
      await api(`/reviews/${existing.id}`, { method: "DELETE", token });
      onSaved();
      onClose();
    } catch (requestError) {
      setError(requestError.message);
      setSaving(false);
    }
  }

  return <Modal title={existing ? "Edit your review" : "Share your stay"} onClose={onClose}>
    <div className="review-hotel-head"><div className="mini-hotel-image"><img src={hotelCover(booking.room?.hotel)} alt="" /></div><div><strong>{booking.room?.hotel?.name || "Your stay"}</strong><span>Booking {booking.bookingNumber}</span></div></div>
    <form className="form-stack" onSubmit={save}>
      <label className="field"><span>Your rating</span><select value={rating} onChange={(event) => setRating(event.target.value)}>{[5, 4, 3, 2, 1].map((number) => <option value={number} key={number}>{number} {number === 1 ? "star" : "stars"}</option>)}</select></label>
      <label className="field"><span>Your note <small>Optional · up to 1,000 characters</small></span><textarea rows="4" maxLength="1000" value={comment} onChange={(event) => setComment(event.target.value)} placeholder="What made your stay special?" /></label>
      <ErrorMessage error={error} />
      <div className="modal-actions">{existing && <button type="button" className="button button-danger-ghost" onClick={remove} disabled={saving}>Delete review</button>}<button className="button button-dark" disabled={saving}>{saving ? "Saving..." : existing ? "Save changes" : "Post review"}</button></div>
    </form>
  </Modal>;
}

export function BookingsPage() {
  const { token } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reviewing, setReviewing] = useState(null);
  const [busyId, setBusyId] = useState("");
  const [filter, setFilter] = useState("ALL");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await api("/bookings/my-bookings", { token });
      setBookings(Array.isArray(result?.data) ? result.data : []);
    } catch (requestError) { setError(requestError.message); }
    finally { setLoading(false); }
  }, [token]);
  useEffect(() => { load(); }, [load]);

  async function cancel(booking) {
    if (!window.confirm(`Cancel booking ${booking.bookingNumber}?`)) return;
    setBusyId(booking.id);
    setError("");
    try {
      await api(`/bookings/${booking.id}/cancel`, { method: "PATCH", token });
      await load();
    } catch (requestError) { setError(requestError.message); }
    finally { setBusyId(""); }
  }

  async function openReview(booking) {
    setBusyId(booking.id);
    setError("");
    try {
      const result = await api(`/bookings/${booking.id}`, { token });
      setReviewing({ ...booking, review: result?.data?.review || null });
    } catch (requestError) { setError(requestError.message); }
    finally { setBusyId(""); }
  }

  const visible = filter === "ALL" ? bookings : bookings.filter((booking) => booking.status === filter);
  return <div className="page-container">
    <PageTitle eyebrow="YOUR TRIPS" title="My bookings" description="All your stays, from the first plan to the last checkout." action={<Link className="button button-dark" to="/"><Plus size={16} /> Find a stay</Link>} />
    <div className="filter-tabs">{["ALL", "PENDING", "CONFIRMED", "COMPLETED", "CANCELLED"].map((status) => <button key={status} className={filter === status ? "filter-tab active" : "filter-tab"} onClick={() => setFilter(status)}>{status === "ALL" ? "All trips" : status.toLowerCase()}</button>)}</div>
    {error && <Alert>{error}</Alert>}
    {loading ? <Loading label="Loading your bookings..." /> : visible.length ? <div className="booking-list">{visible.map((booking) => {
      const hotel = booking.room?.hotel;
      const isFuture = new Date(booking.checkIn) > new Date();
      const canCancel = ["PENDING", "CONFIRMED"].includes(booking.status) && isFuture;
      return <article className="booking-card" key={booking.id}>
        <div className="booking-image"><img src={hotelCover(hotel)} alt={hotel?.name || "Hotel"} /><StatusBadge status={booking.status} /></div>
        <div className="booking-card-content">
          <div className="booking-card-title"><div><span className="eyebrow">{booking.bookingNumber}</span><h3>{hotel?.name || "Your hotel"}</h3><span className="detail-location"><MapPin size={14} />{[hotel?.city, hotel?.country].filter(Boolean).join(", ")}</span></div><strong>{formatMoney(booking.totalAmount, booking.currency)}</strong></div>
          <div className="booking-facts"><span><CalendarDays size={15} />{formatDate(booking.checkIn)} — {formatDate(booking.checkOut)}</span><span>{booking.numberOfGuests} {booking.numberOfGuests === 1 ? "guest" : "guests"} · {booking.room?.roomType}</span></div>
          {booking.status === "PENDING" && <div className="booking-note"><span>Complete payment to confirm this reservation.</span><select aria-label="Payment method" id={`payment-${booking.id}`} defaultValue="CARD"><option value="CARD">Card</option><option value="BANK_TRANSFER">Bank transfer</option></select><button className="button button-dark button-small" disabled={busyId === booking.id} onClick={async () => { setBusyId(booking.id); setError(""); try { await openCheckout(booking.id, document.getElementById(`payment-${booking.id}`).value, token); } catch (e) { setError(e.message); setBusyId(""); } }}>Pay now <ArrowRight size={14} /></button></div>}
          <div className="booking-card-actions"><Link className="text-link" to={`/bookings/${booking.id}`}>Booking details <ArrowRight size={14} /></Link>
            {booking.status === "COMPLETED" && <button className="text-link" disabled={busyId === booking.id} onClick={() => openReview(booking)}>{busyId === booking.id ? "Loading..." : <><Star size={14} /> Review your stay</>}</button>}
            {canCancel && <button className="text-link text-danger" disabled={busyId === booking.id} onClick={() => cancel(booking)}><XCircle size={15} /> {busyId === booking.id ? "Cancelling..." : "Cancel booking"}</button>}
          </div>
        </div>
      </article>;
    })}</div> : <EmptyState title={filter === "ALL" ? "No bookings yet" : `No ${filter.toLowerCase()} bookings`} action={<Link className="button button-dark button-small" to="/">Explore stays <ArrowRight size={15} /></Link>}>Your next favorite place is waiting to be found.</EmptyState>}
    {reviewing && <ReviewDialog booking={reviewing} existing={reviewing.review} token={token} onClose={() => setReviewing(null)} onSaved={load} />}
  </div>;
}

export function BookingDetailsPage() {
  const { bookingId } = useParams();
  const { token } = useAuth();
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    api(`/bookings/${bookingId}`, { token }).then((result) => active && setBooking(result?.data || null))
      .catch((requestError) => active && setError(requestError.message))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [bookingId, token]);
  if (loading) return <Loading label="Loading booking details..." />;
  if (error || !booking) return <div className="page-container"><Alert>{error || "Booking not found."}</Alert><Link className="text-link" to="/my-bookings">Back to my bookings</Link></div>;
  const hotel = booking.room?.hotel;
  return <div className="page-container narrow-container">
    <Link className="back-link" to="/my-bookings">← Back to my bookings</Link>
    <PageTitle eyebrow="BOOKING DETAILS" title={booking.bookingNumber} action={<StatusBadge status={booking.status} />} />
    <div className="detail-booking-card"><img src={hotelCover(hotel)} alt={hotel?.name || "Hotel"} /><div><span className="eyebrow">YOUR STAY</span><h2>{hotel?.name || "Hotel"}</h2><p className="detail-location"><MapPin size={15} />{[hotel?.address, hotel?.city, hotel?.country].filter(Boolean).join(", ")}</p></div></div>
    <div className="detail-booking-grid"><div className="surface-card"><span className="eyebrow">DATES</span><strong>{formatDate(booking.checkIn)} — {formatDate(booking.checkOut)}</strong><span>{booking.numberOfGuests} guests · Room {booking.room?.roomNumber} · {booking.room?.roomType}</span></div><div className="surface-card"><span className="eyebrow">TOTAL</span><strong>{formatMoney(booking.totalAmount, booking.currency)}</strong><span>Booking created {formatDate(booking.createdAt)}</span></div></div>
    <section className="surface-card payment-details"><div className="section-heading section-heading-compact"><div><span className="eyebrow">PAYMENT HISTORY</span><h2>Payments</h2></div></div>{booking.payments?.length ? booking.payments.map((payment) => <div className="payment-line" key={payment.id}><div><CreditCard size={17} /><span>{payment.paymentMethod?.replace("_", " ")} · {formatDate(payment.createdAt)}</span></div><StatusBadge status={payment.status} /><strong>{formatMoney(payment.amount, payment.currency)}</strong></div>) : <p className="muted">No payment has been started for this booking.</p>}</section>
  </div>;
}

export function PaymentsPage() {
  const { token } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");
  const [detailId, setDetailId] = useState(null);
  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await api("/payments/my-payments", { token });
      setPayments(result?.data?.payments || []);
    } catch (requestError) { setError(requestError.message); }
    finally { setLoading(false); }
  }, [token]);
  useEffect(() => { load(); }, [load]);

  async function verify(payment) {
    setBusyId(payment.id);
    setError("");
    try {
      await api(`/payments/${payment.id}/verify`, { method: "POST", token });
      await load();
    } catch (requestError) {
      await load();
      setError(requestError.message);
    } finally { setBusyId(""); }
  }

  async function retry(payment) {
    setBusyId(payment.id);
    setError("");
    try {
      await openCheckout(payment.bookingId, payment.paymentMethod, token);
    } catch (requestError) { setError(requestError.message); setBusyId(""); }
  }

  return <div className="page-container">
    <PageTitle eyebrow="YOUR ACCOUNT" title="Payments" description="Review your payment history and check a transaction's latest status." />
    {location.state?.notice && <Alert tone={location.state.tone === "success" ? "success" : location.state.tone === "warning" ? "warning" : "error"} onClose={() => navigate(location.pathname, { replace: true, state: null })}>{location.state.notice}</Alert>}
    {error && <Alert>{error}</Alert>}
    {loading ? <Loading label="Loading payment history..." /> : payments.length ? <div className="surface-card table-card"><div className="table-scroll"><table><thead><tr><th>Stay / booking</th><th>Date</th><th>Method</th><th>Amount</th><th>Status</th><th></th></tr></thead><tbody>{payments.map((payment) => <tr key={payment.id}><td><strong>{payment.booking?.room?.hotel?.name || "Hotel stay"}</strong><small>{payment.booking?.bookingNumber || payment.bookingId}</small></td><td>{formatDate(payment.createdAt)}</td><td>{payment.paymentMethod?.replace("_", " ")}</td><td><strong>{formatMoney(payment.amount, payment.currency)}</strong></td><td><StatusBadge status={payment.status} /></td><td className="table-actions"><button className="button button-outline button-small" onClick={() => setDetailId(payment.id)}>Details</button> {payment.status === "PENDING" && <button className="button button-outline button-small" disabled={busyId === payment.id} onClick={() => verify(payment)}>{busyId === payment.id ? "Checking..." : "Verify"}</button>}{payment.status === "FAILED" && ["PENDING", "CONFIRMED"].includes(payment.booking?.status) && <button className="button button-outline button-small" disabled={busyId === payment.id} onClick={() => retry(payment)}>{busyId === payment.id ? "Opening..." : "Try again"}</button>}</td></tr>)}</tbody></table></div></div> : <EmptyState title="No payments to show">Your payment history will appear here after you reserve a stay.</EmptyState>}
    {detailId && <PaymentDetailsDialog paymentId={detailId} token={token} onClose={() => setDetailId(null)} />}
  </div>;
}

function PaymentDetailsDialog({ paymentId, token, onClose }) {
  const [payment, setPayment] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    api(`/payments/${paymentId}`, { token }).then((result) => active && setPayment(result?.data?.payment || null))
      .catch((requestError) => active && setError(requestError.message));
    return () => { active = false; };
  }, [paymentId, token]);
  return <Modal title="Payment details" onClose={onClose}>
    {error ? <Alert>{error}</Alert> : !payment ? <Loading label="Loading payment details..." /> : <div className="payment-detail-body">
      <div className="payment-detail-total"><span>{payment.booking?.room?.hotel?.name || "Hotel stay"}</span><strong>{formatMoney(payment.amount, payment.currency)}</strong><StatusBadge status={payment.status} /></div>
      <div className="payment-detail-row"><span>Booking</span><strong>{payment.booking?.bookingNumber || payment.bookingId}</strong></div>
      <div className="payment-detail-row"><span>Method</span><strong>{payment.paymentMethod?.replace("_", " ")}</strong></div>
      <div className="payment-detail-row"><span>Transaction reference</span><strong>{payment.transactionReference || "Not available"}</strong></div>
      <div className="payment-detail-row"><span>Created</span><strong>{formatDate(payment.createdAt)}</strong></div>
      {payment.paidAt && <div className="payment-detail-row"><span>Paid</span><strong>{formatDate(payment.paidAt)}</strong></div>}
    </div>}
  </Modal>;
}

export function AccountPage() {
  const { token, user, refreshUser, signOut } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState({ firstName: "", lastName: "", email: "", phone: "" });
  const [password, setPassword] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  useEffect(() => {
    let active = true;
    api("/users/me", { token }).then((result) => {
      if (active) setProfile({ ...result?.data?.user, phone: result?.data?.user?.phone || "" });
    }).catch((requestError) => active && setError(requestError.message))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [token]);

  async function saveProfile(event) {
    event.preventDefault();
    setSaving(true); setError(""); setMessage("");
    try {
      await api("/users/me", { method: "PATCH", token, body: { firstName: profile.firstName, lastName: profile.lastName, phone: profile.phone } });
      await refreshUser();
      setMessage("Your profile has been updated.");
    } catch (requestError) { setError(requestError.message); }
    finally { setSaving(false); }
  }

  async function changePassword(event) {
    event.preventDefault();
    setSaving(true); setError(""); setMessage("");
    try {
      await api("/users/change-password", { method: "PATCH", token, body: password });
      setPassword({ currentPassword: "", newPassword: "", confirmPassword: "" });
      setMessage("Password updated. For your security, sign in again with your new password.");
      await signOut(false);
      navigate("/auth", { replace: true });
    } catch (requestError) { setError(requestError.message); }
    finally { setSaving(false); }
  }

  if (loading) return <Loading label="Loading your account..." />;
  return <div className="page-container narrow-container">
    <PageTitle eyebrow="YOUR ACCOUNT" title="A little about you." description="Keep your contact details and account security up to date." />
    {error && <Alert>{error}</Alert>}{message && <Alert tone="success">{message}</Alert>}
    <div className="profile-header surface-card"><span className="profile-avatar">{user?.firstName?.[0]}{user?.lastName?.[0]}</span><div><h2>{user?.firstName} {user?.lastName}</h2><span>{user?.email}</span></div><StatusBadge status={user?.role} /></div>
    <section className="surface-card account-section"><div className="account-section-title"><div className="account-icon"><UserRound size={18} /></div><div><h2>Personal details</h2><p className="muted">Your name and the best way to reach you.</p></div></div>
      <form className="form-stack" onSubmit={saveProfile}><div className="form-grid"><label className="field"><span>First name</span><input minLength={2} required value={profile.firstName || ""} onChange={(event) => setProfile({ ...profile, firstName: event.target.value })} /></label><label className="field"><span>Last name</span><input minLength={2} required value={profile.lastName || ""} onChange={(event) => setProfile({ ...profile, lastName: event.target.value })} /></label></div><label className="field"><span>Email address <small>Email cannot be changed here</small></span><input type="email" disabled value={profile.email || ""} /></label><label className="field"><span>Phone number</span><input type="tel" value={profile.phone || ""} onChange={(event) => setProfile({ ...profile, phone: event.target.value })} placeholder="Optional" /></label><div className="form-end"><button className="button button-dark" disabled={saving}>{saving ? "Saving..." : "Save details"}</button></div></form>
    </section>
    <section className="surface-card account-section"><div className="account-section-title"><div className="account-icon"><KeyRound size={18} /></div><div><h2>Change password</h2><p className="muted">Choose a new password with at least 8 characters.</p></div></div>
      <form className="form-stack" onSubmit={changePassword}><label className="field"><span>Current password</span><input type="password" autoComplete="current-password" required value={password.currentPassword} onChange={(event) => setPassword({ ...password, currentPassword: event.target.value })} /></label><div className="form-grid"><label className="field"><span>New password</span><input type="password" autoComplete="new-password" minLength={8} required value={password.newPassword} onChange={(event) => setPassword({ ...password, newPassword: event.target.value })} /></label><label className="field"><span>Confirm new password</span><input type="password" autoComplete="new-password" minLength={8} required value={password.confirmPassword} onChange={(event) => setPassword({ ...password, confirmPassword: event.target.value })} /></label></div><div className="form-end"><button className="button button-outline" disabled={saving}>{saving ? "Updating..." : "Update password"}</button></div></form>
    </section>
  </div>;
}
