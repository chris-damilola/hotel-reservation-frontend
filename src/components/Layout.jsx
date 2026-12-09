import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { Menu, X, LogOut, UserRound, LayoutDashboard, CalendarDays, Building2, CreditCard, Shield, Compass } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";

function roleLinks(role) {
  if (role === "ADMIN") return [
    { to: "/dashboard", label: "Overview", icon: LayoutDashboard },
    { to: "/manage/hotels", label: "Hotels", icon: Building2 },
    { to: "/manage/bookings", label: "Bookings", icon: CalendarDays },
    { to: "/admin/users", label: "Users", icon: Shield },
  ];
  if (role === "MANAGER") return [
    { to: "/dashboard", label: "Overview", icon: LayoutDashboard },
    { to: "/manage/hotels", label: "My hotels", icon: Building2 },
    { to: "/manage/bookings", label: "Bookings", icon: CalendarDays },
  ];
  return [
    { to: "/my-bookings", label: "My bookings", icon: CalendarDays },
    { to: "/my-payments", label: "Payments", icon: CreditCard },
    { to: "/account", label: "My account", icon: UserRound },
  ];
}

export default function Layout({ children }) {
  const { user, signOut } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();
  const links = user ? roleLinks(user.role) : [];

  async function handleSignOut() {
    await signOut();
    setMenuOpen(false);
    navigate("/");
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <Link className="brand" to="/" onClick={() => setMenuOpen(false)}>
          <span className="brand-icon">s</span><span>stayora<span className="brand-period">.</span></span>
        </Link>
        <button className="icon-button mobile-menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle navigation">{menuOpen ? <X /> : <Menu />}</button>
        <nav className={`top-nav ${menuOpen ? "top-nav-open" : ""}`}>
          <NavLink to="/" end onClick={() => setMenuOpen(false)}><Compass size={16} /> Explore stays</NavLink>
          {links.map(({ to, label, icon: Icon }) => <NavLink key={to} to={to} onClick={() => setMenuOpen(false)}><Icon size={16} />{label}</NavLink>)}
          {user ? <>
            <Link className="user-chip" to="/account" onClick={() => setMenuOpen(false)}><span className="avatar">{user.firstName?.[0]}{user.lastName?.[0]}</span><span>{user.firstName}</span></Link>
            <button className="button button-quiet button-small signout-button" onClick={handleSignOut}><LogOut size={15} /> Sign out</button>
          </> : <div className="nav-auth"><Link to="/auth" className="nav-login" onClick={() => setMenuOpen(false)}>Log in</Link><Link to="/auth?mode=register" className="button button-dark button-small" onClick={() => setMenuOpen(false)}>Get started</Link></div>}
        </nav>
      </header>
      <main className="main-content">{children}</main>
      <footer className="site-footer">
        <Link className="brand brand-footer" to="/"><span className="brand-icon">s</span><span>stayora<span className="brand-period">.</span></span></Link>
        <span>Find a little more room for the good stuff.</span>
        <span>© {new Date().getFullYear()} Stayora</span>
      </footer>
    </div>
  );
}
