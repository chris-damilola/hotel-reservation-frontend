import { Link } from "react-router-dom";
import { MapPin, ArrowUpRight } from "lucide-react";
import { Stars } from "./Shared.jsx";

const covers = [
  "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=960&q=85",
  "https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=960&q=85",
  "https://images.unsplash.com/photo-1582719508461-905c673771fd?auto=format&fit=crop&w=960&q=85",
  "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=960&q=85",
];

export function hotelCover(hotel, index = 0) {
  return hotel?.images?.[0] || covers[index % covers.length];
}

export default function HotelCard({ hotel, index = 0 }) {
  const availableRooms = (hotel.rooms || []).filter((room) => room.status === "AVAILABLE");
  const hotelRating = Math.max(0, Math.min(5, Math.round(Number(hotel.starRating) || 3)));
  const guestRating = Number(hotel.averageRating || 0);
  const totalReviews = Number(hotel.totalReviews || 0);
  const hasGuestRating = totalReviews > 0 && Number.isFinite(guestRating);
  return (
    <article className="hotel-card">
      <Link to={`/hotels/${hotel.id}`} className="hotel-card-image-wrap" aria-label={`View ${hotel.name}`}>
        <img className="hotel-card-image" src={hotelCover(hotel, index)} alt={hotel.name} loading="lazy" />
        <span className="hotel-stars-overlay" title={`${hotelRating} star hotel`}><Stars rating={hotelRating} size={14} /></span>
        <span className="image-arrow"><ArrowUpRight size={17} /></span>
      </Link>
      <div className="hotel-card-body">
        <div className="hotel-card-location"><MapPin size={14} />{[hotel.city, hotel.country].filter(Boolean).join(", ")}</div>
        <div className="hotel-card-title-row"><h3><Link to={`/hotels/${hotel.id}`}>{hotel.name}</Link></h3>{hasGuestRating ? <span className="hotel-rating"><span>★</span> {guestRating.toFixed(1)}</span> : <span className="hotel-rating hotel-rating-empty">No reviews</span>}</div>
        <p className="hotel-card-description">{hotel.description || "A considered stay, made for slowing down and settling in."}</p>
        <div className="hotel-card-bottom"><div className="hotel-amenities">{(hotel.amenities || []).slice(0, 2).map((amenity) => <span key={amenity}>{amenity}</span>)}</div><span className="rooms-count">{availableRooms.length || "—"} rooms</span></div>
      </div>
    </article>
  );
}

export function HotelRating({ rating, label }) {
  return <div className="rating-line"><Stars rating={rating} /><span>{Number(rating || 0).toFixed(1)}{label ? ` · ${label}` : ""}</span></div>;
}
