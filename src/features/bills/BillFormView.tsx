import { ArrowLeft } from "lucide-react";
import { useRef, useState, type SyntheticEvent } from "react";
import { useNavigate } from "react-router-dom";
import Button from "../../components/Button";
import Layout from "../../components/Layout";
import Modal from "../../components/Modal";
import TextLink from "../../components/TextLink";
import { useToast } from "../../context/ToastContext";
import { useClickOutside } from "../../hooks/useClickOutside";
import { saveErrorMessage } from "../../lib/errorMessage";
import type { BillInput } from "../../types";
import { useDemoPrompt } from "../auth/useDemoPrompt";
import { useSession } from "../auth/useSession";
import BillFields from "./BillFields";
import { parseBillForm, type BillForm, type BillFormErrors } from "./form";
import { useBillsReturnTo } from "./returnTo";

/** The page that Add bill and Edit bill share. */
export default function BillFormView({
  title,
  initial,
  isEdit,
  savedMessage,
  onSave,
  onDelete,
}: {
  title: string;
  initial: BillForm;
  isEdit: boolean;
  savedMessage: string;
  onSave: (input: BillInput) => Promise<unknown>;
  /** Only a saved bill can be deleted. */
  onDelete?: () => Promise<unknown>;
}) {
  const navigate = useNavigate();
  const back = useBillsReturnTo();
  const { showToast } = useToast();
  const { isDemo } = useSession();
  const { promptSignUp, isOpen: isDemoPromptOpen } = useDemoPrompt();
  const [form, setForm] = useState<BillForm>(initial);
  const [errors, setErrors] = useState<BillFormErrors>({});
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isDiscardOpen, setIsDiscardOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const cardRef = useRef(null);

  function handleDiscard() {
    setIsDiscardOpen(true);
  }

  // The dialogs sit outside the card, so their clicks must not count.
  useClickOutside(
    cardRef,
    handleDiscard,
    !isDiscardOpen && !isDeleteOpen && !isDemoPromptOpen,
  );

  async function handleSubmit(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isSaving) return;
    const { input, errors: found } = parseBillForm(form);
    setErrors(found ?? {});
    if (!input) return;

    setIsSaving(true);
    try {
      await onSave(input);
      showToast(savedMessage);
      navigate(back.path);
    } catch (error) {
      // The database refuses every demo save.
      if (isDemo) promptSignUp();
      else showToast(saveErrorMessage(error));
      setIsSaving(false);
    }
  }

  function handleDelete() {
    // No confirmation dialog for something that can't happen.
    if (isDemo) return promptSignUp();
    setIsDeleteOpen(true);
  }

  async function confirmDelete() {
    if (!onDelete) return;
    setIsDeleteOpen(false);
    setIsDeleting(true);
    try {
      await onDelete();
      showToast("Bill deleted successfully!");
      navigate(back.path);
    } catch (error) {
      setIsDeleting(false);
      showToast(saveErrorMessage(error));
    }
  }

  const isBusy = isSaving || isDeleting;

  return (
    <Layout variant="modal" clickOutsideRef={cardRef}>
      <Modal
        isOpen={isDiscardOpen}
        onClose={() => setIsDiscardOpen(false)}
        onConfirm={() => navigate(back.path)}
        title={isEdit ? "Discard edits?" : "Discard this bill?"}
        message="Your entries haven't been saved. Leaving now will discard them."
        confirmLabel="Discard"
        cancelLabel="Keep Editing"
      />
      <Modal
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={confirmDelete}
        title="Delete this bill?"
        message="Payments you already recorded stay in Transactions. This action can’t be undone."
        confirmLabel="Delete"
        cancelLabel="Cancel"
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
          {title}
        </h1>

        <BillFields
          form={form}
          errors={errors}
          onChange={setForm}
          showActive={isEdit}
        />

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p
            className="text-sm italic"
            style={{ color: "var(--color-text-muted)" }}
          >
            "Tame thy tempers." – Kier Eagan
          </p>
          <div className="flex gap-3 self-end sm:self-auto">
            <Button type="submit" variant="primary" disabled={isBusy}>
              {isSaving ? "Saving…" : "Save"}
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={handleDiscard}
              disabled={isBusy}
            >
              Discard
            </Button>
          </div>
        </div>
        {onDelete && (
          <div className="mt-6 flex justify-end">
            <Button
              type="button"
              variant="delete"
              onClick={handleDelete}
              disabled={isBusy}
            >
              {isDeleting ? "Deleting…" : "Delete bill"}
            </Button>
          </div>
        )}
      </form>
    </Layout>
  );
}
