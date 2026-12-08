import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import NavBar from "./NavBar";

export default function ProtectedRoute({ agentOnly = false, children }) {
  const { token, role } = useAuth();
  if (!token) return <Navigate to="/" replace/>;
  if (agentOnly && role !== "agent") return <Navigate to="/my-parcels" replace/>;
  if (!agentOnly && role === "agent") return <Navigate to="/agent" replace/>;
  return <><NavBar/>{children}</>;
}
