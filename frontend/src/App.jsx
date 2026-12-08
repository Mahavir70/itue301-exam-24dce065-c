import React, { Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute";
import LoginPage from "./pages/LoginPage";
import BookParcelPage from "./pages/BookParcelPage";
import MyParcelsPage from "./pages/MyParcelsPage";
const AgentPanel = React.lazy(() => import("./pages/AgentPanel"));

export default function App() {
  return <Routes>
    <Route path="/" element={<LoginPage/>}/>
    <Route path="/book" element={<ProtectedRoute><BookParcelPage/></ProtectedRoute>}/>
    <Route path="/my-parcels" element={<ProtectedRoute><MyParcelsPage/></ProtectedRoute>}/>
    <Route path="/agent" element={<ProtectedRoute agentOnly><Suspense fallback={<p className="workspace" role="status">Loading agent tools…</p>}><AgentPanel/></Suspense></ProtectedRoute>}/>
    <Route path="*" element={<Navigate to="/" replace/>}/>
  </Routes>;
}
