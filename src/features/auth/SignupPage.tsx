import { useState, type SyntheticEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Button from "../../components/Button";
import { resendConfirmation, signInWithGoogle, signUp } from "./api";
import AuthCard from "./AuthCard";
import AuthField from "./AuthField";
import AuthMessage from "./AuthMessage";
import AuthSwitch from "./AuthSwitch";
import DemoLink from "./DemoLink";
import EmailSent from "./EmailSent";
import GoogleButton from "./GoogleButton";
import { destination } from "./redirect";
import { useSubmit } from "./useSubmit";
import {
  collectErrors,
  displayNameError,
  emailError,
  newPasswordError,
} from "./validation";

type Errors = Partial<Record<"name" | "email" | "password", string>>;

export default function SignupPage() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const { pending, error, submit } = useSubmit();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  /** Set once the confirmation email is on its way. */
  const [sentTo, setSentTo] = useState<string | null>(null);

  async function handleSubmit(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    const found = collectErrors({
      name: displayNameError(name),
      email: emailError(email),
      password: newPasswordError(password),
    });
    setErrors(found ?? {});
    if (found) return;

    const address = email.trim();
    const sent = await submit(() =>
      signUp({ displayName: name.trim(), email: address, password }),
    );
    if (sent) setSentTo(address);
  }

  if (sentTo) {
    return (
      <EmailSent
        subtitle={`We sent a confirmation link to ${sentTo}. Open it in this browser to finish signing up.`}
        resend={() => resendConfirmation(sentTo)}
        onBack={() => navigate("/login", { state })}
      />
    );
  }

  return (
    <AuthCard
      title="Sign Up"
      subtitle="Create an account to start refining your budget."
      footer={<DemoLink />}
    >
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
        <AuthField
          label="display name"
          autoComplete="nickname"
          placeholder="Mark S."
          value={name}
          onChange={setName}
          error={errors.name}
        />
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
          autoComplete="new-password"
          placeholder="At least 8 characters"
          value={password}
          onChange={setPassword}
          error={errors.password}
        />
        {error && <AuthMessage>{error}</AuthMessage>}
        <div className="flex flex-col gap-3">
          <Button
            type="submit"
            variant="primary"
            disabled={pending}
            className="w-full py-3.5"
          >
            {pending ? "Creating account…" : "Create account"}
          </Button>
          <GoogleButton
            disabled={pending}
            onClick={() => submit(() => signInWithGoogle(destination(state)))}
          />
        </div>
      </form>

      <AuthSwitch
        prompt="Already have an account?"
        label="Log in"
        to="/login"
        state={state}
      />
    </AuthCard>
  );
}
