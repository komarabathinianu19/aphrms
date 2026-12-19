



import { useState } from 'react';

import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  User,
  Phone,
  UserCog,
  Crown,
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  KeyRound,
} from 'lucide-react';

import { authApi } from './api/authApi';

// =============================================
// ACCOUNT ROLES
// =============================================

const ROLES = {
  admin: 'Admin',
  superadmin: 'Super Admin',
};

const EMPTY_REGISTRATION = {
  name: '',
  email: '',
  mobile: '',
};

// email and employee ID can be typed in capital or small letters
const checkEmail = value => String(value || '').trim().toLowerCase();

const checkLoginId = value => {
  const text = String(value || '').trim();
  return text.includes('@') ? text.toLowerCase() : text.toUpperCase();
};

const EMPTY_OTP = {
  sent: false,
  code: '',
};

// =============================================
// REUSABLE INPUT FIELD
// =============================================

const Field = ({ icon: Icon, right, ...props }) => (
  <span className="lg-f">
    <Icon size={19} />
    <input {...props} />
    {right}
  </span>
);

// =============================================
// ROLE SELECTION TABS
// =============================================

function RoleTabs({ role, onChange, busy }) {
  return (
    <div className="lg-tabs" role="tablist">

      {[
        ['admin', UserCog],
        ['superadmin', Crown],
      ]
        .map(([key, Icon]) => (

        <button
          type="button"
          role="tab"
          key={key}
          disabled={busy}
          aria-selected={role === key}
          className={role === key ? 'on' : ''}
          onClick={() => onChange(key)}
        >
          <Icon size={20} />
          {ROLES[key]}
        </button>

      ))}

    </div>
  );
}

// =============================================
// MAIN LOGIN COMPONENT
// =============================================

export default function Login({ setUser }) {

  const resetToken = new URLSearchParams(
    window.location.search
  ).get('resetToken');

  const [view, setView] = useState(
    resetToken ? 'reset' : 'in'
  );

  const [role, setRole] = useState('superadmin');

  const [f, setF] = useState({
    email: '',
    password: '',
  });

  const [r, setR] = useState({
    ...EMPTY_REGISTRATION,
  });

  const [otp, setOtp] = useState({
    ...EMPTY_OTP,
  });

  const [show, setShow] = useState(false);

  const [err, setErr] = useState('');
  const [ok, setOk] = useState('');
  const [busy, setBusy] = useState(false);

  const [newPassword, setNewPassword] =
    useState('');

  const [confirmPassword, setConfirmPassword] =
    useState('');

  // ===========================================
  // SCREEN NAVIGATION
  // ===========================================

  const go = nextView => {

    setView(nextView);

    setErr('');
    setOk('');
    setShow(false);

    setOtp({
      ...EMPTY_OTP,
    });

    setF(previous => ({
      ...previous,
      password: '',
    }));

    setNewPassword('');
    setConfirmPassword('');

    if (nextView === 'register') {

      setR({
        ...EMPTY_REGISTRATION,
      });

    }

    if (nextView === 'in' && resetToken) {

      window.history.replaceState(
        {},
        '',
        window.location.pathname
      );

    }
  };

  // ===========================================
  // CHANGE ACCOUNT ROLE
  // ===========================================

  const changeRole = nextRole => {

    if (busy) return;

    if (!ROLES[nextRole]) return;

    setRole(nextRole);

    setErr('');
    setOk('');
    setShow(false);

    setOtp({
      ...EMPTY_OTP,
    });

    setF(previous => ({
      ...previous,
      password: '',
    }));

    if (view === 'register') {

      setR({
        ...EMPTY_REGISTRATION,
      });

    }
  };

  // ===========================================
  // COMMON API HANDLER
  // ===========================================

  const run = fn => async event => {

    event?.preventDefault();

    if (busy) return;

    setErr('');
    setOk('');
    setBusy(true);

    try {

      await fn();

    } catch (error) {

      setErr(
        error.message ||
        'Something went wrong. Please try again.'
      );

    } finally {

      setBusy(false);

    }
  };

  // ===========================================
  // LOGIN SUCCESS
  // ===========================================

  const finish = response => {

    if (!response?.token || !response?.user) {

      throw new Error(
        'Invalid response from Java backend.'
      );

    }

    const authenticatedRole = String(
      response.user.role || ''
    ).toLowerCase();

    if (![...Object.keys(ROLES), 'employee'].includes(authenticatedRole)) {

      throw new Error(
        'Invalid account role received from backend.'
      );

    }

    const authenticatedUser = {
      ...response.user,
      role: authenticatedRole,
    };

    // SAVE AUTHENTICATED USER

    localStorage.setItem(
      'user',
      JSON.stringify(authenticatedUser)
    );

    // SAVE REAL JWT TOKEN

    localStorage.setItem(
      'token',
      response.token
    );

    setF(previous => ({
      ...previous,
      password: '',
    }));

    setOtp({
      ...EMPTY_OTP,
    });

    // OPEN RESPECTIVE DASHBOARD

    setUser(authenticatedUser);
  };

  // ===========================================
  // EMAIL AND PASSWORD LOGIN
  // ADMIN AND SUPER ADMIN
  // ===========================================

  const signIn = run(async () => {

    const email = checkLoginId(f.email);

    if (!email || !f.password) {

      throw new Error(
        'Please enter your email and password.'
      );

    }

    const response = await authApi.login({
      email,
      password: f.password,
    });

    finish(response);
  });

  // ===========================================
  // ADMIN / SUPER ADMIN REGISTRATION
  // ===========================================

  const register = run(async () => {

    const name = r.name.trim();

    const email =
      checkEmail(r.email);

    const mobile = r.mobile.trim();

    if (name.length < 2 || name.length > 150) {

      throw new Error(
        'Please enter a valid full name.'
      );

    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {

      throw new Error(
        'Please enter a valid email address.'
      );

    }

    if (!/^[6-9]\d{9}$/.test(mobile)) {

      throw new Error(
        'Please enter a valid 10-digit mobile number.'
      );

    }

    // CAPTURE CURRENT SELECTED ROLE

    const registrationRole = role;

    // REAL JAVA BACKEND REGISTRATION

    const response = await authApi.requestAccess({

      name,

      email,

      mobile,

      role: registrationRole,

    });

    if (
      response?.role &&
      response.role !== registrationRole
    ) {

      throw new Error(
        'Registration role mismatch. Please contact support.'
      );

    }

    // MAINTAIN REGISTERED ROLE

    setRole(registrationRole);

    // PRE-FILL REGISTERED EMAIL FOR LOGIN

    setF({
      email,
      password: '',
    });

    setR({
      ...EMPTY_REGISTRATION,
    });

    setOk(

      response?.message ||

      `${ROLES[registrationRole]} registration successful. ` +
      'Your login credentials have been sent ' +
      'to your registered email.'

    );
  });

  // ===========================================
  // SEND REAL 6-DIGIT EMAIL OTP
  // ===========================================

  const sendOtp = run(async () => {

    const email =
      checkEmail(f.email);

    if (!email) {

      throw new Error(
        'Please enter your registered email.'
      );

    }

    await authApi.otpSend({

      email,

    });

    setOtp({
      sent: true,
      code: '',
    });

    setOk(
      'If your account is registered, a 6-digit OTP ' +
      'will be sent to your email. Please check your inbox.'
    );
  });

  // ===========================================
  // VERIFY EMAIL OTP
  // ===========================================

  const verifyOtp = run(async () => {

    if (!/^\d{6}$/.test(otp.code)) {

      throw new Error(
        'Please enter a valid 6-digit OTP.'
      );

    }

    const response = await authApi.otpVerify({

      email: checkEmail(f.email),

      code: otp.code,

    });

    finish(response);
  });

  // ===========================================
  // RESEND EMAIL OTP
  // ===========================================

  const resendOtp = run(async () => {

    await authApi.otpSend({

      email: checkEmail(f.email),

    });

    setOtp({
      sent: true,
      code: '',
    });

    setOk(
      'OTP requested. Please check your registered email. ' +
      'Resending requires a 60-second interval.'
    );
  });

  // ===========================================
  // FORGOT PASSWORD
  // ===========================================

  const forgot = run(async () => {

    await authApi.forgotPassword({

      email: checkEmail(f.email),

    });

    setOk(
      'If this email belongs to an account, ' +
      'a password reset link has been sent.'
    );
  });

  // ===========================================
  // RESET PASSWORD
  // ===========================================

  const reset = run(async () => {

    if (!resetToken) {

      throw new Error(
        'Invalid reset password link.'
      );

    }

    if (Array.from(newPassword).length < 8) {

      throw new Error(
        'Password must contain at least 8 characters.'
      );

    }

    if (newPassword !== confirmPassword) {

      throw new Error(
        'Passwords do not match.'
      );

    }

    await authApi.resetPassword({

      token: resetToken,
      confirmPassword,

      newPassword,

    });

    localStorage.removeItem('token');
    localStorage.removeItem('user');

    setNewPassword('');
    setConfirmPassword('');

    setOk(
      'Password updated successfully. You can now log in.'
    );
  });

  // ===========================================
  // REUSABLE BACK BUTTON
  // ===========================================

  const backButton = (

    <button
      type="button"
      className="lg-back"
      disabled={busy}
      onClick={() => go('in')}
    >
      <ArrowLeft size={15} />
      Back to login
    </button>

  );

  // ===========================================
  // REUSABLE EMAIL FIELD
  // ===========================================

  const emailField = (

    <Field

      icon={Mail}

      type={view === 'in' ? 'text' : 'email'}
      required
      maxLength={254}
      autoComplete="username"
      autoCapitalize="none"
      spellCheck={false}
      placeholder={
        view === 'in'
          ? 'Email or employee ID'
          : 'Email address'
      }

      value={f.email}

      disabled={
        busy || (view === 'otp' && otp.sent)
      }

      onChange={event =>
        setF(previous => ({
          ...previous,
          email: event.target.value,
        }))
      }

    />

  );

  // ===========================================
  // PASSWORD VISIBILITY
  // ===========================================

  const passwordToggle = (

    <button

      type="button"

      className="lg-eye"

      aria-label={
        show ? 'Hide password' : 'Show password'
      }

      onClick={() =>
        setShow(previous => !previous)
      }

    >

      {show
        ? <EyeOff size={19} />
        : <Eye size={19} />
      }

    </button>

  );

  // ===========================================
  // ERROR AND SUCCESS MESSAGES
  // ===========================================

  const errorMessage = err && (

    <p className="err" role="alert">

      {err}

    </p>

  );

  const successMessage = ok && (

    <p className="lg-ok" role="status">

      <CheckCircle2 size={20} />

      {ok}

    </p>

  );

  // ===========================================
  // MAIN USER INTERFACE
  // ===========================================

  return (

    <div className="lg">

      <div
        className="lg-art"
        aria-hidden="true"
      />

      <a className="lg-web" href="/">
        <ArrowLeft size={18} />
        Back to website
      </a>

      <div
        className="lg-hero"
        aria-hidden="true"
      >

        <span className="bar1" />

        <h1>AUROV Projects</h1>

        <div className="tag">

          BUILD<i />MANAGE<i />DELIVER

        </div>

        <span className="bar2" />

        <em>

          Transforming Ideas into

          <br />

          Landmark Projects

        </em>

      </div>

      <div className="lg-spacer" />

      <div className="lg-card">

        <img

          className="lg-logo"

          src="/hrms/aurov-logo-login.png"

          alt="Aurov Projects"

        />

        {/* ===================================
            1. NORMAL LOGIN
        =================================== */}

        {view === 'in' && (

          <form onSubmit={signIn}>

            <h2>Login</h2>

            <p className="lg-sub">
              Sign in to your AUROV Projects account
            </p>

            {emailField}

            <Field

              icon={Lock}

              type={show ? 'text' : 'password'}

              required

              autoComplete="current-password"

              placeholder="Password"

              disabled={busy}

              value={f.password}

              right={passwordToggle}

              onChange={event =>
                setF(previous => ({
                  ...previous,
                  password: event.target.value,
                }))
              }

            />

            <div className="lg-opts">

              <span />

              <button

                type="button"

                className="lg-link"

                disabled={busy}

                onClick={() => go('forgot')}

              >

                Forgot Password?

              </button>

            </div>

            {errorMessage}

            <button

              type="submit"

              className="lg-btn"

              disabled={busy}

            >

              {busy
                ? 'Logging in...'
                : <>
                    Log In
                    <ArrowRight size={20} />
                  </>
              }

            </button>

            
            <button

              type="button"

              className="lg-btn alt"

              disabled={busy}

              onClick={() => go('otp')}

            >

              <ShieldCheck size={20} />

              Login with OTP

            </button>

            <div className="lg-register-options" aria-label="Registration options">
              {['admin', 'superadmin'].map(key => (
                <button key={key} type="button" className="lg-link" disabled={busy}
                  onClick={() => { setRole(key); go('register'); }}>
                  Register {ROLES[key]}
                </button>
              ))}
            </div>

          </form>

        )}

        {/* ===================================
            2. ADMIN / SUPER ADMIN REGISTRATION
        =================================== */}

        {view === 'register' && (

          <form onSubmit={register}>

            {backButton}

            {/* DYNAMIC REGISTRATION HEADING */}

            <h2>

              {ROLES[role]} Registration

            </h2>

            <p className="lg-sub">

              Enter your authorized {ROLES[role]} email
              and details. Your login password will
              be sent to your registered email.

            </p>

            {!ok && (

              <RoleTabs

                role={role}

                onChange={changeRole}

                busy={busy}

              />

            )}

            {ok ? (

              <>

                {successMessage}

                <button

                  type="button"

                  className="lg-btn"

                  onClick={() => go('in')}

                >

                  Continue to Login

                  <ArrowRight size={20} />

                </button>

              </>

            ) : (

              <>

                <Field

                  icon={User}

                  type="text"

                  required

                  maxLength={150}

                  autoComplete="name"

                  placeholder="Full name"

                  disabled={busy}

                  value={r.name}

                  onChange={event =>
                    setR(previous => ({
                      ...previous,
                      name: event.target.value,
                    }))
                  }

                />

                <Field

                  icon={Mail}

                  type="email"

                  required

                  maxLength={254}

                  autoComplete="email"

                  autoCapitalize="none"

                  spellCheck={false}

                  placeholder="Email address"

                  disabled={busy}

                  value={r.email}

                  onChange={event =>
                    setR(previous => ({
                      ...previous,
                      email: event.target.value,
                    }))
                  }

                />

                <Field

                  icon={Phone}

                  type="tel"

                  inputMode="numeric"

                  required

                  maxLength={10}

                  placeholder="Mobile number"

                  autoComplete="tel-national"

                  disabled={busy}

                  value={r.mobile}

                  onChange={event =>
                    setR(previous => ({
                      ...previous,
                      mobile: event.target.value
                        .replace(/\D/g, '')
                        .slice(0, 10),
                    }))
                  }

                />

                {errorMessage}

                <button

                  type="submit"

                  className="lg-btn"

                  disabled={busy}

                >

                  {busy
                    ? 'Sending request...'
                    : <>
                        Send Request
                        <ArrowRight size={20} />
                      </>
                  }

                </button>

              </>

            )}

          </form>

        )}

        {/* ===================================
            3. EMAIL OTP LOGIN
        =================================== */}

        {view === 'otp' && (

          <form
            onSubmit={otp.sent ? verifyOtp : sendOtp}
          >

            {backButton}

            <h2>

              OTP Login

            </h2>

            <p className="lg-sub">

              {otp.sent
                ? 'Enter the 6-digit OTP received on your email.'
                : 'We will send an OTP to your registered email.'
              }

            </p>

            <p className="lg-alt">
              OTP is for Admin and Super Admin only for now.
              Employees, please log in with your password.
            </p>

            {emailField}

            {otp.sent && (

              <Field

                icon={KeyRound}

                type="text"

                inputMode="numeric"

                autoComplete="one-time-code"

                maxLength={6}

                required

                placeholder="6-digit OTP"

                disabled={busy}

                value={otp.code}

                onChange={event =>
                  setOtp(previous => ({
                    ...previous,
                    code: event.target.value
                      .replace(/\D/g, '')
                      .slice(0, 6),
                  }))
                }

              />

            )}

            {successMessage}

            {errorMessage}

            <button

              type="submit"

              className="lg-btn"

              disabled={busy}

            >

              {busy
                ? 'Please wait...'
                : otp.sent
                  ? <>
                      Verify &amp; Log In
                      <ArrowRight size={20} />
                    </>
                  : <>
                      Send OTP
                      <ArrowRight size={20} />
                    </>
              }

            </button>

            {otp.sent && (

              <>

                <button

                  type="button"

                  className="lg-link lg-c"

                  disabled={busy}

                  onClick={resendOtp}

                >

                  Resend OTP

                </button>

                <button

                  type="button"

                  className="lg-link lg-c"

                  disabled={busy}

                  onClick={() => {

                    setOtp({
                      ...EMPTY_OTP,
                    });

                    setErr('');
                    setOk('');

                  }}

                >

                  Change Email

                </button>

              </>

            )}

          </form>

        )}

        {/* ===================================
            4. FORGOT PASSWORD
        =================================== */}

        {view === 'forgot' && (

          <form onSubmit={forgot}>

            {backButton}

            <h2>Forgot Password?</h2>

            <p className="lg-sub">

              Enter your registered email and we will
              send you a password reset link.

            </p>

            <p className="lg-alt">
              Employees: password reset is not available yet.
              Please contact HR.
            </p>

            {ok ? (

              <>

                {successMessage}

                <button

                  type="button"

                  className="lg-btn"

                  onClick={() => go('in')}

                >

                  Back to Login

                  <ArrowRight size={20} />

                </button>

              </>

            ) : (

              <>

                {emailField}

                {errorMessage}

                <button

                  type="submit"

                  className="lg-btn"

                  disabled={busy}

                >

                  {busy
                    ? 'Sending...'
                    : <>
                        Send Reset Link
                        <ArrowRight size={20} />
                      </>
                  }

                </button>

              </>

            )}

          </form>

        )}

        {/* ===================================
            5. RESET PASSWORD
        =================================== */}

        {view === 'reset' && (

          <form onSubmit={reset}>

            {backButton}

            <h2>Reset Password</h2>

            <p className="lg-sub">

              Use at least 8 characters for your
              AUROV HRMS account.

            </p>

            {ok ? (

              <>

                {successMessage}

                <button

                  type="button"

                  className="lg-btn"

                  onClick={() => go('in')}

                >

                  Continue to Login

                  <ArrowRight size={20} />

                </button>

              </>

            ) : (

              <>

                <Field

                  icon={Lock}

                  type={show ? 'text' : 'password'}

                  required

                  minLength={8}

                  autoComplete="new-password"

                  placeholder="New password"

                  disabled={busy}

                  right={passwordToggle}

                  value={newPassword}

                  onChange={event =>
                    setNewPassword(event.target.value)
                  }

                />

                <Field

                  icon={ShieldCheck}

                  type={show ? 'text' : 'password'}

                  required

                  minLength={8}

                  autoComplete="new-password"

                  placeholder="Confirm password"

                  disabled={busy}

                  value={confirmPassword}

                  onChange={event =>
                    setConfirmPassword(event.target.value)
                  }

                />

                {errorMessage}

                <button

                  type="submit"

                  className="lg-btn"

                  disabled={busy}

                >

                  {busy
                    ? 'Updating...'
                    : <>
                        Reset Password
                        <ArrowRight size={20} />
                      </>
                  }

                </button>

              </>

            )}

          </form>

        )}

      </div>

    </div>

  );
}
