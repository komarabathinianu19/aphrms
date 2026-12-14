
const BASE = (
  import.meta.env.VITE_API_URL ||
  'http://localhost:8085/api'
).replace(/\/+$/, '');

async function post(path, body) {
  let response;

  try {
    response = await fetch(`${BASE}${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });
  } catch (error) {
    throw new Error(
      'Unable to connect to Java backend. ' +
      'Check whether Spring Boot is running on port 8085.'
    );
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok || data.success === false) {
    throw new Error(
      data.error ||
      data.message ||
      `Request failed (${response.status})`
    );
  }

  return data;
}

export const authApi = {

  // SUPER ADMIN REGISTRATION
  requestAccess: data =>
    post('/auth/register', data),

  // EMPLOYEE / TEAM LEADER / HEAD LOGIN
  employeeLogin: data =>
    post('/employee/login', data),

  // EMAIL AND PASSWORD LOGIN
  login: data =>
    post('/auth/login', data),

  // SEND REAL EMAIL OTP
  otpSend: data =>
    post('/auth/otp/send', data),

  // VERIFY EMAIL OTP
  otpVerify: data =>
    post('/auth/otp/verify', data),

  // FORGOT PASSWORD
  forgotPassword: data =>
    post('/auth/forgot-password', data),

  // RESET PASSWORD
  resetPassword: data =>
    post('/auth/reset-password', data),

};
