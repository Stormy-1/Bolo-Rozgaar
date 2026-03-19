import { useState } from 'react';
import { X, IndianRupee, Send, Loader2, AlertCircle } from 'lucide-react';
import { quotesApi } from '../../../lib/api';
import { useToast } from '../../context/ToastContext';

export function NegotiateModal({ job, workerId, onClose, onComplete }) {
    const toast = useToast();
    const [amount, setAmount] = useState(String(job.total_amount || job.budget_estimate || ''));
    const [note, setNote] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!amount || Number(amount) <= 0) {
            setError('Please enter a valid amount.');
            return;
        }

        setLoading(true);
        setError('');
        try {
            await quotesApi.create({
                job_id: job._id,
                worker_id: workerId,
                amount: Number(amount),
                note: note.trim(),
                includes_material: false
            });
            toast.success('Counter-offer sent to customer!');
            if (onComplete) onComplete();
            onClose();
        } catch (err) {
            setError(err.message || 'Failed to send counter-offer.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center px-4 bg-black/60 backdrop-blur-sm">
            <div className="w-full max-w-md bg-white rounded-3xl overflow-hidden shadow-2xl">
                <div className="px-6 py-4 flex items-center justify-between border-b" style={{ borderColor: '#F3F4F6' }}>
                    <h3 className="font-bold text-lg" style={{ color: '#1E3A5F' }}>Send Counter-Offer</h3>
                    <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                        <X className="w-5 h-5" style={{ color: '#6B7280' }} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-5">
                    <div>
                        <label className="block text-sm font-bold mb-2" style={{ color: '#374151' }}>Your Proposed Amount</label>
                        <div className="relative">
                            <IndianRupee className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5" style={{ color: '#9CA3AF' }} />
                            <input
                                type="number"
                                value={amount}
                                onChange={(e) => setAmount(e.target.value)}
                                placeholder="e.g. 800"
                                className="w-full pl-12 pr-4 py-3.5 rounded-2xl border outline-none focus:ring-2 focus:ring-blue-100 transition-all text-lg font-bold"
                                style={{ borderColor: '#E5E7EB', color: '#111827' }}
                                autoFocus
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-bold mb-2" style={{ color: '#374151' }}>Note for Customer (Optional)</label>
                        <textarea
                            value={note}
                            onChange={(e) => setNote(e.target.value)}
                            placeholder="Explain why you're proposing this amount..."
                            rows={3}
                            className="w-full px-4 py-3 rounded-2xl border outline-none focus:ring-2 focus:ring-blue-100 transition-all resize-none text-sm"
                            style={{ borderColor: '#E5E7EB', color: '#374151' }}
                        />
                    </div>

                    {error && (
                        <div className="flex items-center gap-2 p-3 rounded-xl bg-red-50 border border-red-100">
                            <AlertCircle className="w-4 h-4 text-red-500" />
                            <span className="text-sm text-red-600">{error}</span>
                        </div>
                    )}

                    <div className="flex gap-3">
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 py-3.5 rounded-2xl border font-bold text-sm active:scale-95 transition-all"
                            style={{ borderColor: '#E5E7EB', color: '#6B7280' }}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={loading}
                            className="flex-[2] py-3.5 rounded-2xl text-white font-bold flex items-center justify-center gap-2 active:scale-95 transition-all disabled:opacity-60 shadow-lg shadow-blue-100"
                            style={{ background: 'linear-gradient(135deg, #2563EB, #1D4ED8)' }}
                        >
                            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
                            {loading ? 'Sending...' : 'Send Offer'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
