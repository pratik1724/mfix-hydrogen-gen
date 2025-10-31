import { useState, useEffect } from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import SimulationDashboard from "@/components/SimulationDashboard";
import { Toaster } from "@/components/ui/sonner";

function App() {
  return (
    <div className="App">
      <Toaster position="top-right" richColors />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<SimulationDashboard />} />
        </Routes>
      </BrowserRouter>
    </div>
  );
}

export default App;
