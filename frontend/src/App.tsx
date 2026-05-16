import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Machines from './pages/Machines';
import MachineDetail from './pages/MachineDetail';
import Receipts from './pages/Receipts';
import ZReports from './pages/ZReports';
import Verification from './pages/Verification';
import StressTest from './pages/StressTest';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="machines" element={<Machines />} />
          <Route path="machines/:id" element={<MachineDetail />} />
          <Route path="receipts" element={<Receipts />} />
          <Route path="z-reports" element={<ZReports />} />
          <Route path="verify" element={<Verification />} />
          <Route path="stress-test" element={<StressTest />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
