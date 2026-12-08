import { Link, NavLink } from "react-router-dom";
import { LayoutGrid, LogOut, PackagePlus, SlidersHorizontal } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import Brand from "./Brand";

export default function NavBar() {
  const { customer, role, logout } = useAuth();
  return <header className="top"><div className="nav-inner">
    <Link className="brand-link" to={role === "agent" ? "/agent" : "/my-parcels"} aria-label="SwiftParcel home"><Brand/></Link>
    <nav>{role === "agent" ? <NavLink to="/agent"><SlidersHorizontal size={17}/>Agent panel</NavLink> : <>
      <NavLink to="/my-parcels"><LayoutGrid size={17}/>My parcels</NavLink><NavLink to="/book"><PackagePlus size={17}/>Book a parcel</NavLink></>}</nav>
    <div className="profile"><span className="avatar">{customer.name.slice(0,1).toUpperCase()}</span><span>{customer.name}</span><button className="icon-button" title="Sign out" aria-label="Sign out" onClick={logout}><LogOut size={18}/></button></div>
  </div></header>;
}
