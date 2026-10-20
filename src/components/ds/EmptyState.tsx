import { Button } from "./Button";

export interface EmptyStateProps {
  title: string;
  body?: string;
  action?: string;
  onAction?: () => void;
  /** Hide the built-in leaf illustration (T02 empty uses the mockup's own SVG). */
  hideArt?: boolean;
}

function Leaf() {
  return (
    <svg className="th-empty-art" viewBox="0 0 120 96" aria-hidden="true">
      <circle className="th-art-tint" cx={60} cy={52} r={40} />
      <path className="th-art-sage" d="M60 84 C40 70 36 44 60 20 C84 44 80 70 60 84 Z" />
      <path className="th-art-line" d="M60 84 L60 34" fill="none" />
      <circle className="th-art-mark" cx={92} cy={22} r={5} />
    </svg>
  );
}

export function EmptyState({ title, body, action, onAction, hideArt }: EmptyStateProps) {
  return (
    <div className="th-empty">
      {hideArt ? null : <Leaf />}
      <p className="title">{title}</p>
      {body ? <p className="body-sm th-muted">{body}</p> : null}
      {action ? (
        <Button variant="tonal" onClick={onAction}>
          {action}
        </Button>
      ) : null}
    </div>
  );
}
