import type {
  AttendanceStatus,
  ContactLink,
  ScheduleEntry,
  ShiftType,
} from "../types/schedule";
import {
  formatVolunteerName,
  getSamePersonKeys,
  normalizeNameKey,
} from "./contacts";

export type CommitmentLevel =
  | "sem_historico"
  | "comprometido"
  | "atencao"
  | "baixa_frequencia";

export interface VolunteerAttendanceStats {
  primaryKey: string;
  displayName: string;
  totalEscalado: number;
  chamadasRegistradas: number;
  presencas: number;
  faltas: number;
  confirmouENaoFoi: number;
  recusados: number;
  taxaPresenca: number | null;
  nivel: CommitmentLevel;
  ultimoRegistro?: {
    date: string;
    shift: ShiftType;
    attendance: "presente" | "faltou";
  };
}

export function getEntryAttendance(entry: Pick<ScheduleEntry, "attendance">): AttendanceStatus {
  if (entry.attendance === "presente" || entry.attendance === "faltou") {
    return entry.attendance;
  }
  return "nao_registrado";
}

export function getAttendanceLevelLabel(level: CommitmentLevel): string {
  switch (level) {
    case "comprometido":
      return "Comprometido";
    case "atencao":
      return "Atenção";
    case "baixa_frequencia":
      return "Baixa frequência";
    default:
      return "Sem histórico";
  }
}

export function formatAttendanceSummaryShort(
  stats?: VolunteerAttendanceStats
): string {
  if (!stats || stats.chamadasRegistradas === 0) return "";
  const pct = stats.taxaPresenca !== null ? ` (${stats.taxaPresenca}%)` : "";
  if (stats.faltas > 0) {
    return `${stats.presencas}/${stats.chamadasRegistradas} presenças${pct} · ${stats.faltas} ${stats.faltas === 1 ? "falta" : "faltas"}`;
  }
  return `${stats.presencas}/${stats.chamadasRegistradas} presenças${pct}`;
}

function classifyCommitment(params: {
  chamadasRegistradas: number;
  taxaPresenca: number | null;
  confirmouENaoFoi: number;
  faltas: number;
}): CommitmentLevel {
  const { chamadasRegistradas, taxaPresenca, confirmouENaoFoi, faltas } = params;
  if (chamadasRegistradas === 0 || taxaPresenca === null) {
    return "sem_historico";
  }
  if (taxaPresenca >= 85 && confirmouENaoFoi === 0) {
    return "comprometido";
  }
  if (taxaPresenca >= 60 && faltas <= 1 && confirmouENaoFoi <= 1) {
    return "atencao";
  }
  if (taxaPresenca >= 65 && confirmouENaoFoi === 0) {
    return "atencao";
  }
  return "baixa_frequencia";
}

export function computeVolunteerAttendance(
  entries: ScheduleEntry[],
  contactLinks: ContactLink[],
  directoryNames?: Record<string, string>
): {
  byKey: Record<string, VolunteerAttendanceStats>;
  list: VolunteerAttendanceStats[];
} {
  // Collect all known keys from entries + directory
  const rawKeys = new Set<string>();
  const bestNameByKey: Record<string, string> = {};

  if (directoryNames) {
    for (const [k, name] of Object.entries(directoryNames)) {
      const norm = normalizeNameKey(k);
      if (!norm) continue;
      rawKeys.add(norm);
      const formatted = formatVolunteerName(name);
      if (formatted) bestNameByKey[norm] = formatted;
    }
  }

  for (const e of entries) {
    const formatted = formatVolunteerName(e.volunteerName);
    const norm = normalizeNameKey(formatted);
    if (!norm) continue;
    rawKeys.add(norm);
    if (!bestNameByKey[norm] || formatted.length > bestNameByKey[norm].length) {
      bestNameByKey[norm] = formatted;
    }
  }

  // Group aliases representing the same person
  const visited = new Set<string>();
  const byKey: Record<string, VolunteerAttendanceStats> = {};
  const list: VolunteerAttendanceStats[] = [];

  for (const seedKey of Array.from(rawKeys).sort()) {
    if (visited.has(seedKey)) continue;
    const sameKeys = getSamePersonKeys(seedKey, contactLinks);
    let canonicalName = bestNameByKey[seedKey] || seedKey;
    const memberKeys = Array.from(sameKeys);
    memberKeys.sort();
    const primaryKey = memberKeys[0] || seedKey;

    for (const mk of memberKeys) {
      visited.add(mk);
      const candidateName = bestNameByKey[mk];
      if (candidateName && candidateName.length > canonicalName.length) {
        canonicalName = candidateName;
      }
    }

    const personEntries = entries.filter((e) =>
      sameKeys.has(normalizeNameKey(e.volunteerName))
    );

    let presencas = 0;
    let faltas = 0;
    let confirmouENaoFoi = 0;
    let recusados = 0;
    let ultimoRegistro: VolunteerAttendanceStats["ultimoRegistro"];

    const sortedByDate = [...personEntries].sort((a, b) =>
      a.date.localeCompare(b.date)
    );

    for (const e of sortedByDate) {
      if (e.status === "recusado") recusados += 1;
      const att = getEntryAttendance(e);
      if (att === "presente") {
        presencas += 1;
        ultimoRegistro = { date: e.date, shift: e.shift, attendance: "presente" };
      } else if (att === "faltou") {
        faltas += 1;
        if (e.status === "confirmado") {
          confirmouENaoFoi += 1;
        }
        ultimoRegistro = { date: e.date, shift: e.shift, attendance: "faltou" };
      }
    }

    const chamadasRegistradas = presencas + faltas;
    const taxaPresenca =
      chamadasRegistradas > 0
        ? Math.round((presencas / chamadasRegistradas) * 100)
        : null;
    const nivel = classifyCommitment({
      chamadasRegistradas,
      taxaPresenca,
      confirmouENaoFoi,
      faltas,
    });

    const stats: VolunteerAttendanceStats = {
      primaryKey,
      displayName: canonicalName,
      totalEscalado: personEntries.length,
      chamadasRegistradas,
      presencas,
      faltas,
      confirmouENaoFoi,
      recusados,
      taxaPresenca,
      nivel,
      ultimoRegistro,
    };

    list.push(stats);
    for (const mk of memberKeys) {
      byKey[mk] = stats;
    }
  }

  list.sort((a, b) => a.displayName.localeCompare(b.displayName, "pt-BR"));
  return { byKey, list };
}
