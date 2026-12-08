import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const NavBar = () => {
  const { customer, role, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link className="navbar-brand" to={isAuthenticated ? '/my-parcels' : '/login'}>
          SwiftParcel
        </Link>

        <nav className="navbar-links" aria-label="Main navigation">
          {isAuthenticated ? (
            <>
              <Link className="nav-link" to="/book">
                Book Parcel
              </Link>
              <Link className="nav-link" to="/my-parcels">
                My Parcels
              </Link>
              {role === 'agent' && (
                <Link className="nav-link nav-link-agent" to="/agent">
                  Agent Panel
                </Link>
              )}
              <div className="nav-user">
                <span className="nav-user-name">
                  {customer?.name} <small className="role-pill">{role}</small>
                </span>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={handleLogout}
                >
                  Logout
                </button>
              </div>
            </>
          ) : (
            <Link className="nav-link" to="/login">
              Login
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
};

export default NavBar;
