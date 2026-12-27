import { ArrowLeft } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import Button from "../../components/Button";
import ErrorState from "../../components/ErrorState";
import Layout from "../../components/Layout";
import Skeleton from "../../components/Skeleton";
import BillFormView from "./BillFormView";
import { formFromBill } from "./form";
import { useBillQuery, useDeleteBill, useUpdateBill } from "./hooks";
import { useBillsReturnTo } from "./returnTo";

export default function EditBill() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const back = useBillsReturnTo();
  const { data: bill, isError, refetch } = useBillQuery(id);
  const { mutateAsync: updateBill } = useUpdateBill();
  const { mutateAsync: deleteBill } = useDeleteBill();

  if (!bill) {
    if (isError) {
      return (
        <Layout variant="modal">
          <ErrorState message="Couldn't load this bill." onRetry={refetch} />
        </Layout>
      );
    }
    if (bill === undefined) {
      return (
        <Layout variant="modal">
          <Skeleton className="h-64" />
        </Layout>
      );
    }
    return (
      <Layout variant="modal">
        <p style={{ color: "var(--color-text-primary)" }}>
          This bill doesn't exist or was already deleted.
        </p>
        <Button className="mt-6" onClick={() => navigate(back.path)}>
          <ArrowLeft size={16} aria-hidden="true" />
          {back.label}
        </Button>
      </Layout>
    );
  }

  return (
    <BillFormView
      // Starts over if the same page is opened for another bill.
      key={bill.id}
      title="Edit Bill"
      initial={formFromBill(bill)}
      isEdit
      savedMessage="Bill updated successfully!"
      onSave={(input) => updateBill({ id: bill.id, input, saved: bill })}
      onDelete={() => deleteBill(bill.id)}
    />
  );
}
