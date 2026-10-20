export interface SnackbarProps {
  text: string;
  action?: string;
  onAction?: () => void;
}

export function Snackbar({ text, action, onAction }: SnackbarProps) {
  return (
    <div className="th-snack" role="status">
      <span className="body-sm">{text}</span>
      {action ? (
        <button type="button" className="th-snack-action" onClick={onAction}>
          {action}
        </button>
      ) : null}
    </div>
  );
}
