import React from "react";
import "./App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import axios from "axios";

// Import components
import PlatformAdmin from "./components/PlatformAdmin";
import AgencyAdmin from "./components/AgencyAdmin";
import PublicSite from "./components/PublicSite";
import ActivateAccount from "./components/ActivateAccount";

// API Configuration
const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API = `${BACKEND_URL}/api`;

// Configure axios defaults
axios.defaults.baseURL = API;

function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <Routes>
          {/* Platform Admin Routes */}
          <Route path="/admin/*" element={<PlatformAdmin />} />
          
          {/* Agency Admin Routes - Changed to avoid conflict */}
          <Route path="/agency-admin/*" element={<AgencyAdmin />} />
          
          {/* Account Activation */}
          <Route path="/activate" element={<ActivateAccount />} />
          
          {/* Public Site Routes */}
          <Route path="/*" element={<PublicSite />} />
        </Routes>
      </BrowserRouter>
    </div>
  );
}

export default App;