import { useState, useEffect } from "react";
import { ArrowRight, Building2, CircleDot, MapPin, Truck } from "lucide-react";
import { api } from "../services/api";
import { useAuth } from "../context/AuthContext";

export default function AgentPanel() {
  const { token } = useAuth();
  const [hubs, setHubs] = useState([]), [loading, setLoading] = useState(true);
  const [id, setId] = useState(""), [status, setStatus] = useState("in-transit");
  const [busy, setBusy] = useState(false), [error, setError] = useState(""), [success, setSuccess] = useState("");
  useEffect(() => { api("/hubs").then(setHubs).catch(e => setError(e.message)).finally(() => setLoading(false)); }, []);
  async function run(task) {
    setBusy(true); setError(""); setSuccess("");
    try { await task(); } catch (e) { setError(e.message); } finally { setBusy(false); }
  }
  function update(event) {
    event.preventDefault();
    run(async () => {
      const parcel = await api("/parcels/" + encodeURIComponent(id.trim()) + "/status", { token, method: "PATCH", body: { status } });
      setSuccess(parcel.trackingId + " updated to " + parcel.status + ".");
    });
  }
  function toggle(hub) {
    run(async () => {
      const updated = await api("/hubs/" + hub._id, { token, method: "PATCH", body: { isOperational: !hub.isOperational } });
      setHubs(list => list.map(h => h._id === updated._id ? updated : h));
      setSuccess(updated.name + (updated.isOperational ? " is now operational." : " is now closed."));
    });
  }
  return <main className="workspace"><div className="eyebrow"><i/> OPERATIONS WORKSPACE</div><h1>Agent dashboard</h1><p className="lead">Update delivery progress and manage regional hubs.</p>
    {success && <p className="notice" role="status">{success}</p>}{error && <p className="notice error" role="alert">{error}</p>}
    <div className="agent-layout"><form className="panel form-panel" onSubmit={update}><h2><Truck/>Parcel status</h2><label>Tracking ID or parcel ID<input required value={id} onChange={e => setId(e.target.value)} placeholder="Enter tracking or parcel ID"/></label><label>Next status<select value={status} onChange={e => setStatus(e.target.value)}>{["in-transit","out-for-delivery","delivered"].map(s => <option key={s} value={s}>{s.replaceAll("-", " ")}</option>)}</select></label><button disabled={busy} className="primary">Update status<ArrowRight size={16}/></button></form>
    <section className="panel form-panel"><h2><Building2/>Regional hubs</h2>{loading && <p role="status">Loading hubs…</p>}{hubs.map(h => <div className="hub-row" key={h._id}><MapPin size={20}/><div><strong>{h.name}</strong><small><CircleDot size={12}/>{h.isOperational ? "Operational" : "Closed"}</small></div><button type="button" role="switch" aria-checked={h.isOperational} aria-label={"Operational status for " + h.name} disabled={busy} className={"switch " + (h.isOperational ? "on" : "")} onClick={() => toggle(h)}><i/></button></div>)}</section></div></main>;
}
