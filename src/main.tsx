import React from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class AppErrorBoundary extends React.Component<{children: React.ReactNode}, ErrorBoundaryState> {
  constructor(props: {children: React.ReactNode}) {
    super(props);
    this.state = {hasError: false, message: ''};
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    const msg = error instanceof Error ? error.message : String(error || 'Unknown error');
    return {hasError: true, message: msg};
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen w-full bg-[#0b0d11] text-[#f3f4f6] flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-xl border border-white/15 bg-[#141923] p-6 shadow-2xl text-center space-y-4">
            <h1 className="text-xl font-bold text-amber-400">เกิดข้อผิดพลาดในการแสดงผล</h1>
            <p className="text-sm text-slate-300 break-words">{this.state.message || 'กรุณารีเฟรชหน้าเว็บใหม่อีกครั้ง'}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm cursor-pointer"
            >
              รีโหลดหน้าเว็บ
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <App />
  </AppErrorBoundary>,
);
