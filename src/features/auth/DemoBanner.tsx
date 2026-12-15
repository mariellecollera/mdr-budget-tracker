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
    // Sticks to the top, below toasts and dialogs. The negative margin cancels
    // the page's desktop padding, so the bar reaches the top and both edges.
    <aside
      aria-label="Demo account"
      className="sticky top-0 z-30 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 px-4 py-2 text-center text-sm md:-mx-5 md:-mt-5 md:mb-3"
      style={{
        backgroundColor: "var(--color-bg-input)",
        borderBottom: "1px solid var(--color-border-input)",
        color: "var(--color-text-primary)",
      }}
    >
      <span>This is a demo account.</span>
      <button
        type="button"
        onClick={handleSignUp}
        className="font-bold underline hover:opacity-70"
      >
        Sign up to save your data
      </button>
    </aside>
  );
}
