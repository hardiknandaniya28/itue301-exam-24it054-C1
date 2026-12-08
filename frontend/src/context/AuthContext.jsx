import { createContext, useContext, useState } from 'react';

const TOKEN_STORAGE_KEY = 'swiftparcel_token';
const CUSTOMER_STORAGE_KEY = 'swiftparcel_customer';

const readStoredCustomer = () => {
  try {
    const raw = localStorage.getItem(CUSTOMER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY));
  const [customer, setCustomer] = useState(() => readStoredCustomer());

  const role = customer?.role || null;

  const login = (customerOrPayload, maybeToken) => {
    const nextCustomer = maybeToken
      ? customerOrPayload
      : customerOrPayload?.customer;
    const nextToken = maybeToken || customerOrPayload?.token;

    if (!nextCustomer || !nextToken) {
      throw new Error('Invalid login payload passed to AuthContext.login');
    }

    localStorage.setItem(TOKEN_STORAGE_KEY, nextToken);
    localStorage.setItem(CUSTOMER_STORAGE_KEY, JSON.stringify(nextCustomer));
    setToken(nextToken);
    setCustomer(nextCustomer);
  };

  const logout = () => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(CUSTOMER_STORAGE_KEY);
    setToken(null);
    setCustomer(null);
  };

  return (
    <AuthContext.Provider
      value={{
        customer,
        token,
        role,
        isAuthenticated: Boolean(token && customer),
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
