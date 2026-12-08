import { ArrowUpRight, MapPin, Package, Weight, Zap } from "lucide-react";

const statusColors = { booked: "blue", "in-transit": "orange", "out-for-delivery": "purple", delivered: "green", cancelled: "grey" };
export default function ParcelCard({ trackingId, destinationCity, weightKg, serviceType, status, charge, onCancel }) {
  return <article className="parcel-card">
    <header><span className="icon-box"><Package size={21}/></span><span className={"pill " + statusColors[status]}><i/>{status.replaceAll("-", " ")}</span></header>
    <div className="tracking">{trackingId}</div><h3><MapPin size={17}/>{destinationCity}</h3>
    <div className="parcel-meta"><span><Weight size={15}/>{weightKg} kg</span><span className={serviceType === "express" ? "express" : ""}>{serviceType === "express" && <Zap size={13}/>} {serviceType === "express" ? "EXPRESS" : "Standard"}</span></div>
    <footer><strong>₹{charge}</strong>{status === "booked" && <button className="text-button" onClick={() => onCancel(trackingId)}>Cancel<ArrowUpRight size={14}/></button>}</footer>
  </article>;
}
