import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { LoadingBlock, PageShell } from './components/ui.js';

const IntakePage = lazy(() =>
  import('./pages/intake.js').then(({ IntakePage }) => ({ default: IntakePage })),
);
const CareerPage = lazy(() =>
  import('./pages/catalogue.js').then(({ CareerPage }) => ({ default: CareerPage })),
);
const ComparePage = lazy(() =>
  import('./pages/catalogue.js').then(({ ComparePage }) => ({ default: ComparePage })),
);
const LandingPage = lazy(() =>
  import('./pages/catalogue.js').then(({ LandingPage }) => ({ default: LandingPage })),
);
const MyProfilePage = lazy(() =>
  import('./pages/catalogue.js').then(({ MyProfilePage }) => ({ default: MyProfilePage })),
);
const ProgramDetailPage = lazy(() =>
  import('./pages/catalogue.js').then(({ ProgramDetailPage }) => ({ default: ProgramDetailPage })),
);
const ProgramsPage = lazy(() =>
  import('./pages/catalogue.js').then(({ ProgramsPage }) => ({ default: ProgramsPage })),
);
const ResultsPage = lazy(() =>
  import('./pages/results.js').then(({ ResultsPage }) => ({ default: ResultsPage })),
);
const DesignPage = lazy(() =>
  import('./pages/reference.js').then(({ DesignPage }) => ({ default: DesignPage })),
);
const MethodPage = lazy(() =>
  import('./pages/reference.js').then(({ MethodPage }) => ({ default: MethodPage })),
);
const NotFoundPage = lazy(() =>
  import('./pages/reference.js').then(({ NotFoundPage }) => ({ default: NotFoundPage })),
);
const AdminPage = lazy(() =>
  import('./pages/admin.js').then(({ AdminPage }) => ({ default: AdminPage })),
);
const DegreeFitPage = lazy(() =>
  import('./pages/degrees.js').then(({ DegreeFitPage }) => ({ default: DegreeFitPage })),
);

export function AppRouter() {
  return (
    <BrowserRouter>
      <PageShell>
        <Suspense fallback={<LoadingBlock label="Loading page" />}>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/start" element={<IntakePage />} />
            <Route path="/degree-fit" element={<DegreeFitPage />} />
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
          </Routes>
        </Suspense>
      </PageShell>
    </BrowserRouter>
  );
}
