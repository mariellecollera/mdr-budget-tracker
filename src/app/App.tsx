import { Navigate, Route, Routes, useParams } from "react-router-dom";
import LoginPage from "../features/auth/LoginPage";
import PublicOnly from "../features/auth/PublicOnly";
import RequireAuth from "../features/auth/RequireAuth";
import ResetPage from "../features/auth/ResetPage";
import SignupPage from "../features/auth/SignupPage";
import AddBill from "../features/bills/AddBill";
import Bills from "../features/bills/Bills";
import EditBill from "../features/bills/EditBill";
import Dashboard from "../features/dashboard/Dashboard";
import Account from "../features/profile/Account";
import Summary from "../features/summary/Summary";
import AddTransaction from "../features/transactions/AddTransaction";
import TransactionDetail from "../features/transactions/TransactionDetail";
import Transactions from "../features/transactions/Transactions";
import AppShell from "./AppShell";

/** Sends an old address on; without `to`, it keeps the transaction's id. */
function Moved({ to }: { to?: string }) {
  const { id = "" } = useParams();
  return <Navigate to={to ?? `/transactions/${id}`} replace />;
}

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
          <Route path="/bills/new" element={<AddBill />} />
          <Route path="/bills/:id" element={<EditBill />} />
          <Route path="/transactions/new" element={<AddTransaction />} />
          <Route path="/transactions/:id" element={<TransactionDetail />} />
          {/* The addresses these pages had before. */}
          <Route path="/add" element={<Moved to="/transactions/new" />} />
          <Route path="/transaction/:id" element={<Moved />} />
          {/* Unknown paths keep the navigation; the 404 page comes later. */}
          <Route path="*" element={null} />
        </Route>
      </Route>
    </Routes>
  );
}
