import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowDownRight, ArrowRight, ArrowUpRight, BedDouble, Building2, CalendarDays, Check, ChevronDown, CircleDollarSign, ClipboardList, Eye, MapPin, Pencil, Plus, Search, ShieldCheck, Star, Trash2, Users, X } from "lucide-react";
import { api, queryString, toFormData } from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";
import HotelCard, { hotelCover } from "../components/HotelCard.jsx";
import { Alert, EmptyState, ErrorMessage, formatDate, formatMoney, Loading, Modal, PageTitle, Pagination, Stars, StatusBadge } from "../components/Shared.jsx";

const BOOKING_STATUSES = ["PENDING", "CONFIRMED", "CANCELLED", "COMPLETED", "REJECTED", "EXPIRED"];
const ROOM_STATUSES = ["AVAILABLE", "MAINTENANCE", "INACTIVE"];

function StatCard({ label, value, icon: Icon, hint, tone = "" }) {
  return <article className={`stat-card ${tone}`}><div className="stat-card-top"><span>{label}</span><span className="stat-icon"><Icon size={18} /></span></div><strong>{value ?? "—"}</strong>{hint && <small>{hint}</small>}</article>;
}

function DataTable({ children, headings, empty }) {
  return <div className="surface-card table-card"><div className="table-scroll"><table><thead><tr>{headings.map((heading) => <th key={heading}>{heading}</th>)}</tr></thead><tbody>{children}</tbody></table></div>{empty}</div>;
}

export function DashboardPage() {
  const { token, user } = useAuth();
  const [data, setData] = useState(null);
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    const path = user?.role === "ADMIN" ? "/dashboard" : "/dashboard/manager";
    api(path, { token }).then((result) => active && setData(result?.data || null))
      .catch((requestError) => active && setError(requestError.message))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [token, user?.role]);
  useEffect(() => {
    let active = true;
    api("/health").then((result) => active && setHealth(result?.data || null))
      .catch(() => active && setHealth({ server: "running", database: "disconnected" }));
    return () => { active = false; };
  }, []);

  if (loading) return <Loading label="Preparing your overview..." />;
  const overview = data?.overview || {};
  const bookings = data?.bookings || {};
  const monthly = data?.monthlyBookings || [];
  const maxMonthly = Math.max(1, ...monthly.map((month) => Number(month.total || 0)));
  return <div className="page-container">
    <PageTitle eyebrow={user?.role === "ADMIN" ? "ADMINISTRATION" : "YOUR HOSPITALITY DESK"} title={`Good to see you, ${user?.firstName || "there"}.`} description={user?.role === "ADMIN" ? "A clear view of what’s happening across Stayora." : "A pulse on your stays, your guests, and what’s coming up."} action={health && <span className={`health-pill ${health.database === "connected" ? "health-good" : "health-down"}`}><i />API {health.database === "connected" ? "and database connected" : "database unavailable"}</span>} />
    {error && <Alert>{error}</Alert>}
    <div className="stats-grid">
      {user?.role === "ADMIN" && <StatCard label="Total guests" value={overview.totalUsers ?? 0} icon={Users} hint="Registered accounts" tone="stat-lilac" />}
      <StatCard label="Your hotels" value={overview.totalHotels ?? 0} icon={Building2} hint="Places to stay" tone="stat-peach" />
      <StatCard label="Rooms" value={overview.totalRooms ?? 0} icon={BedDouble} hint={`${data?.occupancy?.availableRooms ?? 0} currently available`} tone="stat-sky" />
      <StatCard label="Bookings" value={overview.totalBookings ?? 0} icon={CalendarDays} hint={`${bookings.pending ?? 0} need attention`} tone="stat-mint" />
      <StatCard label="Revenue" value={formatMoney(data?.payments?.totalRevenue ?? 0)} icon={CircleDollarSign} hint={`${data?.payments?.successfulPayments ?? 0} successful payments`} tone="stat-lilac" />
      <StatCard label="Guest rating" value={`${Number(data?.reviewStatistics?.averageRating || 0).toFixed(1)} / 5`} icon={Star} hint={`${data?.reviewStatistics?.totalReviews ?? 0} guest reviews`} tone="stat-peach" />
    </div>
    <div className="dashboard-grid">
      <section className="surface-card chart-card"><div className="section-heading section-heading-compact"><div><span className="eyebrow">BOOKING MOMENTUM</span><h2>Recent months</h2></div><span className="chart-legend"><i /> Bookings</span></div>
        {monthly.length ? <div className="bar-chart">{monthly.map((month) => <div className="bar-column" key={month.month}><div className="bar-track"><span className="bar-fill" style={{ height: `${Math.max(4, Number(month.total || 0) / maxMonthly * 100)}%` }} title={`${month.total} bookings`} /></div><small>{new Date(`${month.month}-01T00:00:00`).toLocaleDateString("en", { month: "short" })}</small></div>)}</div> : <div className="chart-empty">New booking activity will show here.</div>}
      </section>
      <section className="surface-card occupancy-card"><div className="section-heading section-heading-compact"><div><span className="eyebrow">RIGHT NOW</span><h2>Room occupancy</h2></div><span className="occupancy-icon"><BedDouble size={18} /></span></div><strong className="occupancy-value">{Number(data?.occupancy?.occupancyRate || 0).toFixed(0)}<small>%</small></strong><p className="muted">of your rooms are currently occupied.</p><div className="occupancy-track"><span style={{ width: `${Math.min(100, Number(data?.occupancy?.occupancyRate || 0))}%` }} /></div><div className="occupancy-legend"><span><i className="occupied-dot" />Occupied <strong>{data?.occupancy?.occupiedRooms ?? 0}</strong></span><span><i className="available-dot" />Available <strong>{data?.occupancy?.availableRooms ?? 0}</strong></span></div></section>
    </div>
    <section className="surface-card dashboard-list-card"><div className="section-heading section-heading-compact"><div><span className="eyebrow">FRESH OFF THE PRESS</span><h2>Recent bookings</h2></div><Link className="text-link" to="/manage/bookings">All bookings <ArrowRight size={15} /></Link></div>
      {data?.recentBookings?.length ? <div className="table-scroll"><table><thead><tr><th>Guest</th><th>Stay</th><th>Dates</th><th>Total</th><th>Status</th></tr></thead><tbody>{data.recentBookings.slice(0, 7).map((booking) => <tr key={booking.id}><td><strong>{booking.user?.firstName} {booking.user?.lastName}</strong><small>{booking.user?.email}</small></td><td>{booking.room?.hotel?.name}<small>Room {booking.room?.roomNumber} · {booking.room?.roomType}</small></td><td>{formatDate(booking.checkIn)} — {formatDate(booking.checkOut)}</td><td>{formatMoney(booking.totalAmount, booking.currency)}</td><td><StatusBadge status={booking.status} /></td></tr>)}</tbody></table></div> : <p className="muted table-empty">No bookings yet.</p>}
    </section>
    {data?.topRatedHotels?.length > 0 && <section className="surface-card top-hotels-card"><div className="section-heading section-heading-compact"><div><span className="eyebrow">GUEST FAVORITES</span><h2>Top-rated stays</h2></div></div><div className="top-hotels-grid">{data.topRatedHotels.slice(0, 4).map((hotel) => <Link className="top-hotel" to={`/hotels/${hotel.id}`} key={hotel.id}><div className="mini-hotel-image"><img src={hotelCover(hotel)} alt="" /></div><span><strong>{hotel.name}</strong><small>{hotel.city}</small></span><span className="rating-inline"><Star size={14} fill="currentColor" /> {Number(hotel.averageRating).toFixed(1)}</span></Link>)}</div></section>}
  </div>;
}

function HotelForm({ hotel, token, onClose, onSaved }) {
  const [form, setForm] = useState({ name: hotel?.name || "", description: hotel?.description || "", address: hotel?.address || "", city: hotel?.city || "", state: hotel?.state || "", country: hotel?.country || "", starRating: hotel?.starRating || 3, contactEmail: hotel?.contactEmail || "", contactPhone: hotel?.contactPhone || "", amenities: (hotel?.amenities || []).join(", ") });
  const [imagesToKeep, setImagesToKeep] = useState(hotel?.images || []);
  const [files, setFiles] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  async function submit(event) {
    event.preventDefault(); setSaving(true); setError("");
    const values = { ...form, amenities: form.amenities.split(",").map((item) => item.trim()).filter(Boolean) };
    try {
      if (hotel) await api(`/hotels/${hotel.id}`, { method: "PATCH", token, body: toFormData({ ...values, imagesToKeep }, files) });
      else await api("/hotels", { method: "POST", token, body: toFormData(values, files) });
      onSaved(); onClose();
    } catch (requestError) { setError(requestError.message); }
    finally { setSaving(false); }
  }
  return <Modal title={hotel ? "Edit hotel details" : "Add a new hotel"} onClose={onClose} wide><form className="form-stack" onSubmit={submit}>
    {hotel?.images?.length > 0 && <div className="existing-images">{imagesToKeep.map((image, index) => <div className="existing-image" key={`${image}-${index}`}><img src={image} alt={`Current hotel ${index + 1}`} /><button className="existing-image-remove" type="button" aria-label={`Remove hotel photo ${index + 1}`} onClick={() => setImagesToKeep((current) => current.filter((_, imageIndex) => imageIndex !== index))}><X size={14} /></button></div>)}<span>{imagesToKeep.length} existing photos kept · {5 - imagesToKeep.length} photo slots available.</span></div>}
    <div className="form-grid"><label className="field"><span>Hotel name</span><input minLength={2} required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label><label className="field"><span>Star rating</span><select value={form.starRating} onChange={(event) => setForm({ ...form, starRating: event.target.value })}>{[1, 2, 3, 4, 5].map((rating) => <option key={rating}>{rating}</option>)}</select></label></div>
    <label className="field"><span>Description</span><textarea rows="3" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="What makes this stay special?" /></label>
    <label className="field"><span>Street address</span><input minLength={5} required value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} /></label>
    <div className="form-grid form-grid-three"><label className="field"><span>City</span><input minLength={2} required value={form.city} onChange={(event) => setForm({ ...form, city: event.target.value })} /></label><label className="field"><span>State / region</span><input value={form.state} onChange={(event) => setForm({ ...form, state: event.target.value })} /></label><label className="field"><span>Country</span><input minLength={2} required value={form.country} onChange={(event) => setForm({ ...form, country: event.target.value })} /></label></div>
    <div className="form-grid"><label className="field"><span>Contact email</span><input type="email" value={form.contactEmail} onChange={(event) => setForm({ ...form, contactEmail: event.target.value })} /></label><label className="field"><span>Contact phone</span><input value={form.contactPhone} onChange={(event) => setForm({ ...form, contactPhone: event.target.value })} /></label></div>
    <label className="field"><span>Amenities <small>Separate with commas</small></span><input value={form.amenities} onChange={(event) => setForm({ ...form, amenities: event.target.value })} placeholder="WiFi, Pool, Restaurant" /></label>
    <label className="field"><span>Photos <small>JPEG, PNG or WEBP · max 5 MB each</small></span><input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={imagesToKeep.length >= 5} onChange={(event) => setFiles(Array.from(event.target.files || []).slice(0, Math.max(0, 5 - imagesToKeep.length)))} /><small>{files.length} selected · {5 - imagesToKeep.length} photo slots available</small></label>
    <ErrorMessage error={error} /><div className="modal-actions"><button type="button" className="button button-outline" onClick={onClose}>Cancel</button><button className="button button-dark" disabled={saving}>{saving ? "Saving..." : hotel ? "Save hotel" : "Create hotel"}</button></div>
  </form></Modal>;
}

export function ManageHotelsPage() {
  const { token, user } = useAuth();
  const [hotels, setHotels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState(undefined);
  const [refresh, setRefresh] = useState(0);
  const isManager = user?.role === "MANAGER";
  useEffect(() => {
    let active = true; setLoading(true); setError("");
    api(`/hotels${queryString({ page, limit: 50, search })}`).then((result) => {
      if (!active) return;
      const data = result?.data || {};
      setHotels((data.hotels || []).filter((hotel) => !isManager || hotel.managerId === user.id));
      setPages(data.totalPages || 1);
    }).catch((requestError) => active && setError(requestError.message)).finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [page, search, refresh, isManager, user?.id]);

  async function deleteHotel(hotel) {
    if (!window.confirm(`Delete "${hotel.name}"? Hotels with booking history cannot be deleted.`)) return;
    setError("");
    try { await api(`/hotels/${hotel.id}`, { method: "DELETE", token }); setRefresh((value) => value + 1); }
    catch (requestError) { setError(requestError.message); }
  }

  return <div className="page-container">
    <PageTitle eyebrow={isManager ? "YOUR PROPERTY PORTFOLIO" : "PROPERTY MANAGEMENT"} title={isManager ? "Your hotels" : "All hotels"} description="Keep each property feeling like a place guests want to come back to." action={<button className="button button-dark" onClick={() => setEditing(null)}><Plus size={16} /> Add a hotel</button>} />
    <div className="toolbar"><label className="search-input"><Search size={17} /><input placeholder="Search hotel names" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} /></label><span className="muted">{hotels.length} properties</span></div>
    {error && <Alert>{error}</Alert>}
    {loading ? <Loading label="Loading your hotels..." /> : hotels.length ? <div className="manage-hotel-grid">{hotels.map((hotel, index) => <div className="manage-hotel" key={hotel.id}><HotelCard hotel={hotel} index={index} /><div className="manage-hotel-actions"><Link className="button button-outline button-small" to={`/manage/hotels/${hotel.id}/rooms`}><BedDouble size={15} /> Manage rooms</Link><button className="icon-button" aria-label="Edit hotel" onClick={() => setEditing(hotel)}><Pencil size={16} /></button><button className="icon-button icon-danger" aria-label="Delete hotel" onClick={() => deleteHotel(hotel)}><Trash2 size={16} /></button></div></div>)}</div> : <EmptyState title="No hotels here yet" action={<button className="button button-dark button-small" onClick={() => setEditing(null)}><Plus size={15} /> Add your first hotel</button>}>Add your first property to start welcoming guests.</EmptyState>}
    <Pagination page={page} pages={pages} onChange={setPage} />
    {editing !== undefined && <HotelForm hotel={editing || null} token={token} onClose={() => setEditing(undefined)} onSaved={() => setRefresh((value) => value + 1)} />}
  </div>;
}

function RoomForm({ hotelId, room, token, onClose, onSaved }) {
  const [form, setForm] = useState({ roomNumber: room?.roomNumber || "", roomType: room?.roomType || "", description: room?.description || "", pricePerNight: room?.pricePerNight || "", capacity: room?.capacity || 2, status: room?.status || "AVAILABLE", amenities: (room?.amenities || []).join(", ") });
  const [imagesToKeep, setImagesToKeep] = useState(room?.images || []);
  const [files, setFiles] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  async function submit(event) {
    event.preventDefault(); setSaving(true); setError("");
    const values = { ...form, pricePerNight: Number(form.pricePerNight), capacity: Number(form.capacity), amenities: form.amenities.split(",").map((item) => item.trim()).filter(Boolean) };
    try {
      if (room) await api(`/hotels/${hotelId}/rooms/${room.id}`, { method: "PATCH", token, body: toFormData({ ...values, imagesToKeep }, files) });
      else await api(`/hotels/${hotelId}/rooms`, { method: "POST", token, body: toFormData(values, files) });
      onSaved(); onClose();
    } catch (requestError) { setError(requestError.message); }
    finally { setSaving(false); }
  }
  return <Modal title={room ? "Update room" : "Add a room"} onClose={onClose}><form className="form-stack" onSubmit={submit}>
    <div className="form-grid"><label className="field"><span>Room number</span><input required value={form.roomNumber} onChange={(event) => setForm({ ...form, roomNumber: event.target.value })} placeholder="101" /></label><label className="field"><span>Room type</span><input minLength={2} required value={form.roomType} onChange={(event) => setForm({ ...form, roomType: event.target.value })} placeholder="Deluxe" /></label></div>
    <label className="field"><span>Description</span><textarea rows="3" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="A little about this room" /></label>
    <div className="form-grid"><label className="field"><span>Price per night (NGN)</span><input type="number" min="1" step="0.01" required value={form.pricePerNight} onChange={(event) => setForm({ ...form, pricePerNight: event.target.value })} /></label><label className="field"><span>Guest capacity</span><input type="number" min="1" step="1" required value={form.capacity} onChange={(event) => setForm({ ...form, capacity: event.target.value })} /></label></div>
    {room && <label className="field"><span>Availability status</span><select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>{ROOM_STATUSES.map((status) => <option key={status} value={status}>{status.replace("_", " ")}</option>)}</select></label>}
    <label className="field"><span>Amenities <small>Separate with commas</small></span><input value={form.amenities} onChange={(event) => setForm({ ...form, amenities: event.target.value })} placeholder="WiFi, Air conditioning, TV" /></label>
    {room?.images?.length > 0 && <div className="existing-images">{imagesToKeep.map((image, index) => <div className="existing-image" key={`${image}-${index}`}><img src={image} alt={`Current room ${index + 1}`} /><button className="existing-image-remove" type="button" aria-label={`Remove room photo ${index + 1}`} onClick={() => setImagesToKeep((current) => current.filter((_, imageIndex) => imageIndex !== index))}><X size={14} /></button></div>)}<span>{imagesToKeep.length} existing photos kept · {5 - imagesToKeep.length} photo slots available.</span></div>}
    <label className="field"><span>Photos <small>JPEG, PNG or WEBP · max 5 MB each</small></span><input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={imagesToKeep.length >= 5} onChange={(event) => setFiles(Array.from(event.target.files || []).slice(0, Math.max(0, 5 - imagesToKeep.length)))} /><small>{files.length} selected · {5 - imagesToKeep.length} photo slots available</small></label>
    <ErrorMessage error={error} /><div className="modal-actions"><button type="button" className="button button-outline" onClick={onClose}>Cancel</button><button className="button button-dark" disabled={saving}>{saving ? "Saving..." : room ? "Save changes" : "Create room"}</button></div>
  </form></Modal>;
}

export function ManageRoomsPage() {
  const { hotelId } = useParams();
  const { token } = useAuth();
  const [hotel, setHotel] = useState(null);
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(undefined);
  const [refresh, setRefresh] = useState(0);
  const [status, setStatus] = useState("");
  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const [hotelResult, roomsResult] = await Promise.all([
        api(`/hotels/${hotelId}`),
        api(`/hotels/${hotelId}/rooms${queryString({ limit: 50, status })}`),
      ]);
      setHotel(hotelResult?.data?.hotel || null);
      setRooms(roomsResult?.data?.rooms || []);
    } catch (requestError) { setError(requestError.message); }
    finally { setLoading(false); }
  }, [hotelId, status]);
  useEffect(() => { load(); }, [load, refresh]);
  async function deleteRoom(room) {
    if (!window.confirm(`Delete room ${room.roomNumber}? Rooms with booking history cannot be deleted.`)) return;
    try { await api(`/hotels/${hotelId}/rooms/${room.id}`, { method: "DELETE", token }); setRefresh((value) => value + 1); }
    catch (requestError) { setError(requestError.message); }
  }
  return <div className="page-container">
    <Link className="back-link" to="/manage/hotels"><ArrowRight className="back-arrow" size={15} /> All hotels</Link>
    <PageTitle eyebrow="ROOM INVENTORY" title={hotel?.name || "Hotel rooms"} description="Manage the rooms, amenities, and rates guests can book." action={<button className="button button-dark" onClick={() => setEditing(null)}><Plus size={16} /> Add room</button>} />
    <div className="toolbar"><label className="filter-control"><span>Status</span><select value={status} onChange={(event) => setStatus(event.target.value)}><option value="">All statuses</option>{ROOM_STATUSES.map((item) => <option value={item} key={item}>{item.replace("_", " ")}</option>)}</select></label><span className="muted">{rooms.length} rooms</span></div>
    {error && <Alert>{error}</Alert>}
    {loading ? <Loading label="Loading rooms..." /> : rooms.length ? <div className="room-admin-list">{rooms.map((room) => <article className="room-admin-card" key={room.id}><div className="room-admin-image">{room.images?.[0] ? <img src={room.images[0]} alt={room.roomType} /> : <BedDouble size={24} />}</div><div className="room-admin-main"><span className="eyebrow">ROOM {room.roomNumber}</span><h3>{room.roomType}</h3><p>{room.description || `${room.capacity} guests · ${(room.amenities || []).join(" · ") || "No amenities listed"}`}</p></div><div className="room-admin-rate"><StatusBadge status={room.status} /><strong>{formatMoney(room.pricePerNight)}<small> / night</small></strong></div><div className="row-actions"><button className="icon-button" aria-label="Edit room" onClick={() => setEditing(room)}><Pencil size={16} /></button><button className="icon-button icon-danger" aria-label="Delete room" onClick={() => deleteRoom(room)}><Trash2 size={16} /></button></div></article>)}</div> : <EmptyState title="No rooms match that filter" action={<button className="button button-dark button-small" onClick={() => setEditing(null)}><Plus size={15} /> Add a room</button>}>Add the rooms and suites guests can reserve at this property.</EmptyState>}
    {editing !== undefined && <RoomForm hotelId={hotelId} room={editing || null} token={token} onClose={() => setEditing(undefined)} onSaved={() => setRefresh((value) => value + 1)} />}
  </div>;
}

export function ManagerBookingsPage() {
  const { token } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [pagination, setPagination] = useState({ currentPage: 1, totalPages: 1 });
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    let active = true; setLoading(true); setError("");
    api(`/bookings/manager/bookings${queryString({ page, limit: 10, status })}`, { token }).then((result) => {
      if (!active) return;
      const data = result?.data || {};
      setBookings(data.bookings || []);
      setPagination(data.pagination || { currentPage: 1, totalPages: 1 });
    }).catch((requestError) => active && setError(requestError.message)).finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [token, page, status, refresh]);

  async function action(booking, verb) {
    const label = verb === "reject" ? "Reject" : "Mark complete";
    if (!window.confirm(`${label} booking ${booking.bookingNumber}?`)) return;
    setBusy(booking.id); setError("");
    try {
      await api(`/bookings/${booking.id}/${verb}`, { method: "PATCH", token });
      setRefresh((value) => value + 1);
    } catch (requestError) { setError(requestError.message); }
    finally { setBusy(""); }
  }
  return <div className="page-container">
    <PageTitle eyebrow="GUEST RESERVATIONS" title="Bookings" description="Keep an eye on arrivals, guest details, and the next step for each reservation." />
    <div className="toolbar"><label className="filter-control"><span>Booking status</span><select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}><option value="">All bookings</option>{BOOKING_STATUSES.map((item) => <option value={item} key={item}>{item.toLowerCase()}</option>)}</select></label><span className="muted">{pagination.totalBookings ?? bookings.length} total</span></div>
    {error && <Alert>{error}</Alert>}
    {loading ? <Loading label="Loading reservations..." /> : bookings.length ? <DataTable headings={["Guest", "Stay", "Dates", "Total", "Status", "Next step"]}>{bookings.map((booking) => <tr key={booking.id}><td><strong>{booking.user?.firstName} {booking.user?.lastName}</strong><small>{booking.user?.email}</small>{booking.user?.phone && <small>{booking.user.phone}</small>}</td><td><strong>{booking.room?.hotel?.name}</strong><small>Room {booking.room?.roomNumber} · {booking.room?.roomType}</small></td><td>{formatDate(booking.checkIn)}<small>to {formatDate(booking.checkOut)}</small></td><td>{formatMoney(booking.totalAmount, booking.currency)}</td><td><StatusBadge status={booking.status} /></td><td className="manager-action-cell">{booking.status === "PENDING" ? <button className="button button-outline button-small" disabled={busy === booking.id} onClick={() => action(booking, "reject")}>{busy === booking.id ? "Updating..." : "Reject"}</button> : booking.status === "CONFIRMED" ? <button className="button button-outline button-small" title="Available after checkout date" disabled={busy === booking.id || new Date(booking.checkOut) > new Date()} onClick={() => action(booking, "complete")}>{busy === booking.id ? "Updating..." : "Complete"}</button> : <span className="muted">—</span>}</td></tr>)}</DataTable> : <EmptyState title="No bookings match this view">New reservations from your guests will appear here.</EmptyState>}
    <Pagination page={page} pages={pagination.totalPages} onChange={setPage} />
  </div>;
}

export function AdminUsersPage() {
  const { token } = useAuth();
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({ currentPage: 1, totalPages: 1 });
  const [page, setPage] = useState(1);
  const [role, setRole] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [viewing, setViewing] = useState(null);
  useEffect(() => {
    let active = true; setLoading(true); setError("");
    api(`/users${queryString({ page, limit: 10, search, role })}`, { token }).then((result) => {
      if (!active) return;
      setUsers(result?.data?.users || []);
      setPagination(result?.data?.pagination || { currentPage: 1, totalPages: 1 });
    }).catch((requestError) => active && setError(requestError.message)).finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [token, page, search, role, refresh]);
  async function updateRole(userId, nextRole) {
    setError("");
    try { await api(`/users/${userId}/role`, { method: "PATCH", token, body: { role: nextRole } }); setRefresh((value) => value + 1); }
    catch (requestError) { setError(requestError.message); }
  }
  async function deleteUser(user) {
    if (!window.confirm(`Delete ${user.firstName} ${user.lastName}? This is only allowed if they have no bookings, reviews, or managed hotels.`)) return;
    setError("");
    try { await api(`/users/${user.id}`, { method: "DELETE", token }); setRefresh((value) => value + 1); }
    catch (requestError) { setError(requestError.message); }
  }
  return <div className="page-container">
    <PageTitle eyebrow="ADMINISTRATION" title="People & access" description="Manage guest accounts, assign property managers, and review access roles." />
    <div className="toolbar"><label className="search-input"><Search size={17} /><input placeholder="Search names or email" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} /></label><label className="filter-control"><span>Role</span><select value={role} onChange={(event) => { setRole(event.target.value); setPage(1); }}><option value="">All roles</option><option value="CUSTOMER">Customer</option><option value="MANAGER">Manager</option><option value="ADMIN">Admin</option></select></label><span className="muted">{pagination.totalUsers ?? users.length} accounts</span></div>
    {error && <Alert>{error}</Alert>}
    {loading ? <Loading label="Loading accounts..." /> : <DataTable headings={["Person", "Joined", "Role", "Update role", ""]} empty={users.length === 0 && <p className="muted table-empty">No user accounts found.</p>}>{users.map((person) => <tr key={person.id}><td><div className="user-table-person"><span className="avatar">{person.firstName?.[0]}{person.lastName?.[0]}</span><span><strong>{person.firstName} {person.lastName}</strong><small>{person.email}</small>{person.phone && <small>{person.phone}</small>}</span></div></td><td>{formatDate(person.createdAt)}</td><td><StatusBadge status={person.role} /></td><td><select className="table-select" aria-label={`Role for ${person.firstName}`} title={person.role === "ADMIN" ? "Admin account roles cannot be changed." : "Change account role"} disabled={person.role === "ADMIN"} value={person.role} onChange={(event) => updateRole(person.id, event.target.value)}>{["CUSTOMER", "MANAGER", "ADMIN"].map((item) => <option key={item}>{item}</option>)}</select></td><td><div className="row-actions"><button className="icon-button" aria-label={`View ${person.firstName}`} onClick={() => setViewing(person.id)}><Eye size={16} /></button><button className="icon-button icon-danger" aria-label={`Delete ${person.firstName}`} onClick={() => deleteUser(person)}><Trash2 size={16} /></button></div></td></tr>)}</DataTable>}
    <Pagination page={page} pages={pagination.totalPages} onChange={setPage} />
    {viewing && <UserDetailsDialog userId={viewing} token={token} onClose={() => setViewing(null)} />}
  </div>;
}

function UserDetailsDialog({ userId, token, onClose }) {
  const [person, setPerson] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    api(`/users/${userId}`, { token }).then((result) => active && setPerson(result?.data?.user || null))
      .catch((requestError) => active && setError(requestError.message));
    return () => { active = false; };
  }, [userId, token]);
  return <Modal title="Account details" onClose={onClose}>
    {error ? <Alert>{error}</Alert> : !person ? <Loading label="Loading account..." /> : <>
      <div className="user-detail-heading"><span className="profile-avatar">{person.firstName?.[0]}{person.lastName?.[0]}</span><span><strong>{person.firstName} {person.lastName}</strong><small>{person.email}</small></span><StatusBadge status={person.role} /></div>
      <div className="user-detail-stats"><div><strong>{person._count?.bookings ?? 0}</strong><span>Bookings</span></div><div><strong>{person._count?.reviews ?? 0}</strong><span>Reviews</span></div></div>
      <div className="payment-detail-row"><span>Phone</span><strong>{person.phone || "Not provided"}</strong></div>
      <div className="payment-detail-row"><span>Joined</span><strong>{formatDate(person.createdAt)}</strong></div>
      <div className="payment-detail-row"><span>Last updated</span><strong>{formatDate(person.updatedAt)}</strong></div>
    </>}
  </Modal>;
}
