import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

import Button from "../components/Button";
import StorefrontNav from "../components/StorefrontNav";
import { normalizeRegistrationError } from "../services/authErrors";

import "../styles/login.css";
import "../styles/register.css";

type RegisterErrors = {
  fullName?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
  agreeToTerms?: string;
  form?: string;
};

/* Botanical and celestial artwork matching the login page. */

function RegisterOrnaments() {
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

function Register() {
  const navigate = useNavigate();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] =
    useState("");

  const [showPassword, setShowPassword] =
    useState(false);

  const [agreeToTerms, setAgreeToTerms] =
    useState(false);

  const [errors, setErrors] =
    useState<RegisterErrors>({});

  const { register } = useAuth();

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    const nextErrors: RegisterErrors = {};

    const normalizedName = fullName.trim();
    const normalizedEmail = email.trim();

    if (!normalizedName) {
      nextErrors.fullName =
        "Enter your full name.";
    }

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
    } else if (password.length < 8) {
      nextErrors.password =
        "Use at least 8 characters.";
    }

    if (!confirmPassword) {
      nextErrors.confirmPassword =
        "Confirm your password.";
    } else if (password !== confirmPassword) {
      nextErrors.confirmPassword =
        "Passwords do not match.";
    }

    if (!agreeToTerms) {
      nextErrors.agreeToTerms =
        "Please agree to the terms to continue.";
    }

    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    try {
      await register(
        normalizedEmail,
        password,
        confirmPassword
      );

      navigate("/");
    } catch (error) {
      const authError =
        normalizeRegistrationError(error);

      setErrors({
        [authError.field]: authError.message,
      });
    }
  }

  return (
    <>
      <StorefrontNav />

      <div className="login-page register-page">

        <section
          className="login-shell"
          aria-labelledby="register-title"
        >

          {/* LEFT REGISTRATION PANEL */}

          <div className="login-form-panel">

            <div className="login-heading">

              <span
                className="login-mark"
                aria-hidden="true"
              >
                E
              </span>

              <p className="login-kicker">
                Create account
              </p>

              <h1 id="register-title">
                Join the Eclectary community.
              </h1>

              <p className="login-intro">
                Start collecting thoughtful finds
                and discover pieces that feel personal.
              </p>

            </div>

            {/* REGISTRATION FORM */}

            <form
              className="login-form"
              onSubmit={handleSubmit}
              noValidate
            >

              {/* FULL NAME */}

              <div className="login-field">

                <label htmlFor="fullName">
                  Full name
                </label>

                <input
                  id="fullName"
                  name="fullName"
                  type="text"
                  autoComplete="name"
                  placeholder="Your name"
                  value={fullName}
                  onChange={(event) =>
                    setFullName(event.target.value)
                  }
                  aria-invalid={
                    Boolean(errors.fullName)
                  }
                  aria-describedby={
                    errors.fullName
                      ? "fullName-error"
                      : undefined
                  }
                />

                {errors.fullName && (
                  <p
                    className="login-error"
                    id="fullName-error"
                  >
                    {errors.fullName}
                  </p>
                )}

              </div>

              {/* EMAIL ADDRESS */}

              <div className="login-field">

                <label htmlFor="register-email">
                  Email address
                </label>

                <input
                  id="register-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(event) =>
                    setEmail(event.target.value)
                  }
                  aria-invalid={
                    Boolean(errors.email)
                  }
                  aria-describedby={
                    errors.email
                      ? "register-email-error"
                      : undefined
                  }
                />

                {errors.email && (
                  <p
                    className="login-error"
                    id="register-email-error"
                  >
                    {errors.email}
                  </p>
                )}

              </div>

              {/* PASSWORD */}

              <div className="login-field">

                <div className="login-label-row">

                  <label htmlFor="register-password">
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
                  id="register-password"
                  name="password"
                  type={
                    showPassword
                      ? "text"
                      : "password"
                  }
                  autoComplete="new-password"
                  placeholder="Create a password"
                  value={password}
                  onChange={(event) =>
                    setPassword(event.target.value)
                  }
                  aria-invalid={
                    Boolean(errors.password)
                  }
                  aria-describedby={
                    errors.password
                      ? "register-password-error"
                      : undefined
                  }
                />

                {errors.password && (
                  <p
                    className="login-error"
                    id="register-password-error"
                  >
                    {errors.password}
                  </p>
                )}

              </div>

              {/* CONFIRM PASSWORD */}

              <div className="login-field">

                <label htmlFor="confirmPassword">
                  Confirm password
                </label>

                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type={
                    showPassword
                      ? "text"
                      : "password"
                  }
                  autoComplete="new-password"
                  placeholder="Re-enter password"
                  value={confirmPassword}
                  onChange={(event) =>
                    setConfirmPassword(
                      event.target.value
                    )
                  }
                  aria-invalid={
                    Boolean(errors.confirmPassword)
                  }
                  aria-describedby={
                    errors.confirmPassword
                      ? "confirmPassword-error"
                      : undefined
                  }
                />

                {errors.confirmPassword && (
                  <p
                    className="login-error"
                    id="confirmPassword-error"
                  >
                    {errors.confirmPassword}
                  </p>
                )}

              </div>

              {/* TERMS AND PRIVACY AGREEMENT */}

              <div className="register-terms">

                <label
                  className="
                    login-checkbox
                    register-terms-label
                  "
                >

                  <input
                    type="checkbox"
                    id="agreeToTerms"
                    name="agreeToTerms"
                    checked={agreeToTerms}
                    onChange={(event) => {
                      const isChecked =
                        event.target.checked;

                      setAgreeToTerms(isChecked);

                      if (
                        isChecked &&
                        errors.agreeToTerms
                      ) {
                        setErrors((current) => ({
                          ...current,
                          agreeToTerms: undefined,
                        }));
                      }
                    }}
                    aria-invalid={
                      Boolean(errors.agreeToTerms)
                    }
                    aria-describedby={
                      errors.agreeToTerms
                        ? "agreeToTerms-error"
                        : undefined
                    }
                  />

                  <span>
                    I agree to the{" "}
                    <span className="register-policy-text">
                      terms
                    </span>
                    {" "}and{" "}
                    <span className="register-policy-text">
                      privacy policy
                    </span>
                    .
                  </span>

                </label>

                {errors.agreeToTerms && (
                  <p
                    className="login-error"
                    id="agreeToTerms-error"
                  >
                    {errors.agreeToTerms}
                  </p>
                )}

              </div>

              {/* REGISTRATION ERRORS */}

              {errors.form && (
                <p
                  className="login-error"
                  role="alert"
                >
                  {errors.form}
                </p>
              )}

              {/* CREATE ACCOUNT BUTTON */}

              <div className="login-submit">

                <Button
                  type="submit"
                  size="lg"
                  fullWidth
                >
                  Create account{" "}
                  <span aria-hidden="true">→</span>
                </Button>

              </div>

            </form>

            {/* EXISTING ACCOUNT */}

            <p className="login-signup">

              Already have an account?{" "}

              <Link to="/account/login">
                Sign in
              </Link>

            </p>

          </div>

          {/* RIGHT DECORATIVE PANEL */}

          <aside className="login-visual">

            <RegisterOrnaments />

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

export default Register;