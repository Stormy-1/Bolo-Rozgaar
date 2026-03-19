import { useState, useCallback, createContext, useContext } from 'react';

// ─── Toast Context ──────────────────────────────────────────────────────────
const ToastContext = createContext(null);

export function useToast() {
    const ctx = useContext(ToastContext);
    if (!ctx) throw new Error('useToast must be used inside <ToastProvider>');
    return ctx;
}

// ─── Provider ───────────────────────────────────────────────────────────────
export function ToastProvider({ children }) {
    const [toasts, setToasts] = useState([]);

    const toast = useCallback((message, type = 'info', duration = 3500) => {
        const id = Date.now() + Math.random();
        setToasts(prev => [...prev, { id, message, type }]);
        setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), duration);
    }, []);

    // Convenience helpers
    toast.success = (msg) => toast(msg, 'success');
    toast.error = (msg) => toast(msg, 'error');
    toast.info = (msg) => toast(msg, 'info');

    const STYLE = {
        success: { bg: '#DCFCE7', border: '#86EFAC', color: '#15803D', icon: '✅' },
        error: { bg: '#FEE2E2', border: '#FCA5A5', color: '#DC2626', icon: '❌' },
        info: { bg: '#DBEAFE', border: '#93C5FD', color: '#1D4ED8', icon: 'ℹ️' },
    };

    return (
        <ToastContext.Provider value={toast}>
            {children}
            {/* Toast container */}
            <div style={{
                position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)',
                zIndex: 9999, display: 'flex', flexDirection: 'column-reverse', gap: 10,
                alignItems: 'center', pointerEvents: 'none',
                width: '90vw', maxWidth: 400
            }}>
                {toasts.map(t => {
                    const s = STYLE[t.type] || STYLE.info;
                    return (
                        <div key={t.id} style={{
                            background: s.bg,
                            border: `1.5px solid ${s.border}`,
                            color: s.color,
                            borderRadius: 14,
                            padding: '12px 18px',
                            fontWeight: 600,
                            fontSize: 14,
                            display: 'flex',
                            alignItems: 'center',
                            gap: 10,
                            boxShadow: '0 4px 20px rgba(0,0,0,0.12)',
                            pointerEvents: 'auto',
                            width: '100%',
                            animation: 'slideUp 0.25s ease',
                        }}>
                            <span style={{ fontSize: 18 }}>{s.icon}</span>
                            <span>{t.message}</span>
                        </div>
                    );
                })}
            </div>
            <style>{`
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(16px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>
        </ToastContext.Provider>
    );
}
