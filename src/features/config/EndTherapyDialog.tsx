"use client";

import { Button, Icon } from "@/components/ds";
import { Dialog } from "@/components/panel";

export interface EndTherapyDialogProps {
  alias: string;
  onCancel: () => void;
  onConfirm: () => void;
  confirming: boolean;
}

const POINT_STYLE = { display: "flex", gap: "12px", alignItems: "flex-start" } as const;

/** T07 Zakończ terapię: dialog over T04. Esc and "Anuluj" both go back to T04. */
export function EndTherapyDialog({ alias, onCancel, onConfirm, confirming }: EndTherapyDialogProps) {
  return (
    <Dialog
      labelledBy="d-title"
      describedBy="d-desc"
      onClose={() => {
        if (!confirming) onCancel();
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
        <h2 id="d-title" className="headline" style={{ margin: 0 }}>
          Zakończyć terapię z {alias}?
        </h2>
        <p id="d-desc" className="body" style={{ margin: 0, color: "var(--text-secondary)" }}>
          Zrób to po ostatniej sesji, najlepiej po rozmowie z pacjentką. Tego nie da się cofnąć – na nową terapię
          potrzebny będzie nowy kod.
        </p>
      </div>
      <ul style={{ margin: 0, padding: 0, listStyle: "none", display: "flex", flexDirection: "column", gap: "12px" }}>
        <li className="body-sm" style={POINT_STYLE}>
          <Icon name="visibility" size={20} />
          <span>Aplikacja pacjentki przejdzie w tryb tylko do odczytu. Przypomnienia i pytania o momenty się wyłączą.</span>
        </li>
        <li className="body-sm" style={POINT_STYLE}>
          <Icon name="lock" size={20} />
          <span>Widok sesji przestanie się otwierać, także w zaplanowane terminy.</span>
        </li>
        <li className="body-sm" style={POINT_STYLE}>
          <Icon name="smartphone" size={20} />
          <span>Dane w telefonie zostają u pacjentki. Może je w każdej chwili usunąć.</span>
        </li>
        <li className="body-sm" style={POINT_STYLE}>
          <Icon name="cloud_off" size={20} />
          <span>
            Z serwera znikną liczniki momentów i wykonania zadań. {alias} zostanie na liście jako „Zakończona”.
          </span>
        </li>
      </ul>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", justifyContent: "flex-end", paddingTop: "4px" }}>
        <Button variant="text" onClick={onCancel}>
          Anuluj
        </Button>
        <Button variant="destructive" icon="logout" loading={confirming} onClick={onConfirm}>
          Zakończ terapię
        </Button>
      </div>
    </Dialog>
  );
}
