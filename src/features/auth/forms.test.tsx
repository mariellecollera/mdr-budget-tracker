import { fireEvent, screen, waitFor } from "@testing-library/react";
import { Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { authError, fakeAuth, fakeSession } from "../../test/fakeAuth";
import { renderApp } from "../../test/renderApp";
import { readLanding } from "./landing";
import LoginPage from "./LoginPage";
import ResetPage from "./ResetPage";
import SignupPage from "./SignupPage";

const supabase = vi.hoisted(() => ({ client: null as unknown }));

vi.mock("../../lib/supabase", () => ({
  getSupabase: () => supabase.client,
}));

let fake: ReturnType<typeof fakeAuth>;

function start(session = null as ReturnType<typeof fakeSession> | null) {
  fake = fakeAuth(session);
  supabase.client = fake;
}

function renderAt(path: string) {
  return renderApp(
    <Routes>
      <Route path="/" element={<p>Dashboard screen</p>} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />
      <Route path="/reset-password" element={<ResetPage />} />
    </Routes>,
    path,
  );
}

function type(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

function click(name: string) {
  fireEvent.click(screen.getByRole("button", { name }));
}

/** The error message that a field points to, if any. */
function errorOf(label: string) {
  const id = screen.getByLabelText(label).getAttribute("aria-describedby");
  return id ? document.getElementById(id)?.textContent : undefined;
}

beforeEach(() => start());
afterEach(() => vi.unstubAllEnvs());

describe("Log in", () => {
  it("asks for a valid email and a password before sending", () => {
    renderAt("/login");
    type("email", "mark@");

    click("Log in");

    expect(errorOf("email")).toBe("Enter a valid email address");
    expect(errorOf("password")).toBe("Enter your password");
    expect(fake.auth.signInWithPassword).not.toHaveBeenCalled();
  });

  it("sends the trimmed email and the password", async () => {
    renderAt("/login");
    type("email", " mark@example.com ");
    type("password", " spaces kept ");

    click("Log in");

    await waitFor(() =>
      expect(fake.auth.signInWithPassword).toHaveBeenCalledWith({
        email: "mark@example.com",
        password: " spaces kept ",
      }),
    );
  });

  it.each([
    ["invalid_credentials", "That email and password don't match."],
    [
      "email_not_confirmed",
      "Confirm your email first. Check your inbox for the link.",
    ],
    [
      "over_request_rate_limit",
      "Too many attempts. Try again in a few minutes.",
    ],
    ["unexpected_failure", "Something went wrong. Try again."],
  ])("explains %s", async (code, message) => {
    fake.auth.signInWithPassword.mockResolvedValueOnce({
      error: authError(code),
    });
    renderAt("/login");
    type("email", "mark@example.com");
    type("password", "wrong password");

    click("Log in");

    expect(await screen.findByText(message)).toBeTruthy();
  });

  it("shows and hides the password without submitting", () => {
    renderAt("/login");
    const input = screen.getByLabelText("password");
    const eye = screen.getByRole("button", { name: "Show password" });

    fireEvent.click(eye);
    expect(input.getAttribute("type")).toBe("text");
    expect(eye.getAttribute("aria-pressed")).toBe("true");

    fireEvent.click(eye);
    expect(input.getAttribute("type")).toBe("password");
    expect(fake.auth.signInWithPassword).not.toHaveBeenCalled();
    expect(errorOf("email")).toBeUndefined();
  });

  it("starts Google sign-in and asks to come back here", async () => {
    renderAt("/login");

    click("Continue with Google");

    await waitFor(() =>
      expect(fake.auth.signInWithOAuth).toHaveBeenCalledWith({
        provider: "google",
        options: { redirectTo: `${window.location.origin}/` },
      }),
    );
  });

  it("signs in to the demo account", async () => {
    vi.stubEnv("VITE_DEMO_EMAIL", "demo@example.com");
    vi.stubEnv("VITE_DEMO_PASSWORD", "demo password");
    const { location } = renderAt("/login");

    click("Try the demo");

    await waitFor(() => expect(location()).toBe("/"));
    expect(fake.auth.signInWithPassword).toHaveBeenCalledWith({
      email: "demo@example.com",
      password: "demo password",
    });
  });

  it("says when the demo is not set up", async () => {
    vi.stubEnv("VITE_DEMO_EMAIL", "");
    renderAt("/login");

    click("Try the demo");

    expect(await screen.findByText("The demo isn't set up yet.")).toBeTruthy();
    expect(fake.auth.signInWithPassword).not.toHaveBeenCalled();
  });
});

describe("Sign up", () => {
  function fill(name: string, email: string, password: string) {
    type("display name", name);
    type("email", email);
    type("password", password);
    click("Create account");
  }

  it.each([
    ["display name", "   ", "Enter a display name"],
    ["display name", "x".repeat(41), "Use 40 characters or fewer"],
    ["email", "mark.example.com", "Enter a valid email address"],
    ["password", "1234567", "Use at least 8 characters"],
  ])("rejects a bad %s", (field, value, message) => {
    renderAt("/signup");
    const values: Record<string, string> = {
      "display name": "Mark S.",
      email: "mark@example.com",
      password: "12345678",
      [field]: value,
    };

    fill(values["display name"], values.email, values.password);

    expect(errorOf(field)).toBe(message);
    expect(fake.auth.signUp).not.toHaveBeenCalled();
  });

  it("creates the account and asks to check the email", async () => {
    renderAt("/signup");

    fill("  Mark S.  ", "mark@example.com", "12345678");

    expect(
      await screen.findByRole("heading", { name: "Check Your Email" }),
    ).toBeTruthy();
    expect(fake.auth.signUp).toHaveBeenCalledWith({
      email: "mark@example.com",
      password: "12345678",
      options: {
        data: { display_name: "Mark S." },
        emailRedirectTo: `${window.location.origin}/`,
      },
    });

    click("Resend link");

    expect(await screen.findByText("Link sent again.")).toBeTruthy();
    expect(fake.auth.resend).toHaveBeenCalledOnce();
  });
});

describe("Reset password", () => {
  it("sends the reset link", async () => {
    renderAt("/reset-password");
    type("email", "mark@example.com");

    click("Send reset link");

    expect(
      await screen.findByText(/We sent a reset link to mark@example.com/),
    ).toBeTruthy();
    expect(fake.auth.resetPasswordForEmail).toHaveBeenCalledWith(
      "mark@example.com",
      { redirectTo: `${window.location.origin}/reset-password?step=new` },
    );
  });

  it("says so when the link did not sign the user in", () => {
    renderAt("/reset-password?step=new");

    expect(screen.getByText(/That reset link has expired/)).toBeTruthy();
    expect(screen.getByLabelText("email")).toBeTruthy();
  });

  it("saves the new password from the email link", async () => {
    start(fakeSession());
    renderAt("/reset-password?step=new");

    type("new password", "short");
    click("Update password");
    expect(errorOf("new password")).toBe("Use at least 8 characters");
    expect(fake.auth.updateUser).not.toHaveBeenCalled();

    type("new password", "long enough");
    click("Update password");

    expect(await screen.findByText("Dashboard screen")).toBeTruthy();
    expect(fake.auth.updateUser).toHaveBeenCalledWith({
      password: "long enough",
    });
  });

  it.each([
    ["without an email link", "/reset-password", false],
    ["in the demo account", "/reset-password?step=new", true],
  ])("leaves a signed-in visit %s", (_name, path, demo) => {
    start(fakeSession({ demo }));

    renderAt(path);

    expect(screen.getByText("Dashboard screen")).toBeTruthy();
  });
});

describe("readLanding", () => {
  it.each([
    ["", "", null],
    ["?code=abc", "", "code"],
    ["?error=access_denied&error_code=otp_expired", "", "expired-link"],
    ["", "#error=access_denied&error_code=otp_expired", "expired-link"],
    ["?error=access_denied", "", "failed"],
  ])("reads %j %j", (search, hash, expected) => {
    expect(readLanding(search, hash)).toBe(expected);
  });
});
