import * as XLSX from "xlsx";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import type {
  AttendanceStatus,
  GroupDefinition,
  ScheduleEntry,
  ShiftType,
  VolunteerProfile,
  VolunteerStatus,
} from "../types/schedule";
import { formatDateDDMM, formatPhoneDisplay } from "./dateAndMessage";
import { formatVolunteerName, normalizeNameKey } from "./contacts";
import {
  formatAgePreferencesLabel,
  formatBirthdayDDMM,
  formatShiftPreferenceLabel,
  hasAgeSensitiveRole,
  ROLE_LABEL_BY_KEY,
} from "./volunteerRoles";
import {
  formatAttendanceSummaryShort,
  getAttendanceLevelLabel,
  getEntryAttendance,
  type VolunteerAttendanceStats,
} from "./attendance";

function getExportStatusLabel(entry: ScheduleEntry): string {
  if (entry.status === "confirmado") return "Confirmado";
  if (entry.status === "recusado") return "Recusado (não poderá servir)";
  return entry.messageSent
    ? "Pendente (msg enviada)"
    : "Pendente (não enviada)";
}

function getExportAttendanceLabel(
  attendance: AttendanceStatus,
  isEmptySlot: boolean
): string {
  if (isEmptySlot) return "";
  if (attendance === "presente") return "Presente";
  if (attendance === "faltou") return "Faltou";
  return "[  ] P   [  ] F";
}

const CATEGORY_LABELS: Record<string, string> = {
  louvor: "Louvor",
  professor: "Professores",
  auxiliar: "Auxiliares",
  servicos: "Refeitório & Pipoca",
  apoio: "Mídia & Segurança",
  lideranca: "Pastor(a) & Coordenador(a)",
};

interface ExportParams {
  sundayISO: string;
  shiftFilter: "todos" | ShiftType;
  entries: ScheduleEntry[];
  groups: GroupDefinition[];
}

function buildExportRows({
  shiftFilter,
  entries,
  groups,
}: Omit<ExportParams, "sundayISO">) {
  const filteredGroups = groups.filter((g) =>
    shiftFilter === "todos" ? true : g.shift === shiftFilter
  );

  const entriesByGroup: Record<string, ScheduleEntry[]> = {};
  for (const e of entries) {
    if (!entriesByGroup[e.groupId]) entriesByGroup[e.groupId] = [];
    entriesByGroup[e.groupId].push(e);
  }

  const rows: {
    culto: string;
    categoria: string;
    funcao: string;
    voluntario: string;
    whatsapp: string;
    status: string;
    chamada: string;
    rawStatus: VolunteerStatus | "vazio";
    rawAttendance: AttendanceStatus | "vazio";
    messageSent: boolean;
  }[] = [];

  for (const group of filteredGroups) {
    const groupEntries = entriesByGroup[group.id] || [];
    const shiftLabel = group.shift === "manha" ? "Manhã" : "Noite";
    const catLabel = CATEGORY_LABELS[group.category] || "Geral";

    if (groupEntries.length === 0) {
      rows.push({
        culto: shiftLabel,
        categoria: catLabel,
        funcao: group.label,
        voluntario: "— Vaga em aberto —",
        whatsapp: "",
        status: "Sem voluntário",
        chamada: "",
        rawStatus: "vazio",
        rawAttendance: "vazio",
        messageSent: false,
      });
    } else {
      for (const entry of groupEntries) {
        const rawAttendance = getEntryAttendance(entry);
        rows.push({
          culto: shiftLabel,
          categoria: catLabel,
          funcao: group.label,
          voluntario: formatVolunteerName(entry.volunteerName),
          whatsapp: entry.phone ? formatPhoneDisplay(entry.phone) : "",
          status: getExportStatusLabel(entry),
          chamada: getExportAttendanceLabel(rawAttendance, false),
          rawStatus: entry.status,
          rawAttendance,
          messageSent: entry.messageSent,
        });
      }
    }
  }

  return rows;
}

export function exportScheduleToExcel({
  sundayISO,
  shiftFilter,
  entries,
  groups,
}: ExportParams) {
  const dateDDMM = formatDateDDMM(sundayISO);
  const rows = buildExportRows({ shiftFilter, entries, groups });

  const sheetData = rows.map((r) => ({
    Culto: r.culto,
    Categoria: r.categoria,
    "Função / Turma": r.funcao,
    Voluntário: r.voluntario,
    WhatsApp: r.whatsapp,
    Confirmação: r.status,
    Chamada: r.chamada,
  }));

  const worksheet = XLSX.utils.json_to_sheet(sheetData);
  worksheet["!cols"] = [
    { wch: 10 },
    { wch: 22 },
    { wch: 26 },
    { wch: 26 },
    { wch: 18 },
    { wch: 26 },
    { wch: 18 },
  ];

  const workbook = XLSX.utils.book_new();
  const safeSheetName = `Escala ${dateDDMM.replace("/", "-")}`;
  XLSX.utils.book_append_sheet(workbook, worksheet, safeSheetName);

  const fileDate = dateDDMM.replace("/", "-");
  const shiftSuffix = shiftFilter === "todos" ? "completa" : shiftFilter;
  XLSX.writeFile(workbook, `escala-kids-${fileDate}-${shiftSuffix}.xlsx`);
}

export function exportScheduleToPdf({
  sundayISO,
  shiftFilter,
  entries,
  groups,
}: ExportParams) {
  const dateDDMM = formatDateDDMM(sundayISO);
  const rows = buildExportRows({ shiftFilter, entries, groups });

  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const shiftTitle =
    shiftFilter === "todos"
      ? "Culto da Manhã e Noite"
      : shiftFilter === "manha"
        ? "Culto da Manhã"
        : "Culto da Noite";

  const scopedEntries = entries.filter((e) =>
    shiftFilter === "todos" ? true : e.shift === shiftFilter
  );
  const confirmados = scopedEntries.filter(
    (e) => e.status === "confirmado"
  ).length;
  const pendentes = scopedEntries.filter(
    (e) => e.status === "pendente"
  ).length;
  const recusados = scopedEntries.filter(
    (e) => e.status === "recusado"
  ).length;
  const presentes = scopedEntries.filter(
    (e) => getEntryAttendance(e) === "presente"
  ).length;
  const faltas = scopedEntries.filter(
    (e) => getEntryAttendance(e) === "faltou"
  ).length;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(24, 24, 27);
  doc.text(`Escala & Chamada — Domingo ${dateDDMM}`, 14, 17);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(82, 82, 91);
  doc.text(
    `${shiftTitle}  ·  Escalados: ${scopedEntries.length}  ·  Confirmados: ${confirmados}  ·  Pendentes: ${pendentes}  ·  Recusados: ${recusados}  ·  Presentes: ${presentes}  ·  Faltas: ${faltas}`,
    14,
    23.5
  );

  doc.setFontSize(8.5);
  doc.setTextColor(113, 113, 122);
  doc.text(
    "Chamada manual: marque [X] P = Presente ou [X] F = Faltou para lançar no sistema depois.",
    14,
    28.5
  );

  autoTable(doc, {
    startY: 33,
    head: [["Culto", "Função / Turma", "Voluntário", "WhatsApp", "Confirmação", "Chamada"]],
    body: rows.map((r) => [
      r.culto,
      r.funcao,
      r.voluntario,
      r.whatsapp || "—",
      r.status,
      r.chamada || "—",
    ]),
    styles: {
      font: "helvetica",
      fontSize: 8.5,
      cellPadding: 2.3,
      textColor: [24, 24, 27],
      lineColor: [232, 230, 223],
      lineWidth: 0.2,
    },
    columnStyles: {
      0: { cellWidth: 15 },
      1: { cellWidth: 38 },
      2: { cellWidth: 41 },
      3: { cellWidth: 29 },
      4: { cellWidth: 31 },
      5: { cellWidth: 28, halign: "center" },
    },
    headStyles: {
      fillColor: [4, 120, 87],
      textColor: [255, 255, 255],
      fontStyle: "bold",
    },
    alternateRowStyles: {
      fillColor: [250, 249, 245],
    },
    didParseCell: (data) => {
      if (data.section !== "body") return;
      const row = rows[data.row.index];
      if (!row) return;

      if (data.column.index === 4) {
        if (row.rawStatus === "confirmado") {
          data.cell.styles.textColor = [4, 120, 87];
          data.cell.styles.fontStyle = "bold";
        } else if (row.rawStatus === "recusado") {
          data.cell.styles.textColor = [185, 28, 28];
          data.cell.styles.fontStyle = "bold";
        } else if (row.rawStatus === "pendente") {
          data.cell.styles.textColor = row.messageSent
            ? [3, 105, 161]
            : [180, 83, 9];
        } else {
          data.cell.styles.textColor = [161, 161, 170];
        }
      }

      if (data.column.index === 5) {
        if (row.rawAttendance === "presente") {
          data.cell.styles.textColor = [4, 120, 87];
          data.cell.styles.fontStyle = "bold";
        } else if (row.rawAttendance === "faltou") {
          data.cell.styles.textColor = [185, 28, 28];
          data.cell.styles.fontStyle = "bold";
        } else if (row.rawAttendance === "nao_registrado") {
          data.cell.styles.textColor = [82, 82, 91];
        } else {
          data.cell.styles.textColor = [161, 161, 170];
        }
      }
    },
  });

  const fileDate = dateDDMM.replace("/", "-");
  const shiftSuffix = shiftFilter === "todos" ? "completa" : shiftFilter;
  doc.save(`escala-kids-${fileDate}-${shiftSuffix}.pdf`);
}

export function exportCommitmentReportToExcel(
  statsList: VolunteerAttendanceStats[]
) {
  const sheetData = statsList.map((s) => ({
    Voluntário: formatVolunteerName(s.displayName),
    Escalado: s.totalEscalado,
    "Chamadas Registradas": s.chamadasRegistradas,
    Presenças: s.presencas,
    Faltas: s.faltas,
    "Confirmou e Faltou": s.confirmouENaoFoi,
    "Frequência (%)":
      s.taxaPresenca !== null ? `${s.taxaPresenca}%` : "Sem histórico",
    Comprometimento: getAttendanceLevelLabel(s.nivel),
  }));

  const worksheet = XLSX.utils.json_to_sheet(sheetData);
  worksheet["!cols"] = [
    { wch: 28 },
    { wch: 10 },
    { wch: 20 },
    { wch: 12 },
    { wch: 10 },
    { wch: 18 },
    { wch: 16 },
    { wch: 20 },
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Comprometimento");
  XLSX.writeFile(workbook, "chamada-comprometimento-mevam-kids.xlsx");
}

export function exportCommitmentReportToPdf(
  statsList: VolunteerAttendanceStats[]
) {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const withHistory = statsList.filter((s) => s.chamadasRegistradas > 0);
  const totalPresencas = withHistory.reduce((acc, s) => acc + s.presencas, 0);
  const totalFaltas = withHistory.reduce((acc, s) => acc + s.faltas, 0);
  const totalRegistros = totalPresencas + totalFaltas;
  const mediaGeral =
    totalRegistros > 0 ? Math.round((totalPresencas / totalRegistros) * 100) : null;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(24, 24, 27);
  doc.text("Relatório de Chamada e Comprometimento", 14, 18);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(82, 82, 91);
  doc.text(
    `Voluntários com chamada: ${withHistory.length}  ·  Presenças: ${totalPresencas}  ·  Faltas: ${totalFaltas}  ·  Frequência média: ${mediaGeral !== null ? `${mediaGeral}%` : "—"}`,
    14,
    25
  );

  autoTable(doc, {
    startY: 31,
    head: [
      [
        "Voluntário",
        "Presenças",
        "Faltas",
        "Confirmou e faltou",
        "Frequência",
        "Situação",
      ],
    ],
    body: statsList.map((s) => [
      formatVolunteerName(s.displayName),
      String(s.presencas),
      String(s.faltas),
      String(s.confirmouENaoFoi),
      s.taxaPresenca !== null ? `${s.taxaPresenca}%` : "—",
      getAttendanceLevelLabel(s.nivel),
    ]),
    styles: {
      font: "helvetica",
      fontSize: 8.5,
      cellPadding: 2.3,
      textColor: [24, 24, 27],
      lineColor: [232, 230, 223],
      lineWidth: 0.2,
    },
    columnStyles: {
      1: { halign: "center", cellWidth: 20 },
      2: { halign: "center", cellWidth: 16 },
      3: { halign: "center", cellWidth: 32 },
      4: { halign: "center", cellWidth: 22 },
      5: { cellWidth: 34 },
    },
    headStyles: {
      fillColor: [4, 120, 87],
      textColor: [255, 255, 255],
      fontStyle: "bold",
    },
    alternateRowStyles: {
      fillColor: [250, 249, 245],
    },
    didParseCell: (data) => {
      if (data.section === "body" && data.column.index === 5) {
        const s = statsList[data.row.index];
        if (!s) return;
        if (s.nivel === "comprometido") {
          data.cell.styles.textColor = [4, 120, 87];
          data.cell.styles.fontStyle = "bold";
        } else if (s.nivel === "baixa_frequencia") {
          data.cell.styles.textColor = [185, 28, 28];
          data.cell.styles.fontStyle = "bold";
        } else if (s.nivel === "atencao") {
          data.cell.styles.textColor = [180, 83, 9];
          data.cell.styles.fontStyle = "bold";
        } else {
          data.cell.styles.textColor = [161, 161, 170];
        }
      }
    },
  });

  doc.save("chamada-comprometimento-mevam-kids.pdf");
}

export function exportVolunteersToExcel(
  volunteers: { primaryKey?: string; displayName: string; phone: string }[],
  profiles?: Record<string, VolunteerProfile>,
  attendanceByKey?: Record<string, VolunteerAttendanceStats>
) {
  const sheetData = volunteers.map((v) => {
    const key = v.primaryKey || normalizeNameKey(v.displayName);
    const prof = profiles?.[key];
    const att = attendanceByKey?.[key];
    return {
      Nome: formatVolunteerName(v.displayName),
      WhatsApp: v.phone ? formatPhoneDisplay(v.phone) : "",
      Aniversário: prof ? formatBirthdayDDMM(prof.birthDay, prof.birthMonth) : "",
      Turnos: prof ? formatShiftPreferenceLabel(prof.preferredShifts) : "",
      Funções: prof
        ? prof.roles.map((r) => ROLE_LABEL_BY_KEY[r] || r).join(", ")
        : "",
      "Faixas Etárias":
        prof && hasAgeSensitiveRole(prof.roles)
          ? formatAgePreferencesLabel(prof.preferredAges)
          : "",
      Família: prof?.familyGroupName || "",
      Assiduidade: formatAttendanceSummaryShort(att) || "",
    };
  });

  const worksheet = XLSX.utils.json_to_sheet(sheetData);
  worksheet["!cols"] = [
    { wch: 30 },
    { wch: 18 },
    { wch: 13 },
    { wch: 16 },
    { wch: 34 },
    { wch: 24 },
    { wch: 22 },
    { wch: 28 },
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Voluntarios");

  XLSX.writeFile(workbook, "voluntarios-mevam-kids.xlsx");
}

export function exportVolunteersToPdf(
  volunteers: { primaryKey?: string; displayName: string; phone: string }[],
  profiles?: Record<string, VolunteerProfile>,
  attendanceByKey?: Record<string, VolunteerAttendanceStats>
) {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const total = volunteers.length;
  const comWhatsapp = volunteers.filter((v) => v.phone.trim().length > 0).length;
  const semWhatsapp = total - comWhatsapp;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(24, 24, 27);
  doc.text("Cadastro de Voluntários — MEVAM Kids", 14, 18);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(82, 82, 91);
  doc.text(
    `Total: ${total} voluntários  ·  Com WhatsApp: ${comWhatsapp}  ·  Sem WhatsApp: ${semWhatsapp}`,
    14,
    25
  );

  autoTable(doc, {
    startY: 31,
    head: [
      ["#", "Voluntário", "WhatsApp", "Aniv.", "Turnos / Funções", "Assiduidade"],
    ],
    body: volunteers.map((v, idx) => {
      const hasPhone = v.phone.trim().length > 0;
      const key = v.primaryKey || normalizeNameKey(v.displayName);
      const prof = profiles?.[key];
      const att = attendanceByKey?.[key];
      const bday = prof ? formatBirthdayDDMM(prof.birthDay, prof.birthMonth) : "";
      const shiftsLabel = prof ? formatShiftPreferenceLabel(prof.preferredShifts) : "";
      const rolesLabel = prof
        ? prof.roles.map((r) => ROLE_LABEL_BY_KEY[r] || r).join(", ")
        : "";
      const agesLabel =
        prof && hasAgeSensitiveRole(prof.roles)
          ? formatAgePreferencesLabel(prof.preferredAges)
          : "";
      const summary = [shiftsLabel, rolesLabel, agesLabel, prof?.familyGroupName]
        .filter(Boolean)
        .join(" · ");
      const attSummary = formatAttendanceSummaryShort(att);
      return [
        String(idx + 1),
        formatVolunteerName(v.displayName),
        hasPhone ? formatPhoneDisplay(v.phone) : "—",
        bday || "—",
        summary || "—",
        attSummary || "—",
      ];
    }),
    styles: {
      font: "helvetica",
      fontSize: 8,
      cellPadding: 2.2,
      textColor: [24, 24, 27],
      lineColor: [232, 230, 223],
      lineWidth: 0.2,
    },
    columnStyles: {
      0: { halign: "right", cellWidth: 9 },
      2: { cellWidth: 30 },
      3: { cellWidth: 14, halign: "center" },
      5: { cellWidth: 32 },
    },
    headStyles: {
      fillColor: [4, 120, 87],
      textColor: [255, 255, 255],
      fontStyle: "bold",
    },
    alternateRowStyles: {
      fillColor: [250, 249, 245],
    },
  });

  doc.save("voluntarios-mevam-kids.pdf");
}

