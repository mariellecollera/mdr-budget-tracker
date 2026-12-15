import { useState } from "react";
import Button from "../../components/Button";
import AuthCard from "./AuthCard";
import AuthMessage from "./AuthMessage";
import AuthSwitch from "./AuthSwitch";
import DemoLink from "./DemoLink";
import { useSubmit } from "./useSubmit";

interface EmailSentProps {
  subtitle: string;
  resend: () => Promise<void>;
  onBack: () => void;
}

/** "Check Your Email", after sign up or a reset request. */
export default function EmailSent({
  subtitle,
  resend,
  onBack,
}: EmailSentProps) {
  const { pending, error, submit } = useSubmit();
  const [wasResent, setWasResent] = useState(false);

  async function handleResend() {
    setWasResent(false);
    if (await submit(resend)) setWasResent(true);
  }

  return (
    <AuthCard
      title="Check Your Email"
      subtitle={subtitle}
      footer={<DemoLink />}
    >
      {error && <AuthMessage>{error}</AuthMessage>}
      {wasResent && <AuthMessage tone="notice">Link sent again.</AuthMessage>}
      <Button variant="primary" className="w-full py-3.5" onClick={onBack}>
        Back to log in
      </Button>
      <AuthSwitch
        prompt="Didn't get it?"
        label={pending ? "Sending…" : "Resend link"}
        onClick={handleResend}
      />
    </AuthCard>
  );
}
