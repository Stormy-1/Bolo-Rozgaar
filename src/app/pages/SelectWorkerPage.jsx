import React, { useState, useEffect } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router';
import { workersApi, jobsApi } from '../../lib/api';
import { Loader2, Star } from 'lucide-react';

export function SelectWorkerPage() {
    const { jobId } = useParams();
    const [searchParams] = useSearchParams();
    const skill = searchParams.get('skill') || '';
    const navigate = useNavigate();

    const [workers, setWorkers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [assigning, setAssigning] = useState(null);
    const [error, setError] = useState('');

    useEffect(() => {
        async function fetchData() {
            try {
                // Use the precise /nearby Math Score routing with generic lat/lng
                const filtered = await workersApi.getNearbySkill(0, 0, skill);
                setWorkers(filtered);
            } catch (err) {
                setError('Failed to fetch workers: ' + (err.message || String(err)));
                console.error("Worker fetch error:", err);
            } finally {
                setLoading(false);
            }
        }
        fetchData();
    }, [skill]);

    const handleAssign = async (workerId) => {
        setAssigning(workerId);
        try {
            await jobsApi.assign(jobId, workerId);
            navigate('/client');
        } catch (err) {
            alert('Failed to assign worker: ' + err.message);
            setAssigning(null);
        }
    };

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center py-24">
                <Loader2 className="w-8 h-8 animate-spin mb-3" style={{ color: '#F97316' }} />
                <p style={{ color: '#6B7280' }}>Finding matching {skill} professionals...</p>
            </div>
        );
    }

    return (
        <div className="max-w-4xl mx-auto px-4 py-8">
            <div className="mb-6 flex justify-between items-center">
                <div>
                    <h1 className="text-2xl font-bold" style={{ color: '#1E3A5F' }}>Select a {skill.charAt(0).toUpperCase() + skill.slice(1)}</h1>
                    <p className="text-sm mt-1" style={{ color: '#6B7280' }}>
                        Choose a professional for your newly posted job.
                    </p>
                </div>
                <button
                    onClick={() => navigate('/client')}
                    className="text-sm font-semibold hover:underline"
                    style={{ color: '#6B7280' }}
                >
                    Skip for now
                </button>
            </div>

            {error ? (
                <div className="p-4 bg-red-50 text-red-600 rounded-xl">{error}</div>
            ) : workers.length === 0 ? (
                <div className="text-center py-16 bg-gray-50 rounded-2xl border border-gray-100">
                    <p className="text-gray-500 mb-4">No available workers found for this skill at the moment.</p>
                    <button
                        onClick={() => navigate('/client')}
                        className="px-6 py-2.5 rounded-xl text-white font-semibold transition-all"
                        style={{ background: 'linear-gradient(135deg, #F97316, #EA580C)' }}
                    >
                        Go to My Jobs
                    </button>
                </div>
            ) : (
                <div className="flex flex-col gap-4">
                    {workers.map(worker => (
                        <div key={worker._id || worker.id} className="p-5 rounded-2xl border border-gray-100 bg-white hover:shadow-md transition-shadow">
                            <div className="flex gap-4 items-start flex-col sm:flex-row sm:items-center">
                                <div className="w-16 h-16 rounded-full flex-shrink-0 flex items-center justify-center text-white text-2xl font-bold shadow-sm"
                                    style={{ background: 'linear-gradient(135deg, #F97316, #EA580C)' }}>
                                    {worker.user_id?.name?.charAt(0) || 'W'}
                                </div>
                                <div className="flex-1 w-full">
                                    <div className="flex items-center gap-2 mb-1">
                                        <h3 className="font-bold text-lg text-gray-900">{worker.user_id?.name || 'Worker'}</h3>

                                        {/* Match Score Badge */}
                                        {worker.matchScore !== undefined && (
                                            <span className="ml-2 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-green-100 text-green-700 border border-green-200">
                                                <span className="text-green-600">✨</span>
                                                {(worker.matchScore * 100).toFixed(0)}% Match
                                            </span>
                                        )}
                                    </div>
                                    <div className="flex items-center gap-1 text-sm text-yellow-500 mt-1">
                                        <Star className="w-4 h-4 fill-current text-amber-500" />
                                        <span className="font-bold text-gray-700">{worker.rating_avg > 0 ? worker.rating_avg.toFixed(1) : 'New'}</span>
                                        <span className="text-gray-400">({worker.total_jobs_completed || 0} jobs)</span>
                                    </div>
                                    {worker.base_price > 0 && (
                                        <div className="text-sm text-gray-600 mt-1">Starting from ₹{worker.base_price}</div>
                                    )}
                                </div>
                                <div className="w-full sm:w-auto mt-2 sm:mt-0 sm:pl-4 sm:border-l border-gray-100 flex flex-col justify-center">
                                    <button
                                        onClick={() => handleAssign(worker._id || worker.id)}
                                        disabled={assigning === (worker._id || worker.id)}
                                        className="w-full sm:w-[150px] py-3 rounded-xl font-bold flex justify-center items-center gap-2 transition-all hover:opacity-90 shadow-sm"
                                        style={{
                                            background: assigning === (worker._id || worker.id) ? '#FED7AA' : 'linear-gradient(135deg, #2563EB, #1D4ED8)',
                                            color: 'white',
                                            opacity: assigning === (worker._id || worker.id) ? 0.7 : 1
                                        }}
                                    >
                                        {assigning === (worker._id || worker.id) ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Hire Worker'}
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
