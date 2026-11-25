import { useState, type SyntheticEvent } from "react";
import { Navigate, useNavigate, useSearchParams } from "react-router-dom";
import Button from "../../components/Button";
import { useToast } from "../../context/ToastContext";
import { sendResetLink, updatePassword } from "./api";
import AuthCard from "./AuthCard";
import AuthField from "./AuthField";
import AuthLoading from "./AuthLoading";
import AuthMessage from "./AuthMessage";
import AuthSwitch from "./AuthSwitch";
import DemoLink from "./DemoLink";
import EmailSent from "./EmailSent";
import { getLanding } from "./landing";
import { useSession } from "./useSession";
import { useSubmit } from "./useSubmit";
import { emailError, newPasswordError } from "./validation";

/**
 * /reset-password asks for the email link. The link comes back with
 * `?step=new` and a session, which opens the new password form.
 */
export default function ResetPage() {
  const { status, isDemo } = useSession();
  const [params] = useSearchParams();
  const isNewStep = params.get("step") === "new";
  const landing = getLanding();
  const linkFailed = landing === "expired-link" || landing === "failed";

  if (status === "loading") return <AuthLoading />;
  if (status === "signedIn") {
    // Only the email link opens the form, and the demo's password is fixed.
    return isNewStep && !isDemo && !linkFailed ? (
      <NewPassword />
    ) : (
      <Navigate to="/" replace />
    );
  }
  return <RequestLink linkFailed={isNewStep || linkFailed} />;
}

function RequestLink({ linkFailed }: { linkFailed: boolean }) {
  const navigate = useNavigate();
  const { pending, error, submit } = useSubmit();
  const [email, setEmail] = useState("");
  const [fieldError, setFieldError] = useState<string>();
  const [sentTo, setSentTo] = useState<string | null>(null);

  async function handleSubmit(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    const found = emailError(email);
    setFieldError(found);
    if (found) return;

    const address = email.trim();
    if (await submit(() => sendResetLink(address))) setSentTo(address);
  }

  if (sentTo) {
    return (
      <EmailSent
        subtitle={`We sent a reset link to ${sentTo}. It expires in 1 hour.`}
        resend={() => sendResetLink(sentTo)}
        onBack={() => navigate("/login")}
      />
    );
  }

  return (
    <AuthCard
      title="Reset Password"
      subtitle="Enter your email and we'll send you a link to reset your password."
      footer={<DemoLink />}
    >
      {linkFailed && !error && (
        <AuthMessage tone="notice">
          That reset link has expired or was opened in a different browser.
          Request a new one.
        </AuthMessage>
      )}
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
        <AuthField
          label="email"
          type="email"
          autoComplete="email"
          placeholder="name@example.com"
          value={email}
          onChange={setEmail}
          error={fieldError}
        />
        {error && <AuthMessage>{error}</AuthMessage>}
        <Button
          type="submit"
          variant="primary"
          disabled={pending}
          className="w-full py-3.5"
        >
          {pending ? "Sending…" : "Send reset link"}
        </Button>
      </form>
      <AuthSwitch prompt="Remembered it?" label="Log in" to="/login" />
    </AuthCard>
  );
}

function NewPassword() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { pending, error, submit } = useSubmit();
  const [password, setPassword] = useState("");
  const [fieldError, setFieldError] = useState<string>();

  async function handleSubmit(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    const found = newPasswordError(password);
    setFieldError(found);
    if (found) return;

    if (await submit(() => updatePassword(password))) {
      showToast("Password updated.");
      navigate("/", { replace: true });
    }
  }

  return (
    <AuthCard
      title="Set a New Password"
      subtitle="Choose a password you haven't used here before."
    >
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
        <AuthField
          label="new password"
          type="password"
          autoComplete="new-password"
          placeholder="At least 8 characters"
          value={password}
          onChange={setPassword}
          error={fieldError}
        />
        {error && <AuthMessage>{error}</AuthMessage>}
        <Button
          type="submit"
          variant="primary"
          disabled={pending}
          className="w-full py-3.5"
        >
          {pending ? "Updating…" : "Update password"}
        </Button>
      </form>
    </AuthCard>
  );
}
