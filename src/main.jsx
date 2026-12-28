import { createRoot } from 'react-dom/client';
import { Analytics } from '@vercel/analytics/react';
import './index.css';
import { createBrowserRouter, createRoutesFromElements, Navigate, Route, RouterProvider } from 'react-router-dom';
import { Home, About, Community, Layout, Alumni, NotFound, Blogs, Eventspage, Resources, CodeSolsticeResults, DsaBattlegroundsBracket } from './pages/index.js';
import { UpcomingEvents, PastEvents, PastWorkshops } from './components/Events/index.js';

const router = createBrowserRouter(
    createRoutesFromElements(
        <>
            <Route element={<Layout />}>
                <Route path="/" element={<Home />} />
                <Route path="/home" element={<Home />} />
                <Route path="/about" element={<About />} />
                <Route path="/community" element={<Community />} />
                <Route path="/blogs" element={<Blogs />} />
                <Route path="/alumni" element={<Alumni />} />
                <Route path="/events" element={<Eventspage />}>
                    <Route path="" element={<UpcomingEvents />} />
                    <Route path="upcoming" element={<UpcomingEvents />} />
                    <Route path="past" element={<PastEvents />} />
                    <Route path="past-workshop" element={<PastWorkshops />} />
                </Route>
                <Route path="/codesolstice/round-1" element={<CodeSolsticeResults />} />
                <Route path="/dsa-battlegrounds/bracket" element={<DsaBattlegroundsBracket />} />
                <Route path="/codesolstice" element={<Navigate to="/codesolstice/round-1" replace />} />
                <Route path="/codesolstice/results" element={<Navigate to="/codesolstice/round-1" replace />} />
                <Route path="/codesolstice/round-2" element={<Navigate to="/codesolstice/round-1" replace />} />
                <Route path="/coldsolstice" element={<Navigate to="/codesolstice/round-1" replace />} />
                <Route path="/coldsolstice/round-1" element={<Navigate to="/codesolstice/round-1" replace />} />
                <Route path="/coldsolstice/round-2" element={<Navigate to="/codesolstice/round-1" replace />} />
                <Route path="/coldsolstice/results" element={<Navigate to="/codesolstice/round-1" replace />} />
                <Route path="/events/codesolstice" element={<Navigate to="/codesolstice/round-1" replace />} />
                <Route path="/events/codesolstice/round-1" element={<Navigate to="/codesolstice/round-1" replace />} />
                <Route path="/events/codesolstice/round-2" element={<Navigate to="/codesolstice/round-1" replace />} />
                <Route path="/events/codesolstice/results" element={<Navigate to="/codesolstice/round-1" replace />} />
                <Route path="/resources" element={<Resources />} />
            </Route>
            <Route path="*" element={<NotFound />} />
        </>
    )
);

createRoot(document.getElementById('root')).render(
    <>
        <RouterProvider router={router} />
        <Analytics />
    </>
);
