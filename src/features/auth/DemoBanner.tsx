import { useNavigate } from "react-router-dom";
import { useToast } from "../../context/ToastContext";
import { useSession } from "./useSession";

/** Tells a demo visitor that nothing can be changed, and offers sign up. */
export default function DemoBanner() {
  const { isDemo, signOut } = useSession();
  const { showToast } = useToast();
  const navigate = useNavigate();

  if (!isDemo) return null;

  async function handleSignUp() {
    try {
      await signOut();
      navigate("/signup", { replace: true });
    } catch {
      showToast("Couldn't leave the demo. Try again.");
    }
  }

  return (
    <aside
      aria-label="Demo account"
      className="mx-auto mb-4 flex max-w-[976px] flex-wrap items-center justify-center gap-x-3 gap-y-1 rounded-2xl px-4 py-2 text-center text-sm md:mt-4"
      style={{
        backgroundColor: "var(--color-bg-input)",
        border: "1px solid var(--color-border-input)",
        color: "var(--color-text-primary)",
      }}
    >
      <span>Demo account — read-only.</span>
      <button
        type="button"
        onClick={handleSignUp}
        className="font-bold underline hover:opacity-70"
      >
        Sign up to save your own data
      </button>
    </aside>
  );
}
