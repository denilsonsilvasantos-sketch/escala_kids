import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Calendar,
  Check,
  CheckCheck,
  ClipboardCheck,
  Copy,
  FileSpreadsheet,
  FileText,
  RotateCcw,
  Search,
  UserCheck,
  X,
} from "lucide-react";
import migrationChamadaSqlRaw from "../../supabase/migration_chamada.sql?raw";
import type {
  AttendanceStatus,
  ContactLink,
  GroupCategory,
  ScheduleEntry,
  ShiftType,
} from "../types/schedule";
import { SCHEDULE_GROUPS } from "../data/initialData";
import {
  formatDateDDMM,
  getUpcomingSundays,
  isFirstSundayOfMonth,
  snapToSunday,
} from "../utils/dateAndMessage";
import { formatVolunteerName, normalizeNameKey } from "../utils/contacts";
import {
  computeVolunteerAttendance,
  getAttendanceLevelLabel,
  getEntryAttendance,
} from "../utils/attendance";
import {
  exportCommitmentReportToExcel,
  exportCommitmentReportToPdf,
  exportScheduleToExcel,
  exportScheduleToPdf,
} from "../utils/exportSchedule";

interface ChamadaViewProps {
  sundayISO: string;
  onChangeSundayISO: (iso: string) => void;
  entries: ScheduleEntry[];
  contactNames: Record<string, string>;
  contactLinks: ContactLink[];
  needsAttendanceSchemaUpdate?: boolean;
  onUpdateAttendance: (id: string, attendance: AttendanceStatus) => void;
  onBulkUpdateAttendance: (
    updates: { id: string; attendance: AttendanceStatus }[]
  ) => void;
}

const CATEGORY_LABELS: Record<GroupCategory, string> = {
  louvor: "Louvor",
  professor: "Professores",
  auxiliar: "Auxiliares",
  servicos: "Refeitório & Pipoca",
  apoio: "Mídia & Segurança",
  lideranca: "Pastor(a) & Coordenador(a)",
};

const CATEGORY_ORDER: GroupCategory[] = [
  "louvor",
  "professor",
  "auxiliar",
  "servicos",
  "apoio",
  "lideranca",
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ""}${parts[parts.length - 1][0] || ""}`.toUpperCase();
}

export function ChamadaView({
  sundayISO,
  onChangeSundayISO,
  entries,
  contactNames,
  contactLinks,
  needsAttendanceSchemaUpdate = false,
  onUpdateAttendance,
  onBulkUpdateAttendance,
}: ChamadaViewProps) {
  const [shiftFilter, setShiftFilter] = useState<"todos" | ShiftType>("noite");
  const [attendanceFilter, setAttendanceFilter] = useState<
    "todos" | AttendanceStatus
  >("todos");
  const [searchQuery, setSearchQuery] = useState("");
  const [commitmentFilter, setCommitmentFilter] = useState<
    "com_historico" | "com_faltas" | "comprometidos"
  >("com_historico");
  const [commitmentSearch, setCommitmentSearch] = useState("");
  const [confirmingResetChamada, setConfirmingResetChamada] = useState(false);
  const [copiedMigrationSql, setCopiedMigrationSql] = useState(false);

  useEffect(() => {
    setConfirmingResetChamada(false);
  }, [sundayISO]);

  const upcomingSundays = useMemo(() => getUpcomingSundays(undefined, 5), []);
  const dateDDMM = formatDateDDMM(sundayISO);
  const santaCeiaSunday = isFirstSundayOfMonth(sundayISO);

  const dayEntries = useMemo(
    () => entries.filter((e) => e.date === sundayISO),
    [entries, sundayISO]
  );

  const scopedForStats = useMemo(
    () =>
      dayEntries.filter((e) =>
        shiftFilter === "todos" ? true : e.shift === shiftFilter
      ),
    [dayEntries, shiftFilter]
  );

  const stats = useMemo(() => {
    const total = scopedForStats.length;
    const presentes = scopedForStats.filter(
      (e) => getEntryAttendance(e) === "presente"
    ).length;
    const faltas = scopedForStats.filter(
      (e) => getEntryAttendance(e) === "faltou"
    ).length;
    const naoRegistrados = total - presentes - faltas;
    const marcados = presentes + faltas;
    const taxaPresenca =
      marcados > 0 ? Math.round((presentes / marcados) * 100) : null;
    return { total, presentes, faltas, naoRegistrados, taxaPresenca };
  }, [scopedForStats]);

  const groupsToDisplay = useMemo(
    () =>
      SCHEDULE_GROUPS.filter((g) =>
        shiftFilter === "todos" ? true : g.shift === shiftFilter
      ),
    [shiftFilter]
  );

  const entriesByGroupId = useMemo(() => {
    const map: Record<string, ScheduleEntry[]> = {};
    for (const entry of dayEntries) {
      const att = getEntryAttendance(entry);
      if (attendanceFilter !== "todos" && att !== attendanceFilter) continue;

      if (searchQuery.trim()) {
        const q = normalizeNameKey(searchQuery);
        const groupLabel = normalizeNameKey(
          SCHEDULE_GROUPS.find((g) => g.id === entry.groupId)?.label || ""
        );
        if (
          !normalizeNameKey(entry.volunteerName).includes(q) &&
          !groupLabel.includes(q)
        ) {
          continue;
        }
      }

      if (!map[entry.groupId]) map[entry.groupId] = [];
      map[entry.groupId].push(entry);
    }
    return map;
  }, [dayEntries, attendanceFilter, searchQuery]);

  const visibleEntries = useMemo(() => {
    const list: ScheduleEntry[] = [];
    for (const g of groupsToDisplay) {
      if (entriesByGroupId[g.id]) {
        list.push(...entriesByGroupId[g.id]);
      }
    }
    return list;
  }, [groupsToDisplay, entriesByGroupId]);

  const confirmedUnmarkedVisible = useMemo(
    () =>
      visibleEntries.filter(
        (e) =>
          e.status === "confirmado" && getEntryAttendance(e) === "nao_registrado"
      ),
    [visibleEntries]
  );

  const markedInDayCount = useMemo(
    () =>
      dayEntries.filter((e) => getEntryAttendance(e) !== "nao_registrado")
        .length,
    [dayEntries]
  );

  const attendanceSummary = useMemo(
    () => computeVolunteerAttendance(entries, contactLinks, contactNames),
    [entries, contactLinks, contactNames]
  );

  const commitmentList = useMemo(() => {
    const q = normalizeNameKey(commitmentSearch);
    return attendanceSummary.list
      .filter((item) => {
        if (item.chamadasRegistradas === 0) return false;
        if (commitmentFilter === "com_faltas" && item.faltas === 0) return false;
        if (
          commitmentFilter === "comprometidos" &&
          item.nivel !== "comprometido"
        ) {
          return false;
        }
        if (q && !normalizeNameKey(item.displayName).includes(q)) return false;
        return true;
      })
      .sort((a, b) => {
        if (commitmentFilter === "com_faltas") {
          if (b.confirmouENaoFoi !== a.confirmouENaoFoi) {
            return b.confirmouENaoFoi - a.confirmouENaoFoi;
          }
          if (b.faltas !== a.faltas) return b.faltas - a.faltas;
        }
        if (
          a.taxaPresenca !== null &&
          b.taxaPresenca !== null &&
          a.taxaPresenca !== b.taxaPresenca
        ) {
          return a.taxaPresenca - b.taxaPresenca;
        }
        return a.displayName.localeCompare(b.displayName, "pt-BR");
      });
  }, [attendanceSummary.list, commitmentFilter, commitmentSearch]);

  const handleCopyMigrationSql = async () => {
    try {
      await navigator.clipboard.writeText(migrationChamadaSqlRaw);
      setCopiedMigrationSql(true);
      window.setTimeout(() => setCopiedMigrationSql(false), 2200);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleMarkConfirmedPresent = () => {
    if (confirmedUnmarkedVisible.length === 0) return;
    onBulkUpdateAttendance(
      confirmedUnmarkedVisible.map((e) => ({
        id: e.id,
        attendance: "presente",
      }))
    );
  };

  const handleResetDayAttendance = () => {
    const targets = dayEntries.filter(
      (e) => getEntryAttendance(e) !== "nao_registrado"
    );
    if (targets.length === 0) {
      setConfirmingResetChamada(false);
      return;
    }
    onBulkUpdateAttendance(
      targets.map((e) => ({
        id: e.id,
        attendance: "nao_registrado",
      }))
    );
    setConfirmingResetChamada(false);
  };

  const renderShiftSection = (shift: ShiftType, title: string) => {
    const shiftGroups = groupsToDisplay.filter((g) => g.shift === shift);
    if (shiftGroups.length === 0) return null;

    const shiftEntries = dayEntries.filter((e) => e.shift === shift);
    const shiftPresentes = shiftEntries.filter(
      (e) => getEntryAttendance(e) === "presente"
    ).length;
    const shiftFaltas = shiftEntries.filter(
      (e) => getEntryAttendance(e) === "faltou"
    ).length;

    const hasFilterActive = Boolean(
      searchQuery.trim() || attendanceFilter !== "todos"
    );

    const visibleCategoryCards = CATEGORY_ORDER.map((category) => {
      const catGroups = shiftGroups.filter((g) => g.category === category);
      if (catGroups.length === 0) return null;

      const hasAnyEntries = catGroups.some(
        (g) => (entriesByGroupId[g.id] || []).length > 0
      );
      if (!hasAnyEntries) return null;

      const catGroupIds = new Set(catGroups.map((g) => g.id));
      const catEntriesAll = shiftEntries.filter((e) =>
        catGroupIds.has(e.groupId)
      );
      const catPresentes = catEntriesAll.filter(
        (e) => getEntryAttendance(e) === "presente"
      ).length;

      return (
        <div
          key={category}
          className="bg-white border border-[#E5E3DB] rounded-2xl shadow-[0_1px_2px_rgba(15,23,42,0.025)] overflow-hidden"
        >
          <div className="px-5 py-3 bg-[#FAF9F5] border-b border-[#E8E6DF] flex items-center justify-between gap-3">
            <h3 className="font-display text-[13px] font-bold tracking-tight text-zinc-900">
              {CATEGORY_LABELS[category]}
            </h3>
            <div className="text-xs font-mono-tabular text-zinc-500 whitespace-nowrap">
              <span>
                {catPresentes}/{catEntriesAll.length} presentes
              </span>
            </div>
          </div>

          <div className="divide-y divide-[#E8E6DF]">
            {catGroups.map((group) => {
              const groupEntries = entriesByGroupId[group.id] || [];
              if (groupEntries.length === 0) return null;

              return (
                <div key={group.id}>
                  <div className="px-5 py-2 bg-[#FCFBF8] border-b border-[#F2F0E9] flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-xs font-semibold text-zinc-700 truncate">
                        {group.label}
                      </span>
                      <span className="text-zinc-300 text-xs" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-xs font-mono-tabular text-zinc-500 whitespace-nowrap">
                        {groupEntries.length}{" "}
                        {groupEntries.length === 1 ? "pessoa" : "pessoas"}
                      </span>
                    </div>
                  </div>

                  <div className="divide-y divide-[#F3F1EA]">
                    {groupEntries.map((entry) => {
                      const att = getEntryAttendance(entry);
                      const personHistory =
                        attendanceSummary.byKey[
                          normalizeNameKey(entry.volunteerName)
                        ];

                      const avatarClass =
                        att === "presente"
                          ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                          : att === "faltou"
                            ? "bg-red-50 text-red-700 border-red-200"
                            : "bg-[#F4F2EC] text-zinc-700 border-[#E5E3DB]";

                      return (
                        <div
                          key={entry.id}
                          className={`px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors duration-150 ${
                            att === "presente"
                              ? "bg-emerald-50/25"
                              : att === "faltou"
                                ? "bg-red-50/35"
                                : "hover:bg-[#FAF9F5]"
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            <div
                              className={`w-9 h-9 rounded-full border flex items-center justify-center text-xs font-semibold tracking-tight shrink-0 ${avatarClass}`}
                              aria-hidden="true"
                            >
                              {getInitials(entry.volunteerName)}
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="text-[14.5px] font-semibold text-zinc-950 truncate">
                                {formatVolunteerName(entry.volunteerName)}
                              </div>

                              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5 text-xs">
                                {entry.status === "confirmado" ? (
                                  <span className="font-medium text-emerald-700">
                                    Confirmado na escala
                                  </span>
                                ) : entry.status === "recusado" ? (
                                  <span className="font-medium text-red-700">
                                    Recusado antes do culto
                                  </span>
                                ) : (
                                  <span className="text-zinc-500">
                                    Confirmação pendente
                                  </span>
                                )}

                                {personHistory &&
                                  personHistory.chamadasRegistradas > 0 && (
                                    <>
                                      <span
                                        className="text-zinc-300"
                                        aria-hidden="true"
                                      >
                                        ·
                                      </span>
                                      <span
                                        className={`font-mono-tabular ${
                                          personHistory.nivel ===
                                          "baixa_frequencia"
                                            ? "text-red-700 font-medium"
                                            : personHistory.nivel === "atencao"
                                              ? "text-amber-700 font-medium"
                                              : "text-zinc-600"
                                        }`}
                                      >
                                        Histórico: {personHistory.presencas}/
                                        {personHistory.chamadasRegistradas} (
                                        {personHistory.taxaPresenca}%)
                                      </span>
                                    </>
                                  )}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0 pl-12 sm:pl-0">
                            <div className="inline-flex items-center rounded-lg border border-[#E5E3DB] bg-white overflow-hidden divide-x divide-[#E5E3DB]">
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateAttendance(
                                    entry.id,
                                    att === "presente"
                                      ? "nao_registrado"
                                      : "presente"
                                  )
                                }
                                aria-pressed={att === "presente"}
                                className={`h-10 sm:h-9 inline-flex items-center gap-1.5 px-3 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                                  att === "presente"
                                    ? "bg-emerald-600 text-white font-semibold"
                                    : "text-zinc-700 hover:bg-emerald-50 hover:text-emerald-800"
                                }`}
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>Presente</span>
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateAttendance(
                                    entry.id,
                                    att === "faltou"
                                      ? "nao_registrado"
                                      : "faltou"
                                  )
                                }
                                aria-pressed={att === "faltou"}
                                className={`h-10 sm:h-9 inline-flex items-center gap-1.5 px-3 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                                  att === "faltou"
                                    ? "bg-red-600 text-white font-semibold"
                                    : "text-zinc-700 hover:bg-red-50 hover:text-red-800"
                                }`}
                              >
                                <X className="w-3.5 h-3.5" />
                                <span>Faltou</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      );
    }).filter(Boolean);

    return (
      <section key={shift} className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 px-1">
          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
            <h2 className="font-display text-lg font-bold tracking-tight text-zinc-950">
              {title}
            </h2>
            <span className="text-xs font-mono-tabular text-zinc-500">
              {shiftEntries.length}{" "}
              {shiftEntries.length === 1 ? "escalado" : "escalados"}
            </span>
            {shiftPresentes > 0 && (
              <>
                <span className="text-zinc-300 text-xs" aria-hidden="true">
                  ·
                </span>
                <span className="text-xs font-mono-tabular font-medium text-emerald-700">
                  {shiftPresentes} presente{shiftPresentes === 1 ? "" : "s"}
                </span>
              </>
            )}
            {shiftFaltas > 0 && (
              <>
                <span className="text-zinc-300 text-xs" aria-hidden="true">
                  ·
                </span>
                <span className="text-xs font-mono-tabular font-medium text-red-700">
                  {shiftFaltas} falta{shiftFaltas === 1 ? "" : "s"}
                </span>
              </>
            )}
          </div>
        </div>

        {visibleCategoryCards.length > 0 ? (
          <div className="space-y-4">{visibleCategoryCards}</div>
        ) : (
          <div className="bg-white border border-[#E5E3DB] rounded-2xl p-8 text-center text-sm text-zinc-500">
            {hasFilterActive
              ? "Nenhum voluntário encontrado neste culto com os filtros atuais."
              : "Nenhum voluntário escalado neste culto."}
          </div>
        )}
      </section>
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-7 space-y-6">
      {/* Command Header */}
      <div className="bg-white border border-[#E5E3DB] rounded-2xl shadow-[0_1px_2px_rgba(15,23,42,0.03)] p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            {santaCeiaSunday && (
              <div className="text-xs font-semibold text-amber-800 mb-1">
                Culto de Santa Ceia · 1º domingo do mês
              </div>
            )}
            <h1 className="font-display text-2xl sm:text-[26px] font-bold tracking-tight text-zinc-950">
              Chamada do Culto{" "}
              <span className="font-mono-tabular text-emerald-700">
                {dateDDMM}
              </span>
            </h1>
            <p className="text-xs sm:text-sm text-zinc-600 mt-1.5 max-w-2xl">
              Marque o comparecimento nos dias de culto para acompanhar o
              comprometimento da equipe, ou baixe a folha em Excel/PDF com
              caixinhas de chamada manual.
            </p>
          </div>

          {/* Tabular KPI Strip */}
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-y-3 sm:gap-y-0 sm:divide-x divide-[#ECEAE2] border border-[#ECEAE2] rounded-xl bg-[#FAF9F5] py-3 px-2 shrink-0">
            <div className="px-2 sm:px-3.5 text-center">
              <div className="text-[11px] font-medium text-zinc-500">
                Escalados
              </div>
              <div className="text-lg sm:text-xl font-bold font-mono-tabular text-zinc-950 mt-0.5">
                {stats.total}
              </div>
            </div>
            <div className="px-2 sm:px-3.5 text-center">
              <div className="text-[11px] font-medium text-zinc-500">
                Presentes
              </div>
              <div className="text-lg sm:text-xl font-bold font-mono-tabular text-emerald-700 mt-0.5">
                {stats.presentes}
              </div>
            </div>
            <div className="px-2 sm:px-3.5 text-center">
              <div className="text-[11px] font-medium text-zinc-500">
                Faltaram
              </div>
              <div className="text-lg sm:text-xl font-bold font-mono-tabular text-red-600 mt-0.5">
                {stats.faltas}
              </div>
            </div>
            <div className="px-2 sm:px-3.5 text-center">
              <div className="text-[11px] font-medium text-zinc-500">
                Sem chamada
              </div>
              <div className="text-lg sm:text-xl font-bold font-mono-tabular text-amber-600 mt-0.5">
                {stats.naoRegistrados}
              </div>
            </div>
            <div className="px-2 sm:px-3.5 text-center">
              <div className="text-[11px] font-medium text-zinc-500">
                Frequência
              </div>
              <div className="text-lg sm:text-xl font-bold font-mono-tabular text-zinc-950 mt-0.5">
                {stats.taxaPresenca !== null ? `${stats.taxaPresenca}%` : "—"}
              </div>
            </div>
          </div>
        </div>

        {/* Sunday Switcher & Quick Batch Actions */}
        <div className="mt-5 pt-4 border-t border-[#ECEAE2] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 mr-1">
              <Calendar className="w-3.5 h-3.5 text-zinc-400" />
              Domingo:
            </span>
            <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F4F2EC] rounded-lg">
              {upcomingSundays.map((sunday) => {
                const firstSunday = isFirstSundayOfMonth(sunday);
                return (
                  <button
                    key={sunday}
                    type="button"
                    onClick={() => onChangeSundayISO(sunday)}
                    className={`px-3 py-1 text-xs font-mono-tabular font-medium rounded-md whitespace-nowrap transition-colors cursor-pointer ${
                      sundayISO === sunday
                        ? "bg-white text-zinc-950 shadow-xs"
                        : "text-zinc-600 hover:text-zinc-950"
                    }`}
                  >
                    {formatDateDDMM(sunday)}
                    {firstSunday ? " · Ceia" : ""}
                  </button>
                );
              })}
            </div>
            <input
              type="date"
              value={sundayISO}
              onChange={(e) => {
                if (e.target.value) {
                  onChangeSundayISO(snapToSunday(e.target.value));
                }
              }}
              aria-label="Selecionar outro domingo"
              className="px-2.5 py-1.5 text-xs font-mono-tabular border border-[#E5E3DB] rounded-lg text-zinc-700 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {confirmedUnmarkedVisible.length > 0 && (
              <button
                type="button"
                onClick={handleMarkConfirmedPresent}
                className="h-9 inline-flex items-center gap-1.5 px-3 text-xs font-medium text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg whitespace-nowrap transition-colors cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>
                  Marcar confirmados presentes ({confirmedUnmarkedVisible.length})
                </span>
              </button>
            )}

            {markedInDayCount > 0 &&
              (confirmingResetChamada ? (
                <div className="inline-flex items-center gap-1.5 bg-red-50 border border-red-200 rounded-lg px-2.5 py-1.5">
                  <span className="text-[11px] font-medium text-red-900">
                    Zerar chamada de {dateDDMM}?
                  </span>
                  <button
                    type="button"
                    onClick={handleResetDayAttendance}
                    className="px-2 py-0.5 text-[11px] font-semibold bg-red-600 text-white hover:bg-red-700 rounded cursor-pointer"
                  >
                    Confirmar
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmingResetChamada(false)}
                    className="px-1.5 py-0.5 text-[11px] font-medium text-zinc-600 hover:text-zinc-900 cursor-pointer"
                  >
                    Cancelar
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmingResetChamada(true)}
                  className="h-9 inline-flex items-center gap-1.5 px-3 text-xs font-medium text-zinc-600 hover:text-red-700 bg-white border border-[#E5E3DB] hover:border-red-200 hover:bg-red-50/60 rounded-lg whitespace-nowrap transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Zerar chamada ({dateDDMM})</span>
                </button>
              ))}

            <button
              type="button"
              onClick={() =>
                exportScheduleToExcel({
                  sundayISO,
                  shiftFilter,
                  entries: dayEntries,
                  groups: SCHEDULE_GROUPS,
                })
              }
              className="h-9 inline-flex items-center gap-1.5 px-3 text-xs font-medium border border-[#E5E3DB] text-zinc-800 bg-white hover:bg-[#FAF9F5] rounded-lg whitespace-nowrap transition-colors cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
              <span>Excel</span>
            </button>

            <button
              type="button"
              onClick={() =>
                exportScheduleToPdf({
                  sundayISO,
                  shiftFilter,
                  entries: dayEntries,
                  groups: SCHEDULE_GROUPS,
                })
              }
              className="h-9 inline-flex items-center gap-1.5 px-3 text-xs font-medium bg-zinc-900 text-white hover:bg-zinc-800 rounded-lg whitespace-nowrap transition-colors cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>PDF (Imprimir)</span>
            </button>
          </div>
        </div>
      </div>

      {needsAttendanceSchemaUpdate && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div className="text-xs text-amber-950 space-y-1">
              <div className="font-semibold text-sm">
                Atualização necessária no banco Supabase para salvar a Chamada
              </div>
              <p className="text-amber-900 leading-relaxed">
                Execute o script{" "}
                <code className="font-mono-tabular font-semibold">
                  supabase/migration_chamada.sql
                </code>{" "}
                no SQL Editor do Supabase (ele apenas adiciona a coluna de
                comparecimento, sem apagar nenhum dado).
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCopyMigrationSql}
            className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-amber-800 text-white hover:bg-amber-900 rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            {copiedMigrationSql ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>SQL copiado!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copiar SQL da Chamada</span>
              </>
            )}
          </button>
        </div>
      )}

      {/* Main 2-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 8 Columns: Sunday Roll-Call List */}
        <div className="lg:col-span-8 space-y-6">
          {/* Filter Bar */}
          <div className="bg-white border border-[#E5E3DB] rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3 shadow-[0_1px_2px_rgba(15,23,42,0.02)]">
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center p-1 bg-[#F4F2EC] rounded-lg">
                {(
                  [
                    { id: "noite", label: "Culto da Noite" },
                    { id: "manha", label: "Culto da Manhã" },
                    { id: "todos", label: "Todos" },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setShiftFilter(tab.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap transition-colors cursor-pointer ${
                      shiftFilter === tab.id
                        ? "bg-white text-zinc-950 shadow-xs"
                        : "text-zinc-600 hover:text-zinc-950"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <select
                value={attendanceFilter}
                onChange={(e) =>
                  setAttendanceFilter(
                    e.target.value as "todos" | AttendanceStatus
                  )
                }
                aria-label="Filtrar por chamada"
                className="px-3 py-1.5 text-xs font-medium border border-[#E5E3DB] rounded-lg bg-white text-zinc-700 focus:outline-none focus:ring-2 focus:ring-emerald-700"
              >
                <option value="todos">Todos na chamada</option>
                <option value="nao_registrado">Sem chamada</option>
                <option value="presente">Presentes</option>
                <option value="faltou">Faltaram</option>
              </select>
            </div>

            <div className="relative flex-1 sm:flex-initial">
              <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar nome ou turma..."
                className="pl-8 pr-3 py-1.5 text-xs border border-[#E8E6DF] rounded-lg w-full sm:w-52 bg-[#FAF9F5] focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>
          </div>

          {dayEntries.length === 0 ? (
            <div className="bg-white border border-[#E5E3DB] rounded-2xl p-8 text-center space-y-1.5">
              <ClipboardCheck className="w-7 h-7 text-zinc-400 mx-auto" />
              <h3 className="font-display text-sm font-semibold text-zinc-900">
                Nenhum voluntário escalado para {dateDDMM}
              </h3>
              <p className="text-xs text-zinc-500">
                Escale ou importe os voluntários na aba Escala e Envio para
                fazer a chamada deste domingo.
              </p>
            </div>
          ) : (
            <div className="space-y-8">
              {(shiftFilter === "todos" || shiftFilter === "noite") &&
                renderShiftSection("noite", "Culto da Noite")}
              {(shiftFilter === "todos" || shiftFilter === "manha") &&
                renderShiftSection("manha", "Culto da Manhã")}
            </div>
          )}
        </div>

        {/* Right 4 Columns: Commitment / Assiduidade Overview */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-4">
          <div className="bg-white border border-[#E5E3DB] rounded-2xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <UserCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                <h2 className="font-display text-sm font-semibold text-zinc-950 truncate">
                  Comprometimento da Equipe
                </h2>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F4F2EC] rounded-lg">
              {(
                [
                  { id: "com_historico", label: "Todos" },
                  { id: "com_faltas", label: "Com faltas" },
                  { id: "comprometidos", label: "Assíduos" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCommitmentFilter(tab.id)}
                  className={`flex-1 px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap transition-colors cursor-pointer ${
                    commitmentFilter === tab.id
                      ? "bg-white text-zinc-950 shadow-xs"
                      : "text-zinc-600 hover:text-zinc-950"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={commitmentSearch}
                onChange={(e) => setCommitmentSearch(e.target.value)}
                placeholder="Filtrar voluntário..."
                className="w-full pl-8 pr-3 py-1.5 text-xs border border-[#E8E6DF] rounded-lg bg-[#FAF9F5] focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>

            {commitmentList.length === 0 ? (
              <div className="py-8 px-3 text-center text-xs text-zinc-500 border border-dashed border-[#E5E3DB] rounded-xl bg-[#FAF9F5] leading-relaxed">
                {attendanceSummary.list.some((s) => s.chamadasRegistradas > 0)
                  ? "Nenhum voluntário encontrado neste filtro."
                  : "Nenhuma chamada registrada ainda. Marque Presente ou Faltou ao lado nos dias de culto para acompanhar a assiduidade."}
              </div>
            ) : (
              <div className="divide-y divide-[#EFECE4] max-h-[420px] overflow-y-auto border border-[#EFECE4] rounded-xl">
                {commitmentList.map((item) => {
                  const statusColor =
                    item.nivel === "comprometido"
                      ? "text-emerald-700"
                      : item.nivel === "atencao"
                        ? "text-amber-700"
                        : "text-red-700";

                  return (
                    <div key={item.primaryKey} className="px-3.5 py-2.5 space-y-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-zinc-900 truncate">
                          {item.displayName}
                        </span>
                        <span
                          className={`text-[11px] font-mono-tabular font-semibold whitespace-nowrap shrink-0 ${statusColor}`}
                        >
                          {item.taxaPresenca}% ·{" "}
                          {getAttendanceLevelLabel(item.nivel)}
                        </span>
                      </div>
                      <div className="text-[11px] text-zinc-500 font-mono-tabular flex flex-wrap items-center gap-x-1.5">
                        <span>
                          {item.presencas}/{item.chamadasRegistradas}{" "}
                          {item.chamadasRegistradas === 1
                            ? "presença"
                            : "presenças"}
                        </span>
                        {item.faltas > 0 && (
                          <>
                            <span className="text-zinc-300" aria-hidden="true">
                              ·
                            </span>
                            <span className="text-red-700 font-medium">
                              {item.faltas}{" "}
                              {item.faltas === 1 ? "falta" : "faltas"}
                            </span>
                          </>
                        )}
                        {item.confirmouENaoFoi > 0 && (
                          <>
                            <span className="text-zinc-300" aria-hidden="true">
                              ·
                            </span>
                            <span className="text-red-700 font-semibold">
                              {item.confirmouENaoFoi}x confirmou e faltou
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="pt-2 border-t border-[#EFECE4] flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  exportCommitmentReportToExcel(
                    attendanceSummary.list.filter(
                      (s) => s.chamadasRegistradas > 0
                    )
                  )
                }
                disabled={
                  !attendanceSummary.list.some((s) => s.chamadasRegistradas > 0)
                }
                className="flex-1 h-9 inline-flex items-center justify-center gap-1.5 px-2.5 text-xs font-medium border border-[#E5E3DB] text-zinc-700 bg-white hover:bg-[#FAF9F5] rounded-lg transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
                <span>Relatório Excel</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  exportCommitmentReportToPdf(
                    attendanceSummary.list.filter(
                      (s) => s.chamadasRegistradas > 0
                    )
                  )
                }
                disabled={
                  !attendanceSummary.list.some((s) => s.chamadasRegistradas > 0)
                }
                className="flex-1 h-9 inline-flex items-center justify-center gap-1.5 px-2.5 text-xs font-medium bg-zinc-900 text-white hover:bg-zinc-800 rounded-lg transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Relatório PDF</span>
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
