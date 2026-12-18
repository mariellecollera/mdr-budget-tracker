import { ArrowLeft } from "lucide-react";
import { useRef, useState, type SyntheticEvent } from "react";
import { useNavigate } from "react-router-dom";
import Layout from "../../components/Layout";
import Button from "../../components/Button";
import Modal from "../../components/Modal";
import TextLink from "../../components/TextLink";
import { useClickOutside } from "../../hooks/useClickOutside";
import { saveErrorMessage } from "../../lib/errorMessage";
import { todayISO } from "../../lib/format";
import { DEFAULT_PAYMENT_METHOD } from "../../lib/paymentMethods";
import { useToast } from "../../context/ToastContext";
import { useDemoPrompt } from "../auth/useDemoPrompt";
import { useSession } from "../auth/useSession";
import {
  parseForm,
  type TransactionForm,
  type TransactionFormErrors,
} from "./form";
import { useAddTransaction } from "./hooks";
import { useReturnTo } from "./returnTo";
import TransactionFields from "./TransactionFields";

const EMPTY_FORM: TransactionForm = {
  name: "",
  date: todayISO(),
  type: "Expense",
  category: "",
  amount: "",
  paymentMethod: DEFAULT_PAYMENT_METHOD,
  note: "",
};

export default function AddTransaction() {
  const { mutate: addTransaction, isPending } = useAddTransaction();
  const { isDemo } = useSession();
  const { promptSignUp, isOpen: isDemoPromptOpen } = useDemoPrompt();
  const navigate = useNavigate();
  const back = useReturnTo();
  const { showToast } = useToast();
  const [form, setForm] = useState<TransactionForm>(EMPTY_FORM);
  const [errors, setErrors] = useState<TransactionFormErrors>({});
  const [isModalOpen, setIsModalOpen] = useState(false);
  const cardRef = useRef(null);

  function handleSubmit(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isPending) return;
    const { input, errors: found } = parseForm(form);
    setErrors(found ?? {});
    if (!input) return;

    addTransaction(input, {
      onSuccess: () => {
        showToast("Transaction added successfully!");
        navigate(back.path);
      },
      onError: (error) => {
        // The database refuses every demo save.
        if (isDemo) promptSignUp();
        else showToast(saveErrorMessage(error));
      },
    });
  }

  function handleDiscard() {
    setIsModalOpen(true);
  }

  // The demo dialog sits outside the card, so its clicks must not count.
  useClickOutside(cardRef, handleDiscard, !isModalOpen && !isDemoPromptOpen);

  return (
    <Layout variant="modal" clickOutsideRef={cardRef}>
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onConfirm={() => navigate(back.path)}
        title="Discard this transaction?"
        message="Your entries haven't been saved. Leaving now will discard them."
        confirmLabel="Discard"
        cancelLabel="Keep Editing"
      />

      <form onSubmit={handleSubmit} noValidate>
        {/* Asks first, like Discard, so typed entries aren't lost. */}
        <TextLink onClick={handleDiscard} className="mb-4">
          <ArrowLeft size={16} aria-hidden="true" />
          {back.label}
        </TextLink>
        <h1
          className="font-display text-xl font-bold"
          style={{ color: "var(--color-text-primary)" }}
        >
          <span
            className="mr-3 inline-block w-1 align-middle"
            style={{
              height: "1.1em",
              backgroundColor: "var(--color-bg-accent)",
            }}
          />
          New Transaction
        </h1>

        <TransactionFields form={form} errors={errors} onChange={setForm} />

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p
              className="text-sm italic"
              style={{ color: "var(--color-text-muted)" }}
            >
              "Tame thy tempers." – Kier Eagan
            </p>
          </div>

          <div className="flex gap-3 self-end sm:self-auto">
            <Button type="submit" variant="primary" disabled={isPending}>
              {isPending ? "Saving…" : "Save"}
            </Button>
            <Button type="button" variant="secondary" onClick={handleDiscard}>
              Discard
            </Button>
          </div>
        </div>
      </form>
    </Layout>
  );
}
