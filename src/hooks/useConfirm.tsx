import { useState, type ReactElement } from "react";
import { Modal } from "../components/Modal";

type AskFn = (message: string, onConfirm: () => void) => void;

export function useConfirm(): [AskFn, ReactElement] {
  const [pending, setPending] = useState<{ message: string; onConfirm: () => void } | null>(null);

  const ask: AskFn = (message, onConfirm) => setPending({ message, onConfirm });

  const node = (
    <Modal
      open={!!pending}
      onClose={() => setPending(null)}
      title="Are you sure?"
      footer={
        <>
          <button className="btn" onClick={() => setPending(null)}>
            Cancel
          </button>
          <button
            className="btn btn-danger"
            onClick={() => {
              pending?.onConfirm();
              setPending(null);
            }}
          >
            Delete
          </button>
        </>
      }
    >
      <p style={{ color: "var(--ink-soft)" }}>{pending?.message}</p>
    </Modal>
  );

  return [ask, node];
}
