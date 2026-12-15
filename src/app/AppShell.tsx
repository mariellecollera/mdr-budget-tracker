import { Outlet } from "react-router-dom";
import BackToTop from "../components/BackToTop";
import BottomNav from "../components/BottomNav";
import FolderTabs from "../components/FolderTabs";
import Header from "../components/Header";
import DemoBanner from "../features/auth/DemoBanner";
import { useCurrentUser } from "../features/profile/hooks";

/** The header, tabs and bottom nav around every signed-in page. */
export default function AppShell() {
  const { name } = useCurrentUser();

  return (
    <div
      // The bottom padding keeps content clear of the phone bottom nav.
      className="min-h-screen pb-20 md:p-5"
      style={{ backgroundColor: "var(--color-bg-app)" }}
    >
      <Header />
      <div className="px-4">
        <DemoBanner />
      </div>
      <div className="mx-auto max-w-[1016px] px-4 md:mt-5 md:px-5">
        <FolderTabs userName={name} />
        <main>
          <Outlet />
        </main>
      </div>
      <BottomNav userName={name} />
      <BackToTop />
    </div>
  );
}
