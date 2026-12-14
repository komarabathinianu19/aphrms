



import {
  useState,
  useEffect,
  useRef,
  useCallback,
} from 'react';

import { Link } from 'react-router-dom';

import {
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

import { api } from './api';

import { Wait } from './pages';

// ==========================================
// EXISTING COMPANY WORK WEEK
// ==========================================

// Sunday is working day.
// Tuesday is weekly off.

export const WEEK_OFF = 2;

const DAYS = [
  'Sun',
  'Mon',
  'Tue',
  'Wed',
  'Thu',
  'Fri',
  'Sat',
];

const TYPES = [
  'Holiday',
  'Event',
];

const pad = v =>
  String(v).padStart(2, '0');

const ymd = (y, m, d) =>
  `${y}-${pad(m + 1)}-${pad(d)}`;

const me = () =>
  JSON.parse(
    localStorage.getItem('user') || '{}'
  );

// ==========================================
// INDIA DATE
// ==========================================

const today = () =>
  new Intl.DateTimeFormat('en-CA', {

    timeZone: 'Asia/Kolkata',

    year: 'numeric',

    month: '2-digit',

    day: '2-digit',

  }).format(new Date());

const pretty = d =>
  new Date(d + 'T00:00:00')
    .toLocaleDateString('en-IN', {

      weekday: 'short',

      day: 'numeric',

      month: 'short',

      year: 'numeric',

    });

// ==========================================
// REAL CALENDAR SYNCHRONIZATION
// ==========================================

function useCalendarData() {

  const [items, setItems] = useState(null);

  const [error, setError] = useState('');

  const mounted = useRef(false);

  const requestId = useRef(0);

  const load = useCallback(async () => {

    const currentRequest = ++requestId.current;

    try {

      const result = await api.calendar();

      if (
        mounted.current &&
        currentRequest === requestId.current
      ) {

        setItems(result);

        setError('');
      }

    } catch (err) {

      if (
        mounted.current &&
        currentRequest === requestId.current
      ) {

        setError(
          err.message ||
          'Unable to load calendar.'
        );
      }
    }

  }, []);

  useEffect(() => {

    mounted.current = true;

    load();

    const timer = setInterval(
      load,
      5000
    );

    const onStorage = event => {

      if (event.key === 'hrms_calendar_sync') {

        load();
      }
    };

    window.addEventListener(
      'hrms:calendar-changed',
      load
    );

    window.addEventListener(
      'storage',
      onStorage
    );

    window.addEventListener(
      'focus',
      load
    );

    return () => {

      mounted.current = false;

      requestId.current++;

      clearInterval(timer);

      window.removeEventListener(
        'hrms:calendar-changed',
        load
      );

      window.removeEventListener(
        'storage',
        onStorage
      );

      window.removeEventListener(
        'focus',
        load
      );
    };

  }, [load]);

  return [items, load, error];
}

// ==========================================
// ADD / EDIT / VIEW CALENDAR ENTRY
// ==========================================

function EntryModal({

  init,

  canEdit,

  onSave,

  onDelete,

  onClose,

}) {

  const [f, setF] = useState({

    type: 'Holiday',

    note: '',

    ...init,

  });

  const [err, setErr] = useState('');

  const [busy, setBusy] = useState(false);

  const [action, setAction] = useState('');

  const actionLock = useRef(false);

  const set = k => e => {

    setF(previous => ({

      ...previous,

      [k]: e.target.value,

    }));
  };

  // ========================================
  // SAVE CALENDAR
  // ========================================

  const submit = async e => {

    e.preventDefault();

    if (actionLock.current) return;

    actionLock.current = true;

    setBusy(true);

    setAction('save');

    setErr('');

    try {

      await onSave(f);

      window.alert(

        f.id

          ? `${f.type} updated successfully!`

          : `${f.type} published successfully!`

      );

      onClose();

    } catch (error) {

      setErr(

        error.message ||
        'Unable to save calendar entry.'

      );

    } finally {

      actionLock.current = false;

      setBusy(false);

      setAction('');
    }
  };

  // ========================================
  // DELETE CALENDAR ENTRY
  // ========================================

  const remove = async () => {

    if (actionLock.current) return;

    if (!window.confirm(
      'Remove this entry?'
    )) return;

    actionLock.current = true;

    setBusy(true);

    setAction('delete');

    setErr('');

    try {

      await onDelete(f);

      window.alert(

        `${f.type} removed successfully!`

      );

      onClose();

    } catch (error) {

      setErr(

        error.message ||
        'Unable to remove calendar entry.'

      );

    } finally {

      actionLock.current = false;

      setBusy(false);

      setAction('');
    }
  };

  // ========================================
  // SUPER ADMIN VIEW ONLY
  // ========================================

  if (!canEdit) {

    return (

      <div className="ov">

        <div className="modal">

          <h3>{f.title}</h3>

          <p>

            <span
              className={
                'b cal-' +
                f.type.toLowerCase()
              }
            >

              {f.type}

            </span>

            &nbsp;

            {pretty(f.date)}

          </p>

          {f.note && (

            <p className="muted">

              {f.note}

            </p>

          )}

          <div className="row">

            <button

              type="button"

              className="btn ghost"

              onClick={onClose}

            >

              Close

            </button>

          </div>

        </div>

      </div>

    );
  }

  // ========================================
  // ADMIN ADD / EDIT FORM
  // ========================================

  return (

    <div className="ov">

      <form

        className="modal"

        onSubmit={submit}

      >

        <h3>

          {f.id

            ? 'Edit entry'

            : 'Add holiday or event'}

        </h3>

        <label>

          Title

          <input

            required

            maxLength={200}

            disabled={busy}

            value={f.title || ''}

            onChange={set('title')}

          />

        </label>

        <div className="row2">

          <label>

            Date

            <input

              type="date"

              required

              disabled={busy}

              value={f.date || ''}

              onChange={set('date')}

            />

          </label>

          <label>

            Type

            <select

              disabled={busy}

              value={f.type}

              onChange={set('type')}

            >

              {TYPES.map(t => (

                <option key={t}>

                  {t}

                </option>

              ))}

            </select>

          </label>

        </div>

        <label>

          Note (optional)

          <input

            disabled={busy}

            maxLength={3000}

            value={f.note || ''}

            onChange={set('note')}

          />

        </label>

        {err && (

          <p

            className="err"

            role="alert"

          >

            {err}

          </p>

        )}

        {busy && (

          <p className="muted">

            {action === 'delete'

              ? 'Removing entry...'

              : 'Saving calendar entry...'}

          </p>

        )}

        <div className="row">

          {f.id && (

            <button

              type="button"

              className="btn ghost red"

              disabled={busy}

              onClick={remove}

            >

              {busy && action === 'delete'

                ? 'Removing...'

                : 'Delete'}

            </button>

          )}

          <button

            type="button"

            className="btn ghost"

            disabled={busy}

            onClick={onClose}

          >

            Cancel

          </button>

          <button

            type="submit"

            className="btn"

            disabled={busy}

          >

            {busy && action === 'save'

              ? 'Saving...'

              : 'Save'}

          </button>

        </div>

      </form>

    </div>

  );
}

// ==========================================
// MAIN CALENDAR PAGE
// ==========================================

export function CalendarPage() {

  const admin =

    String(me().role || '')
      .toLowerCase() === 'admin';

  const [items, load, error] =
    useCalendarData();

  const [m, setM] = useState(null);

  const t = new Date(
    today() + 'T00:00:00'
  );

  const [cur, setCur] = useState({

    y: t.getFullYear(),

    m: t.getMonth(),

  });

  // ========================================
  // LOADING AND BACKEND ERROR
  // ========================================

  if (!items && error) {

    return (

      <div className="card">

        <h3>Unable to load calendar</h3>

        <p className="err">

          {error}

        </p>

        <button

          className="btn"

          onClick={load}

        >

          Retry

        </button>

      </div>

    );
  }

  if (!items) return <Wait />;

  // ========================================
  // CALENDAR DATE CALCULATIONS
  // ========================================

  const first = new Date(

    cur.y,

    cur.m,

    1

  ).getDay();

  const len = new Date(

    cur.y,

    cur.m + 1,

    0

  ).getDate();

  const cells = [

    ...Array(first).fill(null),

    ...Array.from(

      { length: len },

      (_, i) => i + 1

    ),

  ];

  const step = n => {

    const d = new Date(

      cur.y,

      cur.m + n,

      1

    );

    setCur({

      y: d.getFullYear(),

      m: d.getMonth(),

    });
  };

  const on = d =>

    items.filter(x =>

      x.date === ymd(
        cur.y,
        cur.m,
        d
      )

    );

  const month = items

    .filter(x =>

      x.date.startsWith(

        `${cur.y}-${pad(cur.m + 1)}`

      )

    )

    .sort((a, b) =>

      a.date.localeCompare(b.date)

    );

  const upcoming = items

    .filter(x =>

      x.date >= today()

    )

    .sort((a, b) =>

      a.date.localeCompare(b.date)

    )

    .slice(0, 6);

  // ========================================
  // EXISTING CALENDAR DESIGN
  // ========================================

  return (

    <>

      {error && (

        <p className="err" role="alert">

          {error}

        </p>

      )}

      <div className="bar calbar">

        <button

          className="btn ghost"

          onClick={() => step(-1)}

          aria-label="Previous month"

        >

          <ChevronLeft size={16} />

        </button>

        <b className="calttl">

          {new Date(

            cur.y,

            cur.m,

            1

          ).toLocaleString('en-IN', {

            month: 'long',

            year: 'numeric',

          })}

        </b>

        <button

          className="btn ghost"

          onClick={() => step(1)}

          aria-label="Next month"

        >

          <ChevronRight size={16} />

        </button>

        <button

          className="btn ghost"

          onClick={() =>

            setCur({

              y: t.getFullYear(),

              m: t.getMonth(),

            })

          }

        >

          Today

        </button>

        <span className="grow" />

        {admin ? (

          <button

            className="btn"

            onClick={() =>

              setM({

                date: today(),

                type: 'Holiday',

              })

            }

          >

            Add holiday / event

          </button>

        ) : (

          <span className="muted">

            View only. The Admin manages

            holidays and events.

          </span>

        )}

      </div>

      <div className="calwrap">

        <div>

          <div className="card calcard">

            <div className="calgrid">

              {/* WEEKDAY HEADINGS */}

              {DAYS.map((d, i) => (

                <div

                  key={d}

                  className={

                    'calh' +

                    (i === WEEK_OFF

                      ? ' off'

                      : '')

                  }

                >

                  {d}

                  {i === WEEK_OFF

                    ? ' · Off'

                    : i === 0

                    ? ' · Work'

                    : ''}

                </div>

              ))}

              {/* CALENDAR DATE CELLS */}

              {cells.map((d, i) =>

                d === null ? (

                  <div

                    key={'e' + i}

                    className="calc empty"

                  />

                ) : (

                  <div

                    key={d}

                    className={

                      'calc' +

                      (i % 7 === WEEK_OFF

                        ? ' off'

                        : '') +

                      (ymd(

                        cur.y,

                        cur.m,

                        d

                      ) === today()

                        ? ' today'

                        : '') +

                      (admin

                        ? ' click'

                        : '')

                    }

                    onClick={() =>

                      admin &&

                      setM({

                        date: ymd(

                          cur.y,

                          cur.m,

                          d

                        ),

                        type: 'Holiday',

                      })

                    }

                  >

                    <span className="cd">

                      {d}

                    </span>

                    {/* HOLIDAYS AND EVENTS */}

                    {on(d).map(x => (

                      <button

                        type="button"

                        key={x.id}

                        className={

                          'calchip cal-' +

                          x.type.toLowerCase()

                        }

                        title={x.note || x.title}

                        onClick={e => {

                          e.stopPropagation();

                          setM(x);

                        }}

                      >

                        {x.title}

                      </button>

                    ))}

                  </div>

                )

              )}

            </div>

          </div>

          {/* EXISTING LEGEND */}

          <div className="callegend">

            <span>

              <i className="cal-holiday" />

              Holiday

            </span>

            <span>

              <i className="cal-event" />

              Event

            </span>

            <span>

              <i className="offdot" />

              Weekly off (Tuesday)

            </span>

            <span>

              Sunday is a working day

            </span>

          </div>

        </div>

        {/* CALENDAR SIDEBAR */}

        <aside className="calside">

          {/* MONTHLY HOLIDAYS AND EVENTS */}

          <div className="card">

            <h3>

              Holidays &amp; events

            </h3>

            <small className="sub">

              {new Date(

                cur.y,

                cur.m,

                1

              ).toLocaleString('en-IN', {

                month: 'long',

                year: 'numeric',

              })}

            </small>

            {month.map(x => (

              <div

                className="calrow"

                key={x.id}

              >

                <div

                  className={

                    'dbox cal-' +

                    x.type.toLowerCase()

                  }

                >

                  <b>

                    {new Date(

                      x.date + 'T00:00:00'

                    ).getDate()}

                  </b>

                  {new Date(

                    x.date + 'T00:00:00'

                  ).toLocaleString('en', {

                    weekday: 'short',

                  })}

                </div>

                <div className="grow">

                  <b>{x.title}</b>

                  <small className="sub">

                    {x.type}

                    {x.note

                      ? ' · ' + x.note

                      : ''}

                  </small>

                </div>

                <button

                  className="link"

                  onClick={() => setM(x)}

                >

                  {admin ? 'Edit' : 'View'}

                </button>

              </div>

            ))}

            {!month.length && (

              <p className="muted">

                Nothing scheduled this month.

              </p>

            )}

          </div>

          {/* UPCOMING HOLIDAYS */}

          <div className="card">

            <h3>Coming up</h3>

            {upcoming.map(x => (

              <div

                className="calrow"

                key={x.id}

              >

                <div className="grow">

                  <b>{x.title}</b>

                  <small className="sub">

                    {pretty(x.date)}

                  </small>

                </div>

                <span

                  className={

                    'b cal-' +

                    x.type.toLowerCase()

                  }

                >

                  {x.type}

                </span>

              </div>

            ))}

            {!upcoming.length && (

              <p className="muted">

                No upcoming entries.

              </p>

            )}

          </div>

          {/* EXISTING WORK WEEK */}

          <div className="card calnote">

            <b>Work week</b>

            <p>

              Working: Sunday, Monday,

              Wednesday to Saturday

              <br />

              Weekly off: Tuesday

            </p>

          </div>

        </aside>

      </div>

      {/* ADD / EDIT / VIEW MODAL */}

      {m && (

        <EntryModal

          init={m}

          canEdit={admin}

          onClose={() => setM(null)}

          onSave={async f => {

            await api.saveCalendar(f);

            await load();

          }}

          onDelete={async f => {

            await api.deleteCalendar({

              id: f.id,

            });

            await load();

          }}

        />

      )}

    </>

  );
}

// ==========================================
// UPCOMING CALENDAR DASHBOARD PANEL
// ADMIN AND SUPER ADMIN
// ==========================================

export function UpcomingCal() {

  const [items, load, error] =
    useCalendarData();

  if (!items && error) {

    return (

      <>

        <p className="err">

          {error}

        </p>

        <button

          className="btn ghost"

          onClick={load}

        >

          Retry

        </button>

      </>

    );
  }

  if (!items) {

    return (

      <p className="muted">

        Loading…

      </p>

    );
  }

  const up = items

    .filter(x =>

      x.date >= today()

    )

    .sort((a, b) =>

      a.date.localeCompare(b.date)

    )

    .slice(0, 4);

  return (

    <>

      {up.map(x => (

        <div

          className="q"

          key={x.id}

        >

          <div className="grow">

            <b>{x.title}</b>

            <small>

              {pretty(x.date)}

            </small>

          </div>

          <span

            className={

              'b cal-' +

              x.type.toLowerCase()

            }

          >

            {x.type}

          </span>

        </div>

      ))}

      {!up.length && (

        <p className="muted">

          Nothing scheduled.

        </p>

      )}

      <Link

        className="wide"

        to="/calendar"

      >

        Open calendar

      </Link>

    </>

  );
}
