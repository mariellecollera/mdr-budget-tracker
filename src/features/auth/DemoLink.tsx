import { ArrowRight } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import TextLink from "../../components/TextLink";
import { signInToDemo } from "./api";
import AuthMessage from "./AuthMessage";
import { destination } from "./redirect";
import { useSubmit } from "./useSubmit";

/** "Try the demo", shown under the auth cards. */
export default function DemoLink() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const { pending, error, submit } = useSubmit();

  async function tryDemo() {
    if (await submit(signInToDemo)) {
      navigate(destination(state), { replace: true });
    }
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <TextLink onClick={tryDemo} disabled={pending}>
        {pending ? "Opening the demo…" : "Try the demo"}
        <ArrowRight size={16} aria-hidden="true" />
      </TextLink>
      {error && <AuthMessage>{error}</AuthMessage>}
    </div>
  );
}
