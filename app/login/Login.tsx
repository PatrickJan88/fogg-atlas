"use client";
import { useLanguage, LanguagePicker } from "../Language";

import { useEffect, useState } from "react";
import { GithubLogo, GoogleLogo, ArrowRight } from "@phosphor-icons/react";
import { SessionWatch, accountRequest, changeSession } from "../UserSession";
import "../identity.css";

export default function Login({
  methods,
}: {
  methods: {
    local: boolean;
    google: boolean;
    github: boolean;
    email: boolean;
    mail: boolean;
  };
}) {
  const { ui } = useLanguage();

  const [mode, setMode] = useState<"in" | "up" | "forgot" | "reset">("in");
  const [busy, setBusy] = useState(false),
    [notice, say] = useState(""),
    [token, setToken] = useState("");
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const reset = params.get("token");
    if (reset && methods.mail) {
      setToken(reset);
      setMode("reset");
    }
    if (params.has("error")) say("Try your original sign-in method.");
    if (location.search) history.replaceState(null, "", "/login");
  }, [methods.mail]);
  const providers = ["google", "github"] as const;
  const signup = mode === "up",
    reset = mode === "reset",
    forgot = mode === "forgot";
  async function submit(data: FormData, provider?: "google" | "github") {
    if (busy) return;
    setBusy(true);
    say("");
    try {
      if (provider) {
        if (!methods[provider]) {
          say(
            (provider === "google" ? "Google" : "GitHub") +
              " sign-in is unavailable." +
              (methods.email ? " Use email for now." : ""),
          );
          return;
        }
        const { url } = await accountRequest("sign-in/social", {
          provider,
          callbackURL: "/account",
          errorCallbackURL: "/login?error=oauth",
          disableRedirect: true,
        });
        const expected =
          provider === "google"
            ? "https://accounts.google.com"
            : "https://github.com";
        if (!url || new URL(url).origin !== expected)
          throw Error("Sign-in is unavailable.");
        location.assign(url);
        return;
      }
      const email = String(data.get("email") || "").trim(),
        password = data.get("password");
      if (forgot) {
        await accountRequest("request-password-reset", {
          email,
          redirectTo: "/login",
        });
        say("If your account exists, check your inbox for a reset link.");
        return;
      }
      if (reset) {
        await accountRequest("reset-password", {
          token,
          newPassword: password,
        });
        setMode("in");
        say("Password updated.");
        return;
      }
      await accountRequest(signup ? "sign-up/email" : "sign-in/email", {
        email,
        password,
        callbackURL: "/account",
        ...(signup ? { name: String(data.get("name")).trim() } : {}),
      });
      if (signup && methods.mail) {
        setMode("in");
        say("Check your email to verify your account.");
        return;
      }
      changeSession("/account");
    } catch (e) {
      say(e instanceof Error ? e.message : "Unable to sign in.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="loginPage">
      <SessionWatch />
      <section className="loginCard">
        <div className="loginBody">
          <strong className="loginBrand">
            <img src="/logo.png" alt="" />
            Fogg Atlas
          </strong>
          <h1>
            {signup
              ? ui("Create account")
              : forgot
                ? ui("Reset password")
                : reset
                  ? ui("New password")
                  : ui("Sign in")}
          </h1>
          {!forgot && !reset && (
            <>
              <div className="socialRow">
                {providers.map((provider) => (
                  <button
                    key={provider}
                    disabled={busy}
                    type="button"
                    onClick={() => submit(new FormData(), provider)}
                  >
                    {provider === "google" ? (
                      <>
                        <GoogleLogo weight="bold" />
                        {ui("Continue with Google")}
                      </>
                    ) : (
                      <>
                        <GithubLogo weight="fill" />
                        {ui("Continue with GitHub")}
                      </>
                    )}
                  </button>
                ))}
              </div>
              {notice && <p role="status">{ui(notice)}</p>}
              {methods.email && <div className="orLine">{ui("or")}</div>}
            </>
          )}
          {methods.email && (
            <form
              key={mode}
              onSubmit={(e) => {
                e.preventDefault();
                void submit(new FormData(e.currentTarget));
              }}
            >
              {signup && (
                <label>
                  {ui("Display name")}
                  <input
                    required
                    minLength={1}
                    maxLength={70}
                    name="name"
                    autoComplete="name"
                  />
                </label>
              )}
              {!reset && (
                <label>
                  {ui("Email")}
                  <input
                    type="email"
                    name="email"
                    required
                    autoComplete="email"
                  />
                </label>
              )}
              {!forgot && (
                <label>
                  {ui("Password")}
                  <input
                    type="password"
                    name="password"
                    required
                    minLength={12}
                    maxLength={128}
                    placeholder={
                      signup || reset ? ui("At least 12 characters") : undefined
                    }
                    autoComplete={
                      signup || reset ? "new-password" : "current-password"
                    }
                  />
                </label>
              )}
              {methods.mail && mode === "in" && (
                <button
                  type="button"
                  className="loginLink"
                  onClick={() => {
                    say("");
                    setMode("forgot");
                  }}
                >
                  {ui("Forgot password?")}
                </button>
              )}
              <button className="loginSubmit" disabled={busy}>
                {busy
                  ? ui("Please wait…")
                  : signup
                    ? ui("Create account")
                    : forgot
                      ? ui("Send reset link")
                      : reset
                        ? ui("Update password")
                        : ui("Sign in")}{" "}
                <ArrowRight />
              </button>
            </form>
          )}
          {(forgot || reset) && notice && <p role="status">{ui(notice)}</p>}
          {methods.email && (
            <button
              className="loginLink"
              onClick={() => {
                say("");
                setMode(mode === "in" ? "up" : "in");
              }}
            >
              {mode === "in" ? ui("Create account") : ui("Back to sign in")}
            </button>
          )}
        </div>
      </section>
      <LanguagePicker footer />
    </main>
  );
}
