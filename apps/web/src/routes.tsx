import { BrowserRouter, Route, Routes } from "react-router-dom";
import { PageShell } from "./components/ui.js";
import { IntakePage } from "./pages/intake.js";
import { CareerPage, ComparePage, LandingPage, MyProfilePage, ProgramDetailPage, ProgramsPage } from "./pages/catalogue.js";
import { ResultsPage } from "./pages/results.js";
import { DesignPage, MethodPage, NotFoundPage } from "./pages/reference.js";
import { AdminPage } from "./pages/admin.js";

export function AppRouter() {
  return <BrowserRouter><PageShell><Routes>
    <Route path="/" element={<LandingPage />} />
    <Route path="/start" element={<IntakePage />} />
    <Route path="/results/:id" element={<ResultsPage />} />
    <Route path="/careers/:slug" element={<CareerPage />} />
    <Route path="/programs" element={<ProgramsPage />} />
    <Route path="/programs/:slug" element={<ProgramDetailPage />} />
    <Route path="/compare" element={<ComparePage />} />
    <Route path="/method" element={<MethodPage />} />
    <Route path="/me" element={<MyProfilePage />} />
    <Route path="/design" element={<DesignPage />} />
    <Route path="/admin/*" element={<AdminPage />} />
    <Route path="*" element={<NotFoundPage />} />
  </Routes></PageShell></BrowserRouter>;
}
