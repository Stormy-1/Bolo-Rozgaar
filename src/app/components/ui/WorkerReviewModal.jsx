import React, { useState } from 'react';
import { Star, X } from 'lucide-react';
import { apiCall, getToken } from '../../../lib/api';

export function WorkerReviewModal({ isOpen, onClose, workerId, jobId, workerName }) {
    const [ratings, setRatings] = useState({
        friendliness_rating: 0,
        punctuality_rating: 0,
        skill_rating: 0,
    });
    const [reviewText, setReviewText] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');

    if (!isOpen) return null;

    const handleStarClick = (category, value) => {
        setRatings(prev => ({ ...prev, [category]: value }));
    };

    const handleSubmit = async () => {
        // Validate that all ratings have at least 1 star
        if (!ratings.friendliness_rating || !ratings.punctuality_rating || !ratings.skill_rating) {
            setError('Please provide a rating for all categories.');
            return;
        }

        setSubmitting(true);
        setError('');

        try {
            await apiCall('POST', '/ratings', {
                job_id: jobId,
                worker_id: workerId,
                punctuality_rating: ratings.punctuality_rating,
                friendliness_rating: ratings.friendliness_rating,
                skill_rating: ratings.skill_rating,
                review_text: reviewText
            }, getToken());

            onClose(true); // pass true to indicate a successful submission
        } catch (err) {
            setError(err.message || 'Failed to submit review');
        } finally {
            setSubmitting(false);
        }
    };

    const RatingRow = ({ label, category }) => {
        return (
            <div className="flex items-center justify-between py-2">
                <span className="text-sm font-medium text-gray-700">{label}</span>
                <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                        <button
                            key={star}
                            onClick={() => handleStarClick(category, star)}
                            className="p-1 focus:outline-none transition-transform hover:scale-110"
                        >
                            <Star
                                className={`w-6 h-6 ${ratings[category] >= star ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'}`}
                            />
                        </button>
                    ))}
                </div>
            </div>
        );
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 animate-in fade-in duration-200">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden flex flex-col max-h-[90vh]">
                {/* Header */}
                <div className="flex items-center justify-between p-4 border-b border-gray-100 bg-orange-50">
                    <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                        <Star className="w-5 h-5 text-orange-500 fill-orange-500" />
                        Rate {workerName || 'Worker'}
                    </h2>
                    <button
                        onClick={() => onClose(false)}
                        className="p-1 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 transition-colors"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Content */}
                <div className="p-6 overflow-y-auto">
                    <p className="text-sm text-gray-600 mb-6 text-center">
                        How was your experience working with {workerName || 'this worker'}? Your feedback helps maintain quality service!
                    </p>

                    <div className="space-y-2 mb-6 p-4 bg-gray-50 rounded-xl">
                        <RatingRow label="Friendliness & Behavior" category="friendliness_rating" />
                        <RatingRow label="Punctuality & Timing" category="punctuality_rating" />
                        <RatingRow label="Skill & Quality of Work" category="skill_rating" />
                    </div>

                    <div className="space-y-2 mb-2">
                        <label className="text-sm font-medium text-gray-700">Any additional comments? (Optional)</label>
                        <textarea
                            className="w-full border border-gray-200 rounded-xl p-3 text-sm min-h-[80px] focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition-all"
                            placeholder="Tell us what you loved or how they can improve..."
                            value={reviewText}
                            onChange={(e) => setReviewText(e.target.value)}
                        />
                    </div>

                    {error && <p className="text-red-500 text-sm mt-2 text-center animate-pulse">{error}</p>}
                </div>

                {/* Footer */}
                <div className="p-4 border-t border-gray-100 bg-gray-50 flex justify-end gap-3">
                    <button
                        onClick={() => onClose(false)}
                        className="px-4 py-2 text-sm font-medium text-gray-600 hover:text-gray-800 transition-colors"
                        disabled={submitting}
                    >
                        Skip for now
                    </button>
                    <button
                        onClick={handleSubmit}
                        disabled={submitting}
                        className="px-6 py-2 bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white rounded-xl text-sm font-bold shadow-md shadow-orange-500/20 transition-all active:scale-95 disabled:opacity-70 flex items-center gap-2"
                    >
                        {submitting ? 'Submitting...' : 'Submit Review'}
                    </button>
                </div>
            </div>
        </div>
    );
}
