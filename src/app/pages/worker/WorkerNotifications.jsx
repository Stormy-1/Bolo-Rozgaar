import { useState, useEffect, useCallback } from 'react';
import { Loader2, Bell, Check, CheckCheck, Trash2 } from 'lucide-react';
import { notificationsApi } from '../../../lib/api';
import { useAuth } from '../../context/AuthContext';

export function WorkerNotifications() {
  const { user } = useAuth();
  const userId = user?.id || user?._id;

  const [loading, setLoading] = useState(true);
  const [notifications, setNotifications] = useState([]);

  const fetchNotifications = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const data = await notificationsApi.getByUser(userId);
      setNotifications(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Notifications error:', err);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const handleMarkRead = async (id) => {
    try {
      await notificationsApi.markRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, is_read: true } : n))
      );
    } catch { /* ignore */ }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationsApi.markAllRead(userId);
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    } catch { /* ignore */ }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <Loader2 className="w-10 h-10 animate-spin mb-3" style={{ color: '#F97316' }} />
        <p className="text-base font-medium" style={{ color: '#6B7280' }}>Loading notifications...</p>
      </div>
    );
  }

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  return (
    <div className="px-4 pt-4">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Bell className="w-5 h-5" style={{ color: '#F97316' }} />
          <h2 className="text-lg font-bold" style={{ color: '#1E3A5F' }}>Notifications</h2>
          {unreadCount > 0 && (
            <span className="px-2 py-0.5 rounded-full text-xs font-bold text-white"
              style={{ background: '#EF4444' }}>
              {unreadCount}
            </span>
          )}
        </div>
        {unreadCount > 0 && (
          <button
            onClick={handleMarkAllRead}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-semibold active:scale-95 transition-all"
            style={{ color: '#3B82F6' }}
          >
            <CheckCheck className="w-4 h-4" />
            Mark all read
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <div className="rounded-2xl p-10 text-center border" style={{ background: 'white', borderColor: '#E5E7EB' }}>
          <div className="text-5xl mb-3">🔔</div>
          <div className="font-bold text-lg mb-2" style={{ color: '#374151' }}>No notifications</div>
          <p className="text-sm" style={{ color: '#9CA3AF' }}>You're all caught up!</p>
        </div>
      ) : (
        <div className="space-y-2">
          {notifications.map((notif) => (
            <div
              key={notif._id}
              className="rounded-2xl border p-4 transition-all"
              style={{
                background: notif.is_read ? 'white' : '#FFF7ED',
                borderColor: notif.is_read ? '#E5E7EB' : '#FED7AA',
              }}
            >
              <div className="flex items-start gap-3">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5"
                  style={{
                    background: notif.is_read ? '#F1F5F9' : 'linear-gradient(135deg, #F97316, #EA580C)',
                  }}
                >
                  <Bell className="w-5 h-5" style={{ color: notif.is_read ? '#9CA3AF' : 'white' }} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-sm" style={{ color: '#111827' }}>{notif.title}</div>
                  <p className="text-sm mt-0.5" style={{ color: '#6B7280' }}>{notif.message}</p>
                  <div className="text-xs mt-1.5" style={{ color: '#9CA3AF' }}>
                    {new Date(notif.created_at).toLocaleDateString('en-IN', {
                      day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
                    })}
                  </div>
                </div>
                {!notif.is_read && (
                  <button
                    onClick={() => handleMarkRead(notif._id)}
                    className="p-2 rounded-lg active:scale-90 transition-all"
                    style={{ background: '#F0FDF4' }}
                    title="Mark as read"
                  >
                    <Check className="w-4 h-4" style={{ color: '#16A34A' }} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
