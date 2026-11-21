"use client";

import { Button, Icon } from "@/components/ds";
import { Dialog } from "@/components/panel";

export interface DeletePatientDialogProps {
  alias: string;
  onCancel: () => void;
  onConfirm: () => void;
  deleting: boolean;
}

const POINT_STYLE = { display: "flex", gap: "12px", alignItems: "flex-start" } as const;

export function DeletePatientDialog({ alias, onCancel, onConfirm, deleting }: DeletePatientDialogProps) {
  return (
    <Dialog
      labelledBy="d-delete-title"
      describedBy="d-delete-desc"
      onClose={() => {
        if (!deleting) onCancel();
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
        <h2 id="d-delete-title" className="headline" style={{ margin: 0 }}>
          Usunąć pacjenta {alias}?
        </h2>
        <p id="d-delete-desc" className="body" style={{ margin: 0, color: "var(--text-secondary)" }}>
          Tej operacji nie można cofnąć. Wszystkie dane pacjenta zostaną bezpowrotnie usunięte z systemu.
        </p>
      </div>
      <ul style={{ margin: 0, padding: 0, listStyle: "none", display: "flex", flexDirection: "column", gap: "12px" }}>
        <li className="body-sm" style={POINT_STYLE}>
          <Icon name="smartphone" size={20} />
          <span>Dostęp w aplikacji mobilnej zostanie natychmiast wycofany, a sesja pacjenta wygaśnie.</span>
        </li>
        <li className="body-sm" style={POINT_STYLE}>
          <Icon name="delete" size={20} />
          <span>Zostaną usunięte wszystkie powiązane dane: zadania domowe, notatki, emocje i momenty stresu.</span>
        </li>
        <li className="body-sm" style={POINT_STYLE}>
          <Icon name="event_busy" size={20} />
          <span>Wszystkie zaplanowane wizyty w kalendarzu zostaną anulowane i usunięte.</span>
        </li>
        <li className="body-sm" style={POINT_STYLE}>
          <Icon name="person_remove" size={20} />
          <span>Pacjent zostanie trwale usunięty z listy pacjentów.</span>
        </li>
      </ul>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", justifyContent: "flex-end", paddingTop: "4px" }}>
        <Button variant="text" onClick={onCancel} disabled={deleting}>
          Anuluj
        </Button>
        <Button variant="destructive" icon="delete" loading={deleting} onClick={onConfirm}>
          Usuń pacjenta
        </Button>
      </div>
    </Dialog>
  );
}
