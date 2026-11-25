import { LogOut } from "lucide-react";
import { useState } from "react";
import Button from "../../components/Button";
import Layout from "../../components/Layout";
import { useToast } from "../../context/ToastContext";
import { useSession } from "../auth/useSession";
import { useCurrentUser } from "./hooks";

/** Who is signed in, and Log out. Profile and Settings come later. */
export default function Account() {
  const { signOut } = useSession();
  const { name, email } = useCurrentUser();
  const { showToast } = useToast();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  async function handleLogOut() {
    setIsLoggingOut(true);
    try {
      await signOut();
    } catch {
      showToast("Couldn't log out. Check your connection and try again.");
      setIsLoggingOut(false);
    }
  }

  return (
    <Layout variant="panel">
      <h1
        className="font-display text-lg"
        style={{ color: "var(--color-text-primary)" }}
      >
        Account
      </h1>
      <p
        className="mt-4 text-sm font-bold break-words"
        style={{ color: "var(--color-text-primary)" }}
      >
        {name}
      </p>
      <p
        className="mt-1 text-sm break-all"
        style={{ color: "var(--color-text-secondary)" }}
      >
        {email}
      </p>
      <Button
        variant="secondary"
        className="mt-6"
        disabled={isLoggingOut}
        onClick={handleLogOut}
      >
        <LogOut size={16} aria-hidden="true" />
        {isLoggingOut ? "Logging out…" : "Log out"}
      </Button>
    </Layout>
  );
}
