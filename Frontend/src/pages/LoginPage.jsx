import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import Button from "../components/common/Button";
import FormField from "../components/common/FormField";
import { useAuth } from "../context/AuthContext";

const initialForm = {
  name: "",
  email: "",
  phone: "",
  password: "",
  preferredLanguage: "English"
};

function LoginPage() {
  const { login, register, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const isRegister = location.pathname.replace(/\/+$/, "") === "/register";
  const formContentRef = useRef(null);
  const [formContentHeight, setFormContentHeight] = useState(0);
  const [formData, setFormData] = useState(initialForm);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) {
      const redirectTo = isRegister
        ? "/profile"
        : location.state?.from?.pathname || "/profile";
      navigate(redirectTo, { replace: true });
    }
  }, [user, isRegister, location.state, navigate]);

  useEffect(() => {
    setError("");
  }, [isRegister]);

  useLayoutEffect(() => {
    const content = formContentRef.current;

    if (!content) {
      return undefined;
    }

    const updateHeight = () => setFormContentHeight(content.scrollHeight);
    const observer = new ResizeObserver(updateHeight);

    observer.observe(content);
    updateHeight();

    return () => observer.disconnect();
  }, [isRegister, error, loading]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (isRegister) {
      if (!formData.name || !formData.email || !formData.password) {
        setError("Please fill in your name, email and password.");
        return;
      }

      if (formData.password.length < 6) {
        setError("Password must be at least 6 characters long.");
        return;
      }
    } else if (!formData.email || !formData.password) {
      setError("Please enter both email and password.");
      return;
    }

    setLoading(true);

    try {
      if (isRegister) {
        await register(formData);
        navigate("/profile", { replace: true });
      } else {
        const response = await login({
          email: formData.email,
          password: formData.password
        });
        const redirectTo = location.state?.from?.pathname || "/profile";
        navigate(redirectTo, { replace: true });
        return response;
      }
    } catch (submitError) {
      setError(
        submitError.message ||
          (isRegister ? "Registration failed. Please try again." : "Login failed. Please try again.")
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-layout">
        <section className="auth-story" aria-labelledby="auth-story-title">

          <h2 id="auth-story-title">
            Modern Farming
            <br />
            for a <span>Better Tomorrow</span>
          </h2>
          <p className="auth-story-description">
            Join FARM-TECH to find farm supplies, list products and manage orders.
          </p>
          <ul className="auth-story-features" aria-label="FARM-TECH features">
            <li>Farm marketplace</li>
            <li>Buyer and seller tools</li>
            <li>Simple order management</li>
          </ul>
        </section>

        <section className="auth-card auth-card--glass" data-mode={isRegister ? "register" : "login"} aria-labelledby="auth-title">
          <nav className="auth-mode-switch" aria-label="Account access">
            <span
              className={`auth-mode-indicator ${isRegister ? "is-register" : ""}`}
              aria-hidden="true"
            />
            <NavLink
              to="/login"
              state={location.state}
              className="auth-mode-link"
              aria-current={!isRegister ? "page" : undefined}
            >
              Login
            </NavLink>
            <NavLink
              to="/register"
              state={location.state}
              className="auth-mode-link"
              aria-current={isRegister ? "page" : undefined}
            >
              Register
            </NavLink>
          </nav>

          <div key={isRegister ? "signup-title" : "signin-title"} className="auth-header">
            <h1 id="auth-title">{isRegister ? "Create your account" : "Welcome Back!"}</h1>
            <p>{isRegister ? "Join the FARM-TECH community" : "Sign in to your FARM-TECH account"}</p>
          </div>

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <div
              className="auth-form-viewport"
              style={{ height: formContentHeight ? `${formContentHeight}px` : undefined }}
            >
              <div
                key={isRegister ? "register" : "login"}
                ref={formContentRef}
                className="auth-form-content"
              >
                <div className="auth-field-stack">
                  {isRegister ? (
                    <>
                      <FormField
                        id="register-name"
                        label="Full name"
                        name="name"
                        placeholder="Your name"
                        value={formData.name}
                        onChange={handleChange}
                      />

                      <FormField
                        id="register-email"
                        label="Email"
                        type="email"
                        name="email"
                        placeholder="you@example.com"
                        value={formData.email}
                        onChange={handleChange}
                      />

                      <FormField
                        id="register-phone"
                        label="Phone"
                        type="tel"
                        name="phone"
                        placeholder="Your phone number"
                        value={formData.phone}
                        onChange={handleChange}
                      />

                      <FormField
                        id="register-password"
                        label="Password"
                        type="password"
                        name="password"
                        placeholder="Minimum 6 characters"
                        value={formData.password}
                        onChange={handleChange}
                      />

                      <FormField
                        id="register-language"
                        label="Preferred language"
                        name="preferredLanguage"
                        value={formData.preferredLanguage}
                        onChange={handleChange}
                        options={[
                          { value: "English", label: "English" },
                          { value: "Hindi", label: "Hindi" },
                          { value: "Marathi", label: "Marathi" }
                        ]}
                      />
                    </>
                  ) : (
                    <>
                      <FormField
                        id="login-email"
                        label="Email"
                        type="email"
                        name="email"
                        placeholder="farmer@example.com"
                        value={formData.email}
                        onChange={handleChange}
                      />

                      <FormField
                        id="login-password"
                        label="Password"
                        type="password"
                        name="password"
                        placeholder="Enter your password"
                        value={formData.password}
                        onChange={handleChange}
                      />
                    </>
                  )}
                </div>

                {error && (
                  <div className="error-box" role="alert">
                    {error}
                  </div>
                )}

                <Button
                  type="submit"
                  className="full-width auth-submit-button"
                  disabled={loading}
                >
                  {loading
                    ? isRegister
                      ? "Creating account..."
                      : "Signing in..."
                    : isRegister
                      ? "Create account"
                      : "Login"}
                </Button>
              </div>
            </div>
          </form>

          <p className="auth-footer">
            {isRegister ? (
              <>
                Already have an account?{" "}
                <Link to="/login" state={location.state}>
                  Login
                </Link>
              </>
            ) : (
              <>
                Need an account?{" "}
                <Link to="/register" state={location.state}>
                  Create account
                </Link>
              </>
            )}
          </p>
        </section>
      </div>


    </div>
  );
}

export default LoginPage;
