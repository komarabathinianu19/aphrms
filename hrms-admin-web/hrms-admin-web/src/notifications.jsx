
import {
  useState,
  useEffect,
  useRef,
  useCallback,
} from 'react';

import { useNavigate } from 'react-router-dom';

import {
  Bell,
  Video,
  Leaf,
  CalendarCheck,
  CheckSquare,
  Megaphone,
  CalendarDays,
  Users,
  Layers,
  CheckCheck,
  X,
} from 'lucide-react';

import { notificationApi } from './api/notificationApi';

// ==========================================
// NOTIFICATION TYPES AND ROUTES
// ==========================================

const TYPES = {
  MEETING_REQUEST: {icon:Video,path:'/meetings',color:'#0875c1'},

  MEETING: {
    icon: Video,
    path: '/meetings',
    color: '#0875c1',
  },

  LEAVE: {
    icon: Leaf,
    path: '/leaves',
    color: '#16a34a',
  },

ATTENDANCE: {
  icon: CalendarCheck,
  path: '/attendance',
  color: '#0891b2',
},

MISSED_CHECKOUT: {
  icon: CalendarCheck,
  path: '/attendance?tab=missed',
  color: '#dc2626',
},

EARLY_CHECKOUT: {
  icon: CalendarCheck,
  path: '/attendance?tab=early',
  color: '#d97706',
},

  TASK: {
    icon: CheckSquare,
    path: '/tasks',
    color: '#7c3aed',
  },

  ANNOUNCEMENT: {
    icon: Megaphone,
    path: '/announcements',
    color: '#ea580c',
  },

  CALENDAR: {
    icon: CalendarDays,
    path: '/calendar',
    color: '#0d9488',
  },

  EMPLOYEE: {
    icon: Users,
    path: '/employees',
    color: '#2563eb',
  },

  WORK_UPDATE: {
    icon: Layers,
    path: '/updates',
    color: '#9333ea',
  },

};

// ==========================================
// FORMAT NOTIFICATION TIME
// ==========================================

function formatTime(value) {

  if (!value) return '';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '';

  const seconds = Math.max(
    0,
    Math.floor((Date.now() - date.getTime()) / 1000)
  );

  if (seconds < 60) return 'Just now';

  if (seconds < 3600) {
    return `${Math.floor(seconds / 60)} min ago`;
  }

  if (seconds < 86400) {
    return `${Math.floor(seconds / 3600)} hr ago`;
  }

  return date.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

// ==========================================
// NOTIFICATION BELL COMPONENT
// ==========================================

export default function NotificationBell({ user }) {

  const navigate = useNavigate();

  const wrapper = useRef(null);

  const actionLock = useRef(false);

  const [items, setItems] = useState([]);

  const [count, setCount] = useState(0);

  const [open, setOpen] = useState(false);

  const [filter, setFilter] = useState('all');

  const [loading, setLoading] = useState(true);

  const [busy, setBusy] = useState(false);

  const [error, setError] = useState('');

  // ========================================
  // FETCH REAL NOTIFICATIONS
  // ========================================

  const load = useCallback(async () => {

    if (!user?.id) return;

    const [notifications, summary] = await Promise.all([

      notificationApi.notifications(),

      notificationApi.unreadCount(),

    ]);

    if (!Array.isArray(notifications)) {

      throw new Error('Invalid notification response.');
    }

    const unread = Number(
      summary?.count ?? summary?.unreadCount ?? summary
    );

    if (!Number.isFinite(unread)) {

      throw new Error('Invalid unread count response.');
    }

    return {
      notifications,
      unread,
    };

  }, [user?.id]);

  // ========================================
  // AUTOMATIC REFRESH EVERY 5 SECONDS
  // ========================================

  useEffect(() => {

    let stopped = false;
    let running = false;
    let seen = null;

    const refresh = async () => {

      if (stopped || running || actionLock.current) return;

      running = true;

      try {

        const result = await load();

        if (!stopped && result && !actionLock.current) {

          const ids = result.notifications.map(n => n.id).join(',');
          if (seen !== null && ids !== seen) window.dispatchEvent(new Event('hrms:inbox-changed'));
          seen = ids;
          setItems(result.notifications);

          setCount(result.unread);

          setError('');
        }

      } catch (err) {

        if (!stopped) {

          setError(
            err.message || 'Unable to load notifications.'
          );
        }

      } finally {

        running = false;

        if (!stopped) setLoading(false);
      }
    };

    refresh();

    const timer = setInterval(refresh, 5000);

    window.addEventListener('focus', refresh);

    return () => {

      stopped = true;

      clearInterval(timer);

      window.removeEventListener('focus', refresh);
    };

  }, [load]);

  // ========================================
  // CLOSE DROPDOWN OUTSIDE CLICK
  // ========================================

  useEffect(() => {

    const closeOutside = event => {

      if (
        wrapper.current &&
        !wrapper.current.contains(event.target)
      ) {
        setOpen(false);
      }
    };

    const closeEscape = event => {

      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener(
      'mousedown',
      closeOutside
    );

    document.addEventListener(
      'keydown',
      closeEscape
    );

    return () => {

      document.removeEventListener(
        'mousedown',
        closeOutside
      );

      document.removeEventListener(
        'keydown',
        closeEscape
      );
    };

  }, []);

  // ========================================
  // OPEN INDIVIDUAL NOTIFICATION
  // ========================================

  const openNotification = async item => {

    if (actionLock.current) return;

    actionLock.current = true;

    setBusy(true);
    setError('');

    try {

      if (!item.read) {

        await notificationApi.markRead(item.id);

        setItems(previous =>
          previous.map(notification =>
            notification.id === item.id
              ? { ...notification, read: true }
              : notification
          )
        );

        setCount(previous =>
          Math.max(0, previous - 1)
        );
      }

      // const type = String(
      //   item.type || ''
      // ).toUpperCase();

      // const route = TYPES[type]?.path;

      // setOpen(false);

      // // Only navigate to known internal routes

      // if (route) {

      //   navigate(route);
      // }

const type = String(
  item.type || ''
).trim().toUpperCase();

let route = TYPES[type]?.path;

// MISSED CHECK-OUT NOTIFICATION

if (type === 'MISSED_CHECKOUT') {

  route = '/attendance?tab=missed';

}

// EARLY CHECK-OUT NOTIFICATION

else if (type === 'EARLY_CHECKOUT') {

  route = '/attendance?tab=early';

}

// TASK NOTIFICATION - OPEN THAT TASK

else if (type === 'MEETING_REQUEST' && item.referenceId) {
  route = `/meetings?request=${item.referenceId}`;
}
else if (type === 'MEETING' && item.referenceId) {
  route = `/meetings?id=${item.referenceId}`;
}
else if (type === 'ANNOUNCEMENT' && item.referenceId) {
  route = `/announcements?id=${item.referenceId}`;
}
else if (type === 'CALENDAR' && item.referenceId) {
  route = `/calendar?id=${item.referenceId}`;
}
else if (type === 'REPORT_RECEIVED' && item.referenceId) {

  route = `/reports?id=${item.referenceId}`;

}

else if (type === 'WORK_UPDATE' && item.referenceId) {

  route = `/updates?id=${item.referenceId}`;

}

else if (type === 'TASK' && item.referenceId) {

  route = `/tasks?taskId=${item.referenceId}`;

}

// CLOSE NOTIFICATION DROPDOWN

setOpen(false);

// REDIRECT TO RESPECTIVE PAGE

if (route) {

  navigate(route);

}


    } catch (err) {

      setError(
        err.message || 'Unable to open notification.'
      );

    } finally {

      actionLock.current = false;

      setBusy(false);
    }
  };

  // ========================================
  // MARK ALL NOTIFICATIONS AS READ
  // ========================================

  const markAll = async () => {

    if (actionLock.current || count === 0) return;

    actionLock.current = true;

    setBusy(true);
    setError('');

    try {

      await notificationApi.markAllRead();

      setItems(previous =>
        previous.map(item => ({
          ...item,
          read: true,
        }))
      );

      setCount(0);

    } catch (err) {

      setError(
        err.message || 'Unable to update notifications.'
      );

    } finally {

      actionLock.current = false;

      setBusy(false);
    }
  };

  // ========================================
  // FILTER AND SORT NOTIFICATIONS
  // ========================================

  const visible = items

    .filter(item =>
      filter === 'all' || !item.read
    )

    .sort((a, b) =>
      new Date(b.createdAt) - new Date(a.createdAt)
    );

  // ========================================
  // NOTIFICATION UI
  // ========================================

  return (

    <div
      className="notification-wrapper"
      ref={wrapper}
    >

      {/* BELL ICON */}

      <button

        type="button"

        className="notification-bell"

        aria-label={`Notifications, ${count} unread`}

        aria-expanded={open}

        onClick={() => setOpen(value => !value)}

      >

        <Bell size={20} />

        {count > 0 && (

          <span className="notification-count">

            {count > 99 ? '99+' : count}

          </span>

        )}

      </button>

      {/* NOTIFICATION DROPDOWN */}

      {open && (

        <div className="notification-dropdown">

          {/* HEADER */}

          <div className="notification-header">

            <div>

              <h3>Notifications</h3>

              <small>
                {count} unread notifications
              </small>

            </div>

            <button

              type="button"

              className="notification-close"

              aria-label="Close notifications"

              onClick={() => setOpen(false)}

            >

              <X size={18} />

            </button>

          </div>

          {/* FILTERS */}

          <div className="notification-toolbar">

            <div className="notification-tabs">

              <button

                type="button"

                className={filter === 'all' ? 'active' : ''}

                onClick={() => setFilter('all')}

              >

                All

              </button>

              <button

                type="button"

                className={filter === 'unread' ? 'active' : ''}

                onClick={() => setFilter('unread')}

              >

                Unread ({count})

              </button>

            </div>

            <button

              type="button"

              className="notification-mark-all"

              disabled={busy || count === 0}

              onClick={markAll}

            >

              <CheckCheck size={15} />

              Mark all read

            </button>

          </div>

          {/* ERROR MESSAGE */}

          {error && (

            <div className="notification-error">

              {error}

            </div>

          )}

          {/* NOTIFICATION LIST */}

          <div className="notification-list">

            {loading && (

              <div className="notification-empty">

                Loading notifications...

              </div>

            )}

            {!loading && visible.map(item => {

              const type = String(
                item.type || ''
              ).toUpperCase();

              const config = TYPES[type] || {

                icon: Bell,

                color: '#0875c1',

              };

              const Icon = config.icon;

              return (

                <button

                  type="button"

                  key={item.id}

                  disabled={busy}

                  className={

                    'notification-item ' +

                    (!item.read ? 'unread' : '')

                  }

                  onClick={() =>
                    openNotification(item)
                  }

                >

                  <span

                    className="notification-icon"

                    style={{

                      color: config.color,

                      background: `${config.color}14`,

                    }}

                  >

                    <Icon size={20} />

                  </span>

                  <div className="notification-content">

                    <b>{item.title}</b>

                    <p>{item.message}</p>

                    <small>

                      {formatTime(item.createdAt)}

                    </small>

                  </div>

                  {!item.read && (

                    <span className="notification-dot" />

                  )}

                </button>

              );
            })}

            {!loading && !error && !visible.length && (

              <div className="notification-empty">

                <Bell size={32} />

                <b>No notifications</b>

                <small>

                  {filter === 'unread'

                    ? 'You have read all notifications.'

                    : 'New notifications will appear here.'}

                </small>

              </div>

            )}

          </div>

          <div className="notification-footer">

            AUROV HRMS Notification Center

          </div>

        </div>

      )}

    </div>
  );
}
