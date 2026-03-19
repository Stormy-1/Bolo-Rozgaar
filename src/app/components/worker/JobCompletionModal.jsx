import { useState, useCallback } from 'react';
import { X, Camera, Star, Loader2, CheckCircle } from 'lucide-react';
import { workerDashboardApi, ratingsApi } from '../../../lib/api';
import { useToast } from '../../context/ToastContext';

export function JobCompletionModal({ job, workerId, onClose, onComplete }) {
  const toast = useToast();
  const [step, setStep] = useState(1); // 1=photo, 2=rate, 3=review, 4=confirm
  const [photoFile, setPhotoFile] = useState(null);
  const [rating, setRating] = useState(0);
  const [reviewText, setReviewText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = useCallback(async () => {
    setSubmitting(true);
    try {
      // 1. Complete the job
      await workerDashboardApi.completeJob(job._id);

      // 2. Submit rating
      await ratingsApi.submit({
        job_id: job._id,
        worker_id: workerId,
        customer_id: job.customer_id?._id || job.customer_id,
        overall_rating: rating,
        punctuality_rating: rating,
        friendliness_rating: rating,
        skill_rating: rating,
        pricing_rating: rating,
        review_text: reviewText,
      });

      onComplete?.();
      onClose();
    } catch (err) {
      toast.error('Failed to complete job: ' + err.message);
    } finally {
      setSubmitting(false);
    }
  }, [job, workerId, rating, reviewText, onComplete, onClose]);

  const steps = [
    { num: 1, label: 'Photo' },
    { num: 2, label: 'Rate' },
    { num: 3, label: 'Review' },
    { num: 4, label: 'Confirm' },
  ];

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.7)' }}>
      <div className="rounded-2xl w-full max-w-md overflow-hidden" style={{ background: 'white' }}>
        {/* Header */}
        <div className="p-4 flex items-center justify-between" style={{ background: 'linear-gradient(135deg, #16A34A, #15803D)' }}>
          <h3 className="font-bold text-white text-lg">✅ Complete Job</h3>
          <button onClick={onClose}><X className="w-5 h-5 text-white" /></button>
        </div>

        {/* Step Indicator */}
        <div className="flex items-center justify-center gap-2 py-3 px-4" style={{ background: '#F0FDF4' }}>
          {steps.map((s) => (
            <div key={s.num} className="flex items-center gap-1.5">
              <div
                className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold"
                style={{
                  background: step >= s.num ? '#16A34A' : '#E5E7EB',
                  color: step >= s.num ? 'white' : '#9CA3AF',
                }}
              >
                {step > s.num ? '✓' : s.num}
              </div>
              <span className="text-xs font-medium hidden sm:block" style={{ color: step >= s.num ? '#16A34A' : '#9CA3AF' }}>
                {s.label}
              </span>
              {s.num < 4 && <div className="w-6 h-0.5 rounded-full" style={{ background: step > s.num ? '#16A34A' : '#E5E7EB' }} />}
            </div>
          ))}
        </div>

        <div className="p-5">
          {/* Step 1: Photo */}
          {step === 1 && (
            <div className="space-y-4">
              <h4 className="font-bold text-lg" style={{ color: '#111827' }}>📷 Upload Work Photo</h4>
              <p className="text-sm" style={{ color: '#6B7280' }}>Take a photo of your completed work.</p>
              <label className="block cursor-pointer">
                <div
                  className="rounded-2xl border-2 border-dashed p-10 text-center transition-all"
                  style={{ borderColor: photoFile ? '#16A34A' : '#E5E7EB' }}
                >
                  {photoFile ? (
                    <div>
                      <Camera className="w-10 h-10 mx-auto mb-2" style={{ color: '#16A34A' }} />
                      <p className="font-bold text-sm" style={{ color: '#16A34A' }}>{photoFile.name}</p>
                      <p className="text-xs mt-1" style={{ color: '#9CA3AF' }}>Tap to change</p>
                    </div>
                  ) : (
                    <div>
                      <Camera className="w-10 h-10 mx-auto mb-2" style={{ color: '#9CA3AF' }} />
                      <p className="font-bold" style={{ color: '#374151' }}>Select Photo</p>
                      <p className="text-xs mt-1" style={{ color: '#9CA3AF' }}>JPG, PNG up to 10MB</p>
                    </div>
                  )}
                </div>
                <input type="file" accept="image/*" onChange={(e) => setPhotoFile(e.target.files?.[0] || null)} className="hidden" />
              </label>
              <button
                onClick={() => setStep(2)}
                className="w-full py-3.5 rounded-xl text-white font-bold text-base active:scale-95 transition-all"
                style={{ background: 'linear-gradient(135deg, #16A34A, #15803D)' }}
              >
                Next →
              </button>
            </div>
          )}

          {/* Step 2: Rate */}
          {step === 2 && (
            <div className="space-y-4">
              <h4 className="font-bold text-lg" style={{ color: '#111827' }}>⭐ Rate Customer</h4>
              <p className="text-sm" style={{ color: '#6B7280' }}>How was your experience with this customer?</p>
              <div className="flex items-center justify-center gap-3 py-4">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} onClick={() => setRating(n)} className="active:scale-110 transition-transform">
                    <Star
                      className="w-12 h-12"
                      style={{ color: n <= rating ? '#F59E0B' : '#E5E7EB' }}
                      fill={n <= rating ? '#F59E0B' : 'none'}
                    />
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <button onClick={() => setStep(1)} className="flex-1 py-3 rounded-xl border font-semibold" style={{ borderColor: '#E5E7EB', color: '#6B7280' }}>← Back</button>
                <button
                  onClick={() => setStep(3)}
                  disabled={!rating}
                  className="flex-1 py-3 rounded-xl text-white font-bold disabled:opacity-50"
                  style={{ background: 'linear-gradient(135deg, #16A34A, #15803D)' }}
                >
                  Next →
                </button>
              </div>
            </div>
          )}

          {/* Step 3: Review */}
          {step === 3 && (
            <div className="space-y-4">
              <h4 className="font-bold text-lg" style={{ color: '#111827' }}>✍️ Short Review</h4>
              <p className="text-sm" style={{ color: '#6B7280' }}>Write a brief review about the customer (optional).</p>
              <textarea
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                placeholder="e.g. Good customer, friendly..."
                rows={3}
                className="w-full px-4 py-3 rounded-xl border outline-none resize-none text-base"
                style={{ borderColor: '#E5E7EB' }}
              />
              <div className="flex gap-2">
                <button onClick={() => setStep(2)} className="flex-1 py-3 rounded-xl border font-semibold" style={{ borderColor: '#E5E7EB', color: '#6B7280' }}>← Back</button>
                <button
                  onClick={() => setStep(4)}
                  className="flex-1 py-3 rounded-xl text-white font-bold"
                  style={{ background: 'linear-gradient(135deg, #16A34A, #15803D)' }}
                >
                  Next →
                </button>
              </div>
            </div>
          )}

          {/* Step 4: Confirm */}
          {step === 4 && (
            <div className="space-y-4">
              <h4 className="font-bold text-lg" style={{ color: '#111827' }}>✅ Confirm Completion</h4>
              <div className="p-4 rounded-xl space-y-2" style={{ background: '#F0FDF4', border: '1px solid #86EFAC' }}>
                <div className="flex items-center gap-2 text-sm">
                  <CheckCircle className="w-4 h-4" style={{ color: '#16A34A' }} />
                  <span style={{ color: '#111827' }}>Photo uploaded: {photoFile ? '✅' : '⏳ Skipped'}</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <CheckCircle className="w-4 h-4" style={{ color: '#16A34A' }} />
                  <span style={{ color: '#111827' }}>Rating: {rating}/5 ⭐</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <CheckCircle className="w-4 h-4" style={{ color: '#16A34A' }} />
                  <span style={{ color: '#111827' }}>Review: {reviewText || 'None'}</span>
                </div>
              </div>

              <button
                className="w-full py-3.5 rounded-xl border font-bold text-base active:scale-95 transition-all mb-2"
                style={{ borderColor: '#16A34A', color: '#16A34A' }}
              >
                💰 Confirm Payment Received
              </button>

              <div className="flex gap-2">
                <button onClick={() => setStep(3)} className="flex-1 py-3 rounded-xl border font-semibold" style={{ borderColor: '#E5E7EB', color: '#6B7280' }}>← Back</button>
                <button
                  onClick={handleSubmit}
                  disabled={submitting}
                  className="flex-1 py-3.5 rounded-xl text-white font-bold text-base flex items-center justify-center gap-2 disabled:opacity-60 active:scale-95 transition-all"
                  style={{ background: 'linear-gradient(135deg, #16A34A, #15803D)' }}
                >
                  {submitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <CheckCircle className="w-5 h-5" />}
                  {submitting ? 'Submitting...' : 'Complete Job'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
