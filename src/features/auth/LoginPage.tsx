import { useState, type SyntheticEvent } from "react";
import { Link, useLocation } from "react-router-dom";
import Button from "../../components/Button";
import { signInWithGoogle, signInWithPassword } from "./api";
import AuthCard from "./AuthCard";
import AuthField from "./AuthField";
import AuthMessage from "./AuthMessage";
import AuthSwitch from "./AuthSwitch";
import DemoLink from "./DemoLink";
import GoogleButton from "./GoogleButton";
import { getLanding, type Landing } from "./landing";
import { destination } from "./redirect";
import { useSession } from "./useSession";
import { useSubmit } from "./useSubmit";
import { collectErrors, emailError } from "./validation";

const LANDING_NOTICES: Record<NonNullable<Landing>, string> = {
  "expired-link": "That link has expired or was already used. Log in below.",
  failed: "Sign-in didn't finish. Try again.",
  code: "If you just confirmed your email, log in to continue.",
};

export default function LoginPage() {
  const { state } = useLocation();
  const { signOutReason } = useSession();
  const { pending, error, submit } = useSubmit();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string }>(
    {},
  );

  const landing = getLanding();
  const notice =
    signOutReason === "expired"
      ? "Your session expired. Log in again."
      : landing && LANDING_NOTICES[landing];

  function handleSubmit(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    const found = collectErrors({
      email: emailError(email),
      password: password ? undefined : "Enter your password",
    });
    setErrors(found ?? {});
    // PublicOnly moves on once the session arrives.
    if (!found) submit(() => signInWithPassword(email.trim(), password));
  }

  return (
    <AuthCard
      title="Log In"
      subtitle="Log in to continue refining your budget."
      footer={<DemoLink />}
    >
      {notice && !error && <AuthMessage tone="notice">{notice}</AuthMessage>}

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
        <AuthField
          label="email"
          type="email"
          autoComplete="email"
          placeholder="name@example.com"
          value={email}
          onChange={setEmail}
          error={errors.email}
        />
        <AuthField
          label="password"
          type="password"
          autoComplete="current-password"
          placeholder="••••••••"
          value={password}
          onChange={setPassword}
          error={errors.password}
        />
        <Link
          to="/reset-password"
          className="self-end text-xs underline hover:opacity-70"
          style={{ color: "var(--color-text-secondary)" }}
        >
          Forgot password?
        </Link>
        {error && <AuthMessage>{error}</AuthMessage>}
        <div className="flex flex-col gap-3">
          <Button
            type="submit"
            variant="primary"
            disabled={pending}
            className="w-full py-3.5"
          >
            {pending ? "Logging in…" : "Log in"}
          </Button>
          <GoogleButton
            disabled={pending}
            onClick={() => submit(() => signInWithGoogle(destination(state)))}
          />
        </div>
      </form>

      <AuthSwitch
        prompt="New here?"
        label="Create an account"
        to="/signup"
        state={state}
      />
    </AuthCard>
  );
}
