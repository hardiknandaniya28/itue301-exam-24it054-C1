import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage, loginUser, registerUser } from '../services/api';

const LoginPage = () => {
  const { isAuthenticated, role, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (isAuthenticated) {
    const defaultRoute = role === 'agent' ? '/agent' : '/my-parcels';
    return <Navigate to={defaultRoute} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const response = isRegisterMode
        ? await registerUser({ name, email, password, phone })
        : await loginUser({ email, password });

      const authPayload = response.data;
      login(authPayload);

      const fromPath = location.state?.from?.pathname;
      if (fromPath && fromPath !== '/login') {
        navigate(fromPath, { replace: true });
      } else {
        navigate(
          authPayload.customer?.role === 'agent' ? '/agent' : '/my-parcels',
          { replace: true }
        );
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Authentication failed'));
    } finally {
      setSubmitting(false);
    }
  };

  const toggleMode = () => {
    setIsRegisterMode((prev) => !prev);
    setError('');
  };

  return (
    <section className="page-container auth-container">
      <div className="card auth-card">
        <div className="auth-header">
          <h1>{isRegisterMode ? 'Create Account' : 'Sign In to SwiftParcel'}</h1>
          <p className="muted-text">
            {isRegisterMode
              ? 'Register as a customer to book and track parcels.'
              : 'Enter your credentials to manage your courier bookings.'}
          </p>
        </div>

        {error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="form-stack">
          {isRegisterMode && (
            <div className="form-group">
              <label htmlFor="name">Full Name</label>
              <input
                id="name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Aarav Patel"
                required
              />
            </div>
          )}

          <div className="form-group">
            <label htmlFor="email">Email Address</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              minLength={6}
              required
            />
          </div>

          {isRegisterMode && (
            <div className="form-group">
              <label htmlFor="phone">Phone (Optional)</label>
              <input
                id="phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="9876543210"
              />
            </div>
          )}

          <button
            type="submit"
            className="btn btn-primary btn-full"
            disabled={submitting}
          >
            {submitting
              ? 'Please wait...'
              : isRegisterMode
                ? 'Register'
                : 'Login'}
          </button>
        </form>

        <div className="auth-footer">
          <span>
            {isRegisterMode ? 'Already have an account?' : 'New to SwiftParcel?'}
          </span>{' '}
          <button
            type="button"
            className="btn-link"
            onClick={toggleMode}
          >
            {isRegisterMode ? 'Sign In' : 'Create Customer Account'}
          </button>
        </div>
      </div>
    </section>
  );
};

export default LoginPage;
