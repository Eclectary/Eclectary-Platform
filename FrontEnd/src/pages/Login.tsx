import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import type { FormEvent } from "react";
import {
  Link,
  useLocation,
  useNavigate,
} from "react-router-dom";

import Button from "../components/Button";
import StorefrontNav from "../components/StorefrontNav";
import { normalizeLoginError } from "../services/authErrors";
import "../styles/login.css";

type LoginErrors = {
  email?: string;
  password?: string;
  form?: string;
};

function getPostLoginDestination(state: unknown): string {
  if (!state || typeof state !== "object") return "/";

  const from = Reflect.get(state, "from");

  if (!from || typeof from !== "object") return "/";

  const pathname = Reflect.get(from, "pathname");
  const search = Reflect.get(from, "search");
  const hash = Reflect.get(from, "hash");

  if (
    typeof pathname !== "string" ||
    !pathname.startsWith("/") ||
    pathname.startsWith("//")
  ) {
    return "/";
  }

  const destination =
    `${pathname}` +
    `${typeof search === "string" ? search : ""}` +
    `${typeof hash === "string" ? hash : ""}`;

  try {
    const url = new URL(
      destination,
      window.location.origin
    );

    if (url.origin !== window.location.origin) {
      return "/";
    }

    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return "/";
  }
}

/* Decorative linework replaces the photographic panel. */

function LoginOrnaments() {
  return (
    <svg
      className="login-ornaments"
      viewBox="0 0 500 380"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
    >
      <g
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {/* Botanical stem */}

        <path d="M55 330C115 264 142 174 102 59" />

        <path d="M55 330C68 244 48 192 31 151" />

        <path d="M79 291C37 283 28 252 31 234C65 238 81 260 79 291Z" />

        <path d="M102 252C139 228 150 205 141 177C110 191 98 220 102 252Z" />

        <path d="M113 207C72 190 65 163 70 143C101 153 118 176 113 207Z" />

        <path d="M116 157C148 139 157 110 146 86C118 102 110 130 116 157Z" />

        <path d="M105 111C77 91 77 63 85 42C108 61 116 86 105 111Z" />

        <path d="M69 281C96 280 115 266 122 244C94 244 76 258 69 281Z" />

        {/* Crescent moon */}

        <path
          d="
            M397 59
            A65 65 0 1 0 439 173
            A73 73 0 0 1 397 59Z
          "
        />

        {/* Celestial accents */}

        <path d="M321 56V86M306 71H336" />

        <path d="M450 221V241M440 231H460" />

        <path d="M231 139V163M219 151H243" />

        <path d="M352 240V254M345 247H359" />

        <circle cx="286" cy="111" r="2.5" />

        <circle cx="427" cy="199" r="2.5" />

        <circle cx="313" cy="203" r="2" />

        <circle cx="192" cy="88" r="2" />

        <circle cx="387" cy="287" r="2" />

        <circle cx="196" cy="246" r="2" />

        {/* Small diamond accents */}

        <path d="M274 267L279 274L274 281L269 274Z" />

        <path d="M465 112L470 119L465 126L460 119Z" />
      </g>
    </svg>
  );
}

function Login() {
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);

  const [errors, setErrors] =
    useState<LoginErrors>({});

  const { login } = useAuth();

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    const nextErrors: LoginErrors = {};
    const normalizedEmail = email.trim();

    if (!normalizedEmail) {
      nextErrors.email =
        "Enter your email address.";
    } else if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
        normalizedEmail
      )
    ) {
      nextErrors.email =
        "Enter a valid email address.";
    }

    if (!password) {
      nextErrors.password =
        "Enter your password.";
    }

    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    try {
      await login(
        normalizedEmail,
        password,
        rememberMe
      );

      navigate(
        getPostLoginDestination(location.state),
        { replace: true }
      );
    } catch (error) {
      const authError = normalizeLoginError(error);

      setErrors({
        [authError.field]: authError.message,
      });
    }
  }

  return (
    <>
      <StorefrontNav />

      <div className="login-page">

        <section
          className="login-shell"
          aria-labelledby="login-title"
        >

          {/* LEFT LOGIN PANEL */}

          <div className="login-form-panel">

            <div className="login-heading">

              <span
                className="login-mark"
                aria-hidden="true"
              >
                E
              </span>

              <p className="login-kicker">
                Welcome back
              </p>

              <h1 id="login-title">
                Your finds are waiting.
              </h1>

              <p className="login-intro">
                Sign in to keep your favourites close
                and pick up where you left off.
              </p>

            </div>

            {/* LOGIN FORM */}

            <form
              className="login-form"
              onSubmit={handleSubmit}
              noValidate
            >

              <div className="login-field">

                <label htmlFor="email">
                  Email address
                </label>

                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(event) =>
                    setEmail(event.target.value)
                  }
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={
                    errors.email
                      ? "email-error"
                      : undefined
                  }
                />

                {errors.email && (
                  <p
                    className="login-error"
                    id="email-error"
                  >
                    {errors.email}
                  </p>
                )}

              </div>

              <div className="login-field">

                <div className="login-label-row">

                  <label htmlFor="password">
                    Password
                  </label>

                  <button
                    className="login-text-button"
                    type="button"
                    onClick={() =>
                      setShowPassword(
                        (isVisible) => !isVisible
                      )
                    }
                    aria-pressed={showPassword}
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>

                </div>

                <input
                  id="password"
                  name="password"
                  type={
                    showPassword
                      ? "text"
                      : "password"
                  }
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(event) =>
                    setPassword(event.target.value)
                  }
                  aria-invalid={
                    Boolean(errors.password)
                  }
                  aria-describedby={
                    errors.password
                      ? "password-error"
                      : undefined
                  }
                />

                {errors.password && (
                  <p
                    className="login-error"
                    id="password-error"
                  >
                    {errors.password}
                  </p>
                )}

              </div>

              <div className="login-options">

                <label className="login-checkbox">

                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(event) =>
                      setRememberMe(
                        event.target.checked
                      )
                    }
                  />

                  <span>Remember me</span>

                </label>

                <button
                  className="login-text-button"
                  type="button"
                  onClick={() =>
                    alert(
                      "Password reset is coming soon."
                    )
                  }
                >
                  Forgot password?
                </button>

              </div>

              {errors.form && (
                <p
                  className="login-error"
                  role="alert"
                >
                  {errors.form}
                </p>
              )}

              <div className="login-submit">

                <Button
                  type="submit"
                  size="lg"
                  fullWidth
                >
                  Sign in{" "}
                  <span aria-hidden="true">→</span>
                </Button>

              </div>

            </form>

            <p className="login-signup">

              New to Eclectary?{" "}

              <Link to="/account/register">
                Create an account
              </Link>

            </p>

          </div>

          {/* RIGHT DECORATIVE PANEL */}

          <aside className="login-visual">

            <LoginOrnaments />

            <div className="login-visual-content">

              <p className="login-visual-label">
                A marketplace with a point of view
              </p>

              <h2 className="login-quote">
                Find What
                <br />
                Calls to You!
              </h2>

              <div
                className="login-flourish"
                aria-hidden="true"
              >
                <span />
                <i />
                <span />
              </div>

              <p className="login-visual-description">
                Discover meaningful creations from
                independent makers.
              </p>

              <div className="login-visual-meta">

                <span>Independent makers</span>

                <span
                  className="login-meta-diamond"
                  aria-hidden="true"
                >
                  ✦
                </span>

                <span>Thoughtful goods</span>

              </div>

            </div>

          </aside>

        </section>

      </div>
    </>
  );
}

export default Login;