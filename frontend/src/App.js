import "@/App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Landing from "@/pages/Landing";
import Workspace from "@/pages/Workspace";
import PublicReport from "@/pages/PublicReport";
import { Toaster } from "@/components/ui/sonner";

function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/workspace" element={<Workspace />} />
          <Route path="/r/:id" element={<PublicReport />} />
        </Routes>
      </BrowserRouter>
      <Toaster
        theme="dark"
        position="top-right"
        toastOptions={{
          style: {
            background: "hsl(220 35% 12%)",
            border: "1px solid hsl(220 33% 21%)",
            color: "hsl(0 0% 100%)",
          },
        }}
      />
    </div>
  );
}

export default App;
