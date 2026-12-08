import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, MapPin, Package, ReceiptText, Truck, Zap } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { api } from "../services/api";

export default function BookParcelPage() {
  const { token } = useAuth();
  const [hubs, setHubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ originHubId: "", destinationCity: "", weightKg: "", serviceType: "standard" });
  const [busy, setBusy] = useState(false), [error, setError] = useState(""), [saved, setSaved] = useState(null);
  useEffect(() => { api("/hubs").then(setHubs).catch(e => setError(e.message)).finally(() => setLoading(false)); }, []);
  const change = event => setForm({ ...form, [event.target.name]: event.target.value });
  const weight = Number(form.weightKg);
  const validWeight = weight >= 0.1 && weight <= 30;
  const estimate = validWeight ? Math.round((50 + 20 * weight) * (form.serviceType === "express" ? 1.5 : 1)) : null;
  async function submit(event) {
    event.preventDefault(); setError("");
    if (!form.destinationCity.trim() || !validWeight || !hubs.find(h => h._id === form.originHubId)?.isOperational) { setError("Enter a city, a valid weight and an operational hub."); return; }
    setBusy(true);
    try { setSaved(await api("/parcels", { method: "POST", token, body: { ...form, weightKg: weight } })); }
    catch (e) { setError(e.message); } finally { setBusy(false); }
  }
  if (saved) return <main className="workspace"><section className="success-card panel"><span className="success-icon"><Check/></span><h1>Parcel booked</h1><p>Your parcel to {saved.destinationCity} is ready for tracking.</p><div className="receipt"><small>TRACKING ID</small><strong>{saved.trackingId}</strong><span>Booking charge · ₹{saved.charge}</span></div><Link className="primary" to="/my-parcels">View my parcels <ArrowRight size={16}/></Link></section></main>;
  return <main className="workspace"><div className="eyebrow"><i/> CUSTOMER WORKSPACE</div><h1>Book a parcel</h1><p className="lead">Choose your origin hub and enter the shipment details.</p>
    <div className="booking-layout"><form className="panel form-panel" onSubmit={submit}><h2><Package/>Shipment details</h2>
      <label>Origin hub<select required name="originHubId" value={form.originHubId} onChange={change}><option value="">{loading ? "Loading hubs…" : "Select a hub"}</option>{hubs.map(h => <option key={h._id} value={h._id} disabled={!h.isOperational}>{h.name} · {h.isOperational ? "Operational" : "Closed"}</option>)}</select></label>
      <div className="two-fields"><label>Destination city<input required name="destinationCity" value={form.destinationCity} onChange={change} placeholder="e.g. Rajkot"/></label><label>Weight (kg)<input required type="number" min="0.1" max="30" step="any" name="weightKg" value={form.weightKg} onChange={change} placeholder="0.1–30"/></label></div>
      <fieldset><legend>Service type</legend><div className="services">{["standard","express"].map(s => <label key={s} className={form.serviceType === s ? "chosen" : ""}><input type="radio" name="serviceType" value={s} checked={form.serviceType === s} onChange={change}/>{s === "express" ? <Zap/> : <Truck/>}{s}</label>)}</div></fieldset>
      {error && <p className="notice error" role="alert">{error}</p>}<button disabled={busy || loading} className="primary">{busy ? "Booking…" : "Book parcel"}<ArrowRight size={17}/></button></form>
      <aside className="estimate"><ReceiptText/><h2>Charge estimate</h2><div className="estimate-total" aria-live="polite"><small>Estimated charge</small><strong>{estimate === null ? "—" : "₹" + estimate}</strong></div><dl><div><dt>Base fee</dt><dd>₹50</dd></div><div><dt>Weight rate</dt><dd>₹20 / kg</dd></div><div><dt>Service multiplier</dt><dd>{form.serviceType === "express" ? "1.5×" : "1×"}</dd></div></dl><p><MapPin size={15}/>Final charge confirmed at booking.</p></aside></div></main>;
}
