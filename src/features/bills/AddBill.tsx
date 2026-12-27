import { todayISO } from "../../lib/format";
import { useAddBill } from "./hooks";
import BillFormView from "./BillFormView";
import type { BillForm } from "./form";

const EMPTY_FORM: BillForm = {
  name: "",
  amount: "",
  frequency: "",
  nextDueDate: todayISO(),
  category: "",
  paymentMethod: "",
  note: "",
  isActive: true,
};

export default function AddBill() {
  const { mutateAsync: addBill } = useAddBill();
  return (
    <BillFormView
      title="New Bill"
      initial={EMPTY_FORM}
      isEdit={false}
      savedMessage="Bill added successfully!"
      onSave={addBill}
    />
  );
}
