import { ComponentChildren } from 'preact';
import style from './style.module.scss';

const showModal = (dialog: HTMLDialogElement | null) => dialog?.showModal();

export const Modal = ({
  onClose,
  children,
}: {
  onClose: () => void;
  children: ComponentChildren;
}) => {
  return (
    <dialog
      ref={showModal}
      className={style.modal}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      {children}
    </dialog>
  );
};
