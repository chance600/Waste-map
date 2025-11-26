import React from 'react';
import Dashboard from './components/Dashboard';

const App: React.FC = () => {
  return (
    <div className="antialiased text-slate-100 bg-nexus-900 h-screen w-screen overflow-hidden">
      <Dashboard />
    </div>
  );
};

export default App;
