import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Navbar } from './Navbar.js';
import { CreateGroupModal } from '../groups/CreateGroupModal.js';

export const AppLayout: React.FC = () => {
  const [isCreateGroupOpen, setIsCreateGroupOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 font-sans">
      <Navbar onOpenCreateGroup={() => setIsCreateGroupOpen(true)} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Outlet />
      </main>

      <footer className="border-t border-slate-200/80 bg-white py-6 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <p>© {new Date().getFullYear()} SplitSmart. Engineered for precision and fairness.</p>
          <div className="flex items-center gap-4 text-slate-400">
            <span>Integer-safe arithmetic (Paise)</span>
            <span>•</span>
            <span>Greedy Debt Simplification</span>
            <span>•</span>
            <span>Real-time Analytics</span>
          </div>
        </div>
      </footer>

      <CreateGroupModal
        isOpen={isCreateGroupOpen}
        onClose={() => setIsCreateGroupOpen(false)}
      />
    </div>
  );
};
