import { useState, useEffect, useCallback } from 'react';
import {
  Loader2, UserCircle, CheckCircle, XCircle, IndianRupee,
  FileText, Upload, ToggleLeft, ToggleRight, Save, Briefcase
} from 'lucide-react';
import { workersApi, professionsApi } from '../../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export function WorkerProfile() {
  const { user, workerProfile, refreshProfile } = useAuth();
  const workerId = workerProfile?._id;
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [worker, setWorker] = useState(null);
  const [description, setDescription] = useState('');
  const [basePrice, setBasePrice] = useState('');
  const [professionId, setProfessionId] = useState('');
  const [professions, setProfessions] = useState([]);
  const [saving, setSaving] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [docType, setDocType] = useState('');
  const [docNumber, setDocNumber] = useState('');
  const [addingDoc, setAddingDoc] = useState(false);

  const fetchWorker = useCallback(async () => {
    if (!workerId) return;
    setLoading(true);
    try {
      const [workerData, professionsData] = await Promise.all([
        workersApi.getById(workerId),
        professionsApi.getAll()
      ]);
      setWorker(workerData);
      setDescription(workerData.description || '');
      setBasePrice(String(workerData.base_price || ''));
      setProfessionId(workerData.profession_id?._id || workerData.profession_id || '');
      setProfessions(Array.isArray(professionsData) ? professionsData : []);
    } catch (err) {
      console.error('Profile fetch error:', err);
    } finally {
      setLoading(false);
    }
  }, [workerId]);

  useEffect(() => {
    fetchWorker();
  }, [fetchWorker]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await workersApi.update(workerId, {
        description,
        base_price: Number(basePrice) || 0,
        profession_id: professionId || null,
      });
      if (refreshProfile) await refreshProfile();
      toast.success('Profile updated!');
    } catch (err) {
      toast.error('Failed to update: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleAvailability = async () => {
    if (!worker) return;
    setToggling(true);
    try {
      const newStatus = worker.availability_status === 'available' ? 'offline' : 'available';
      await workersApi.updateAvailability(workerId, newStatus);
      if (refreshProfile) await refreshProfile();
      setWorker({ ...worker, availability_status: newStatus });
    } catch (err) {
      toast.error('Failed to toggle availability: ' + err.message);
    } finally {
      setToggling(false);
    }
  };

  const handleAddDocument = async () => {
    if (!docType || !docNumber) return;
    setAddingDoc(true);
    try {
      await workersApi.addDocument(workerId, {
        document_type: docType,
        document_number: docNumber,
        verified_status: false,
        uploaded_at: new Date(),
      });
      if (refreshProfile) await refreshProfile();
      setDocType('');
      setDocNumber('');
      fetchWorker();
      toast.success('Document uploaded!');
    } catch (err) {
      toast.error('Failed to add document: ' + err.message);
    } finally {
      setAddingDoc(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <Loader2 className="w-10 h-10 animate-spin mb-3" style={{ color: '#F97316' }} />
        <p className="text-base font-medium" style={{ color: '#6B7280' }}>Loading profile...</p>
      </div>
    );
  }

  if (!worker) {
    return (
      <div className="px-4 pt-8 text-center">
        <div className="text-5xl mb-3">😢</div>
        <div className="font-bold text-lg" style={{ color: '#374151' }}>Profile not found</div>
      </div>
    );
  }

  const isAvailable = worker.availability_status === 'available';

  return (
    <div className="px-4 pt-4 pb-8">
      <div className="flex items-center gap-2 mb-5">
        <UserCircle className="w-6 h-6" style={{ color: '#F97316' }} />
        <h2 className="text-xl font-bold" style={{ color: '#1E3A5F' }}>My Profile</h2>
      </div>

      {/* Profile Header */}
      <div
        className="rounded-2xl p-5 mb-5"
        style={{
          background: 'linear-gradient(135deg, #1E3A5F, #2D5499)',
          boxShadow: '0 4px 20px rgba(30,58,95,0.25)',
        }}
      >
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full flex items-center justify-center text-3xl border-2 border-white"
            style={{ background: 'rgba(255,255,255,0.15)' }}>
            👷
          </div>
          <div className="flex-1">
            <div className="text-white font-bold text-lg">{user?.name || 'Worker'}</div>
            <div className="text-sm" style={{ color: '#94A3B8' }}>
              {worker.profession_id?.profession_name || 'Professional'}
            </div>
            <div className="flex items-center gap-3 mt-1">
              <span className="text-sm text-white">⭐ {(worker.rating_avg || 0).toFixed(1)}</span>
              <span className="text-sm text-white">📋 {worker.total_jobs_completed || 0} jobs</span>
            </div>
          </div>
          {/* Verification Badge */}
          <div className="flex flex-col items-center">
            {worker.is_verified ? (
              <div className="flex items-center gap-1 px-3 py-1.5 rounded-full" style={{ background: 'rgba(74,222,128,0.2)' }}>
                <CheckCircle className="w-4 h-4" style={{ color: '#4ADE80' }} />
                <span className="text-xs font-bold" style={{ color: '#4ADE80' }}>Verified</span>
              </div>
            ) : (
              <div className="flex items-center gap-1 px-3 py-1.5 rounded-full" style={{ background: 'rgba(251,191,36,0.2)' }}>
                <XCircle className="w-4 h-4" style={{ color: '#FBBF24' }} />
                <span className="text-xs font-bold" style={{ color: '#FBBF24' }}>Pending</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Availability Toggle */}
      <div className="rounded-2xl border p-4 mb-4 flex items-center justify-between" style={{ background: 'white', borderColor: '#E5E7EB' }}>
        <div>
          <div className="font-bold text-sm" style={{ color: '#111827' }}>Availability</div>
          <div className="text-xs" style={{ color: '#6B7280' }}>
            {isAvailable ? 'You are visible to customers' : 'You are offline'}
          </div>
        </div>
        <button
          onClick={handleToggleAvailability}
          disabled={toggling}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl transition-all active:scale-95"
          style={{
            background: isAvailable ? 'rgba(74,222,128,0.15)' : 'rgba(107,114,128,0.1)',
            border: `2px solid ${isAvailable ? '#4ADE80' : '#9CA3AF'}`,
          }}
        >
          {toggling ? (
            <Loader2 className="w-6 h-6 animate-spin" style={{ color: '#9CA3AF' }} />
          ) : isAvailable ? (
            <ToggleRight className="w-7 h-7" style={{ color: '#4ADE80' }} />
          ) : (
            <ToggleLeft className="w-7 h-7" style={{ color: '#9CA3AF' }} />
          )}
          <span className="text-sm font-bold" style={{ color: isAvailable ? '#16A34A' : '#6B7280' }}>
            {isAvailable ? 'Online' : 'Offline'}
          </span>
        </button>
      </div>

      {/* Edit Fields */}
      <div className="rounded-2xl border p-5 mb-4 space-y-4" style={{ background: 'white', borderColor: '#E5E7EB' }}>
        <h3 className="font-bold" style={{ color: '#1E3A5F' }}>Edit Profile</h3>

        <div>
          <label className="block text-sm font-semibold mb-1.5" style={{ color: '#374151' }}>Description</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            placeholder="Describe your skills and experience..."
            className="w-full px-4 py-3 rounded-xl border outline-none resize-none text-base"
            style={{ borderColor: '#E5E7EB' }}
          />
        </div>

        <div>
          <label className="block text-sm font-semibold mb-1.5" style={{ color: '#374151' }}>Profession</label>
          <div className="relative">
            <Briefcase className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5" style={{ color: '#9CA3AF' }} />
            <select
              value={professionId}
              onChange={(e) => setProfessionId(e.target.value)}
              className="w-full pl-10 pr-4 py-3 rounded-xl border outline-none text-base appearance-none bg-white"
              style={{ borderColor: '#E5E7EB' }}
            >
              <option value="">Select your profession</option>
              {professions.map(p => (
                <option key={p._id} value={p._id}>{p.profession_name}</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold mb-1.5" style={{ color: '#374151' }}>Base Price (₹)</label>
          <div className="relative">
            <IndianRupee className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5" style={{ color: '#9CA3AF' }} />
            <input
              type="number"
              value={basePrice}
              onChange={(e) => setBasePrice(e.target.value)}
              placeholder="e.g. 500"
              className="w-full pl-10 pr-4 py-3 rounded-xl border outline-none text-base"
              style={{ borderColor: '#E5E7EB' }}
            />
          </div>
        </div>

        <button
          onClick={handleSave}
          disabled={saving}
          className="w-full py-3.5 rounded-xl text-white font-bold text-base flex items-center justify-center gap-2 active:scale-95 transition-all disabled:opacity-60"
          style={{ background: 'linear-gradient(135deg, #F97316, #EA580C)' }}
        >
          {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </div>

      {/* Documents */}
      <div className="rounded-2xl border p-5 space-y-4" style={{ background: 'white', borderColor: '#E5E7EB' }}>
        <h3 className="font-bold" style={{ color: '#1E3A5F' }}>Documents</h3>

        {/* Existing docs */}
        {worker.documents && worker.documents.length > 0 ? (
          <div className="space-y-2">
            {worker.documents.map((doc, i) => (
              <div key={i} className="flex items-center gap-3 p-3 rounded-xl" style={{ background: '#F8FAFC', border: '1px solid #E2E8F0' }}>
                <FileText className="w-5 h-5" style={{ color: '#6B7280' }} />
                <div className="flex-1">
                  <div className="text-sm font-medium" style={{ color: '#111827' }}>{doc.document_type}</div>
                  <div className="text-xs" style={{ color: '#9CA3AF' }}>{doc.document_number}</div>
                </div>
                {doc.verified_status ? (
                  <CheckCircle className="w-5 h-5" style={{ color: '#16A34A' }} />
                ) : (
                  <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: '#FEF3C7', color: '#D97706' }}>Pending</span>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm" style={{ color: '#9CA3AF' }}>No documents uploaded yet.</p>
        )}

        {/* Add document */}
        <div className="pt-3 border-t space-y-3" style={{ borderColor: '#F1F5F9' }}>
          <div className="text-sm font-semibold" style={{ color: '#374151' }}>Upload New Document</div>
          <input
            type="text"
            value={docType}
            onChange={(e) => setDocType(e.target.value)}
            placeholder="Document type (e.g. Aadhaar, PAN)"
            className="w-full px-4 py-3 rounded-xl border outline-none text-base"
            style={{ borderColor: '#E5E7EB' }}
          />
          <input
            type="text"
            value={docNumber}
            onChange={(e) => setDocNumber(e.target.value)}
            placeholder="Document number"
            className="w-full px-4 py-3 rounded-xl border outline-none text-base"
            style={{ borderColor: '#E5E7EB' }}
          />
          <button
            onClick={handleAddDocument}
            disabled={addingDoc || !docType || !docNumber}
            className="w-full py-3 rounded-xl border font-bold text-sm flex items-center justify-center gap-2 active:scale-95 transition-all disabled:opacity-50"
            style={{ borderColor: '#F97316', color: '#EA580C' }}
          >
            {addingDoc ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
            {addingDoc ? 'Uploading...' : 'Upload Document'}
          </button>
        </div>
      </div>
    </div>
  );
}
