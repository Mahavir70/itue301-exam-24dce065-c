import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCheck, ListFilter, Package, PackageOpen, Plus, Truck } from "lucide-react";
import ParcelCard from "../components/ParcelCard";
import { useAuth } from "../context/AuthContext";
import { api } from "../services/api";

export default function MyParcelsPage() {
  const { token } = useAuth();
  const [parcels, setParcels] = useState([]), [loading, setLoading] = useState(true), [error, setError] = useState("");
  const [filter, setFilter] = useState("All"), [retry, setRetry] = useState(0);
  const [action, setAction] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setLoading(true); setError("");
      try { setParcels(await api("/parcels/my", { token, signal: controller.signal })); }
      catch (e) { if (!controller.signal.aborted && e.status !== 401) setError("Unable to load your parcels. Please try again."); }
      finally { if (!controller.signal.aborted) setLoading(false); }
    }
    load(); return () => controller.abort();
  }, [token, retry]);
  async function cancel(trackingId) {
    const parcel = parcels.find(p => p.trackingId === trackingId);
    try {
      const updated = await api("/parcels/" + parcel._id + "/cancel", { method: "PATCH", token });
      setParcels(current => current.map(p => p._id === updated._id ? updated : p));
      setAction("Cancelled " + trackingId + ".");
    } catch (e) { setAction(e.message); }
  }
  const matches = parcels.filter(p => filter === "All" || p.status === filter);
  const metrics = [
    ["Total parcels", parcels.length, Package, "teal"],
    ["On the move", parcels.filter(p => ["in-transit","out-for-delivery"].includes(p.status)).length, Truck, "amber"],
    ["Delivered", parcels.filter(p => p.status === "delivered").length, CheckCheck, "violet"]
  ];
  return <main className="workspace"><div className="eyebrow"><i/> CUSTOMER WORKSPACE</div><div className="page-head"><div><h1>My parcels</h1><p className="lead">Track your shipments from booking to delivery.</p></div><Link className="primary" to="/book"><Plus size={17}/>Book a parcel</Link></div>
    {loading ? <p role="status" className="panel notice">Loading your parcels…</p> : error ? <div className="notice error" role="alert">{error} <button onClick={() => setRetry(retry + 1)}>Retry</button></div> : <>
      <div className="metric-grid">{metrics.map(([label, count, Icon, color]) => <section className="metric" key={label}><span className={"metric-icon " + color}><Icon/></span><div><small>{label}</small><strong>{count}</strong></div></section>)}</div>
      <div className="list-head"><h2>Shipment overview</h2><label className="filter"><ListFilter size={16}/><select aria-label="Filter by status" value={filter} onChange={e => setFilter(e.target.value)}>{["All","booked","in-transit","out-for-delivery","delivered","cancelled"].map(s => <option key={s} value={s}>{s === "All" ? "All statuses" : s.replaceAll("-", " ")}</option>)}</select></label></div>
      {action && <p role="status" className="notice">{action}</p>}
      {matches.length ? <div className="parcel-grid">{matches.map(p => <ParcelCard key={p._id} trackingId={p.trackingId} destinationCity={p.destinationCity} weightKg={p.weightKg} serviceType={p.serviceType} status={p.status} charge={p.charge} onCancel={cancel}/>)}</div> : <div className="empty"><PackageOpen size={36}/><h3>{parcels.length ? "No matching shipments" : "Your first shipment starts here"}</h3>{parcels.length ? <button className="text-button" onClick={() => setFilter("All")}>Show all parcels</button> : <Link to="/book">Book a parcel</Link>}</div>}
    </>}</main>;
}
