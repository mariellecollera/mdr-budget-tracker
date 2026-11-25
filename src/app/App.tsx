import { Route, Routes } from "react-router-dom";
import LoginPage from "../features/auth/LoginPage";
import PublicOnly from "../features/auth/PublicOnly";
import RequireAuth from "../features/auth/RequireAuth";
import ResetPage from "../features/auth/ResetPage";
import SignupPage from "../features/auth/SignupPage";
import Bills from "../features/bills/Bills";
import Dashboard from "../features/dashboard/Dashboard";
import Account from "../features/profile/Account";
import Summary from "../features/summary/Summary";
import AddTransaction from "../features/transactions/AddTransaction";
import TransactionDetail from "../features/transactions/TransactionDetail";
import Transactions from "../features/transactions/Transactions";
import AppShell from "./AppShell";

export default function App() {
  return (
    <Routes>
      <Route element={<PublicOnly />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
      </Route>
      <Route path="/reset-password" element={<ResetPage />} />

      <Route element={<RequireAuth />}>
        <Route element={<AppShell />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/transactions" element={<Transactions />} />
          <Route path="/bills" element={<Bills />} />
          <Route path="/summary" element={<Summary />} />
          <Route path="/account" element={<Account />} />
          <Route path="/add" element={<AddTransaction />} />
          <Route path="/transaction/:id" element={<TransactionDetail />} />
          {/* Unknown paths keep the navigation; the 404 page comes later. */}
          <Route path="*" element={null} />
        </Route>
      </Route>
    </Routes>
  );
}
