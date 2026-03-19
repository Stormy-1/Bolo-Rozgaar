import { useState, useEffect, useCallback } from 'react';
import { quotesApi } from '../../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Loader2, IndianRupee, Send, Check, X } from 'lucide-react';
import { NegotiateModal } from './NegotiateModal';

/**
 * Shows a worker all their active negotiations where the CLIENT has sent a counter-offer.
 * The worker can then ACCEPT (take the job at client's price), DECLINE, or RE-NEGOTIATE 
 * (send another counter back to the client).
 */
export function MyNegotiations() {
    const { workerProfile } = useAuth();
    const workerId = workerProfile?._id;
    const toast = useToast();

    const [quotes, setQuotes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState('');
    const [reNegotiateJob, setReNegotiateJob] = useState(null);

    const fetchMyQuotes = useCallback(async () => {
        if (!workerId) return;
        setLoading(true);
        try {
            const data = await quotesApi.getMyQuotes();
            // Show ALL pending quotes — the worker can see both waiting-for-client and client-countered ones
            setQuotes(data.quotes || []);
        } catch (err) {
            console.error('Failed to fetch quotes:', err);
        } finally {
            setLoading(false);
        }
    }, [workerId]);

    useEffect(() => {
        fetchMyQuotes();
    }, [fetchMyQuotes]);

    const handleAccept = async (quoteId) => {
        setActionLoading(quoteId);
        try {
            await quotesApi.acceptByWorker(quoteId);
            toast.success("Job accepted! It's now assigned to you.");
            fetchMyQuotes();
        } catch (err) {
            toast.error('Failed to accept: ' + err.message);
        } finally {
            setActionLoading('');
        }
    };

    const handleDecline = async (quoteId) => {
        if (!window.confirm('Are you sure you want to decline this counter-offer?')) return;
        setActionLoading(quoteId);
        try {
            await quotesApi.reject(quoteId);
            toast.info('Counter-offer declined.');
            fetchMyQuotes();
        } catch (err) {
            toast.error('Failed to decline: ' + err.message);
        } finally {
            setActionLoading('');
        }
    };

    if (loading) {
        return (
            <div className="flex justify-center py-10">
                <Loader2 className="w-8 h-8 animate-spin" style={{ color: '#F97316' }} />
            </div>
        );
    }

    if (quotes.length === 0) {
        return (
            <div className="rounded-2xl p-8 text-center border" style={{ background: 'white', borderColor: '#E5E7EB' }}>
                <div className="text-4xl mb-3">💬</div>
                <div className="font-bold mb-1" style={{ color: '#374151' }}>No pending counter-offers</div>
                <p className="text-sm" style={{ color: '#9CA3AF' }}>When a client counters your quote it will appear here.</p>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            {quotes.map(q => {
                // Find the latest client entry in history
                const clientEntries = (q.negotiation_history || []).filter(h => h.by === 'client');
                const latestClient = clientEntries[clientEntries.length - 1];
                const workerEntries = (q.negotiation_history || []).filter(h => h.by === 'worker');
                const latestWorker = workerEntries[workerEntries.length - 1];

                return (
                    <div key={q._id} className="rounded-2xl border overflow-hidden" style={{ background: 'white', borderColor: '#BFDBFE' }}>
                        {/* Header */}
                        <div className="px-4 py-2.5 flex items-center gap-2" style={{ background: '#EFF6FF' }}>
                            <span className="text-blue-600 font-bold text-xs uppercase tracking-wider">💬 Client Counter-Offer</span>
                        </div>

                        <div className="p-4 space-y-4">
                            {/* Job info */}
                            <div>
                                <div className="text-sm font-bold" style={{ color: '#111827' }}>{q.job_description || 'Service Job'}</div>
                                {q.job_location && (
                                    <div className="text-xs mt-0.5" style={{ color: '#6B7280' }}>📍 {q.job_location}</div>
                                )}
                            </div>

                            {/* Price comparison */}
                            <div className="flex gap-3">
                                <div className="flex-1 rounded-xl p-3 text-center" style={{ background: '#FFF7ED' }}>
                                    <div className="text-xs font-bold mb-1" style={{ color: '#9CA3AF' }}>Your Quote</div>
                                    <div className="text-lg font-black" style={{ color: '#EA580C' }}>
                                        ₹{(latestWorker?.amount || q.amount).toLocaleString('en-IN')}
                                    </div>
                                </div>
                                <div className="flex-1 rounded-xl p-3 text-center" style={{ background: '#EFF6FF' }}>
                                    <div className="text-xs font-bold mb-1" style={{ color: '#9CA3AF' }}>Client's Budget</div>
                                    <div className="text-lg font-black" style={{ color: '#2563EB' }}>
                                        {latestClient
                                            ? `₹${latestClient.amount.toLocaleString('en-IN')}`
                                            : (q.job_budget && q.job_budget !== 'TBD' ? q.job_budget : 'Not set')}
                                    </div>
                                </div>
                            </div>

                            {/* Client note */}
                            {latestClient?.note && (
                                <div className="rounded-xl p-3 text-sm italic" style={{ background: '#F8FAFC', color: '#374151' }}>
                                    "{latestClient.note}"
                                </div>
                            )}

                            {/* Action Buttons */}
                            <div className="flex gap-2">
                                <button
                                    onClick={() => handleAccept(q._id)}
                                    disabled={actionLoading === q._id}
                                    className="flex-1 py-3 rounded-xl text-white font-bold flex items-center justify-center gap-1.5 active:scale-95 transition-all disabled:opacity-60"
                                    style={{ background: 'linear-gradient(135deg, #16A34A, #15803D)' }}>
                                    {actionLoading === q._id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                                    Accept ₹{(latestClient?.amount || q.amount).toLocaleString('en-IN')}
                                </button>

                                <button
                                    onClick={() => setReNegotiateJob({ ...q, _id: q.job_id?._id || q.job_id })}
                                    disabled={actionLoading === q._id}
                                    className="flex-1 py-3 rounded-xl font-bold flex items-center justify-center gap-1.5 active:scale-95 transition-all border"
                                    style={{ borderColor: '#3B82F6', color: '#2563EB' }}>
                                    <Send className="w-4 h-4" />
                                    Re-negotiate
                                </button>

                                <button
                                    onClick={() => handleDecline(q._id)}
                                    disabled={actionLoading === q._id}
                                    className="w-12 h-12 rounded-xl flex items-center justify-center active:scale-95 transition-all border"
                                    style={{ borderColor: '#FCA5A5', background: '#FFF5F5' }}>
                                    <X className="w-5 h-5" style={{ color: '#DC2626' }} />
                                </button>
                            </div>
                        </div>
                    </div>
                );
            })}

            {/* Re-negotiate modal — reuses NegotiateModal but with the job object */}
            {reNegotiateJob && (
                <NegotiateModal
                    job={reNegotiateJob}
                    workerId={workerId}
                    onClose={() => setReNegotiateJob(null)}
                    onComplete={fetchMyQuotes}
                />
            )}
        </div>
    );
}
