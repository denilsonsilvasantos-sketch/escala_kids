import type { ScheduleEntry, ShiftType } from "../types/schedule";

export const DECEMBER_2026_SEED_VERSION = "2026-12-schedule-v2-clean";

interface SeedRow {
  date: "2026-12-06" | "2026-12-13" | "2026-12-20";
  shift: ShiftType;
  groupId: string;
  volunteerName: string;
  phone: string;
}

const RAW_DECEMBER_2026_ROWS: SeedRow[] = [
  // =========================================================
  // 06/12/2026 (Santa Ceia) — MANHÃ
  // =========================================================
  { date: "2026-12-06", shift: "manha", groupId: "manha-prof-3e4", volunteerName: "Gabriela Rodrigues", phone: "47998218215" },
  { date: "2026-12-06", shift: "manha", groupId: "manha-aux-3e4", volunteerName: "Alessandra Braga", phone: "47988160425" },
  { date: "2026-12-06", shift: "manha", groupId: "manha-aux-3e4", volunteerName: "Laysa Freire", phone: "11990105029" },
  { date: "2026-12-06", shift: "manha", groupId: "manha-prof-5e6", volunteerName: "Fabi da Silveira", phone: "47984912320" },
  { date: "2026-12-06", shift: "manha", groupId: "manha-aux-5e6", volunteerName: "Zora Almeida", phone: "12982813741" },
  { date: "2026-12-06", shift: "manha", groupId: "manha-aux-5e6", volunteerName: "Asaf Freitas", phone: "47996346640" },
  { date: "2026-12-06", shift: "manha", groupId: "manha-prof-7e8", volunteerName: "Rafa da Rosa", phone: "47984791054" },
  { date: "2026-12-06", shift: "manha", groupId: "manha-aux-7e8", volunteerName: "Kaleo Santos", phone: "47989191095" },
  { date: "2026-12-06", shift: "manha", groupId: "manha-aux-7e8", volunteerName: "Asaf Freitas", phone: "47996346640" },
  { date: "2026-12-06", shift: "manha", groupId: "manha-prof-9a12", volunteerName: "Fabricio e Lais", phone: "47988824241" },
  { date: "2026-12-06", shift: "manha", groupId: "manha-aux-9a12", volunteerName: "Priscila Oliveira", phone: "47984624377" },
  { date: "2026-12-06", shift: "manha", groupId: "manha-aux-9a12", volunteerName: "Rafael Oliveira", phone: "47984317478" },
  { date: "2026-12-06", shift: "manha", groupId: "manha-seguranca", volunteerName: "Victor Matos", phone: "47997546904" },
  { date: "2026-12-06", shift: "manha", groupId: "manha-seguranca", volunteerName: "Felipe Freire", phone: "11976070901" },
  { date: "2026-12-06", shift: "manha", groupId: "manha-coordenador", volunteerName: "Paulo e Sara", phone: "47984734629" },
  { date: "2026-12-06", shift: "manha", groupId: "manha-coordenador", volunteerName: "Robertha Maia", phone: "47997864894" },

  // =========================================================
  // 06/12/2026 (Santa Ceia) — NOITE
  // =========================================================
  { date: "2026-12-06", shift: "noite", groupId: "noite-louvor-3a6", volunteerName: "Imer", phone: "47996203550" },
  { date: "2026-12-06", shift: "noite", groupId: "noite-prof-3e4", volunteerName: "Amanda Saragoça", phone: "47997316974" },
  { date: "2026-12-06", shift: "noite", groupId: "noite-aux-3e4", volunteerName: "Clara Marca", phone: "47997742165" },
  { date: "2026-12-06", shift: "noite", groupId: "noite-aux-3e4", volunteerName: "Bhia Lima", phone: "47984870081" },
  { date: "2026-12-06", shift: "noite", groupId: "noite-prof-5", volunteerName: "Kassia Souza", phone: "53984749440" },
  { date: "2026-12-06", shift: "noite", groupId: "noite-aux-5", volunteerName: "Deliete Vieira", phone: "53984124377" },
  { date: "2026-12-06", shift: "noite", groupId: "noite-aux-5", volunteerName: "Isabela Nunes", phone: "47988447714" },
  { date: "2026-12-06", shift: "noite", groupId: "noite-prof-6", volunteerName: "Julia Santana", phone: "47996348124" },
  { date: "2026-12-06", shift: "noite", groupId: "noite-aux-6", volunteerName: "Laysa Freire", phone: "11990105029" },
  { date: "2026-12-06", shift: "noite", groupId: "noite-aux-6", volunteerName: "Vanessa Dognini", phone: "47999148202" },
  { date: "2026-12-06", shift: "noite", groupId: "noite-prof-7", volunteerName: "Imer", phone: "47996203550" },
  { date: "2026-12-06", shift: "noite", groupId: "noite-aux-7", volunteerName: "Bruna Delfino", phone: "47997106882" },
  { date: "2026-12-06", shift: "noite", groupId: "noite-aux-7", volunteerName: "Ana Beatriz Lopes", phone: "47997198636" },
  { date: "2026-12-06", shift: "noite", groupId: "noite-prof-8", volunteerName: "Helen Guse", phone: "47999824117" },
  { date: "2026-12-06", shift: "noite", groupId: "noite-aux-8", volunteerName: "Talita Moraes", phone: "47992242168" },
  { date: "2026-12-06", shift: "noite", groupId: "noite-aux-8", volunteerName: "Daniely Cardoso", phone: "47996562355" },
  { date: "2026-12-06", shift: "noite", groupId: "noite-prof-9e10", volunteerName: "Sabrina Ramos", phone: "47996583714" },
  { date: "2026-12-06", shift: "noite", groupId: "noite-aux-9e10", volunteerName: "Ana Jylia Henrique", phone: "47996999198" },
  { date: "2026-12-06", shift: "noite", groupId: "noite-aux-9e10", volunteerName: "Enzo Anacleto", phone: "47992880552" },
  { date: "2026-12-06", shift: "noite", groupId: "noite-aux-9e10", volunteerName: "Janaina Campos", phone: "47997181814" },
  { date: "2026-12-06", shift: "noite", groupId: "noite-prof-11e12", volunteerName: "Vanessa Moreira", phone: "47996621198" },
  { date: "2026-12-06", shift: "noite", groupId: "noite-aux-11e12", volunteerName: "Leticia Abreu", phone: "47992469084" },
  { date: "2026-12-06", shift: "noite", groupId: "noite-refeitorio", volunteerName: "Marili Delfino", phone: "47999733433" },
  { date: "2026-12-06", shift: "noite", groupId: "noite-aux-refeitorio", volunteerName: "Leonardo Silva", phone: "47996799893" },
  { date: "2026-12-06", shift: "noite", groupId: "noite-seguranca", volunteerName: "Itamar Flores", phone: "47991650072" },
  { date: "2026-12-06", shift: "noite", groupId: "noite-seguranca", volunteerName: "Jonathan Anacleto", phone: "47999937681" },
  { date: "2026-12-06", shift: "noite", groupId: "noite-coordenador", volunteerName: "Denilson e Vivi", phone: "19988021057" },
  { date: "2026-12-06", shift: "noite", groupId: "noite-coordenador", volunteerName: "Robertha Maia", phone: "47997864894" },

  // =========================================================
  // 13/12/2026 — MANHÃ
  // =========================================================
  { date: "2026-12-13", shift: "manha", groupId: "manha-prof-3e4", volunteerName: "Victoria Jarra", phone: "47991554856" },
  { date: "2026-12-13", shift: "manha", groupId: "manha-aux-3e4", volunteerName: "Bruna Matos", phone: "53991327869" },
  { date: "2026-12-13", shift: "manha", groupId: "manha-prof-5e6", volunteerName: "Eliane Gonçalves", phone: "22988012371" },
  { date: "2026-12-13", shift: "manha", groupId: "manha-aux-5e6", volunteerName: "Julia Kopacek", phone: "55991664704" },
  { date: "2026-12-13", shift: "manha", groupId: "manha-aux-5e6", volunteerName: "Asaf Freitas", phone: "47996346640" },
  { date: "2026-12-13", shift: "manha", groupId: "manha-prof-7e8", volunteerName: "Eksele e Sandro", phone: "47991064092" },
  { date: "2026-12-13", shift: "manha", groupId: "manha-aux-7e8", volunteerName: "Rehuan Ribeiro", phone: "47992798026" },
  { date: "2026-12-13", shift: "manha", groupId: "manha-prof-9a12", volunteerName: "Pollyanna Françolin", phone: "47992029800" },
  { date: "2026-12-13", shift: "manha", groupId: "manha-aux-9a12", volunteerName: "Wanessa Barra", phone: "47988193869" },
  { date: "2026-12-13", shift: "manha", groupId: "manha-aux-9a12", volunteerName: "Debora Saoud", phone: "47988917620" },
  { date: "2026-12-13", shift: "manha", groupId: "manha-seguranca", volunteerName: "Jefferson Gonçalves", phone: "22988462783" },
  { date: "2026-12-13", shift: "manha", groupId: "manha-seguranca", volunteerName: "Nivaldo Cruz", phone: "47996388027" },
  { date: "2026-12-13", shift: "manha", groupId: "manha-pastores", volunteerName: "Mailon e Sheyla", phone: "47997593915" },
  { date: "2026-12-13", shift: "manha", groupId: "manha-coordenador", volunteerName: "Alisson e Milklane", phone: "47992344311" },

  // =========================================================
  // 13/12/2026 — NOITE
  // =========================================================
  { date: "2026-12-13", shift: "noite", groupId: "noite-louvor-3a6", volunteerName: "Beatriz Cassol", phone: "47992106523" },
  { date: "2026-12-13", shift: "noite", groupId: "noite-prof-3e4", volunteerName: "Terezinha Rescarolli", phone: "47999893515" },
  { date: "2026-12-13", shift: "noite", groupId: "noite-aux-3e4", volunteerName: "Soraida Dias", phone: "47984777823" },
  { date: "2026-12-13", shift: "noite", groupId: "noite-aux-3e4", volunteerName: "Marlete Tancon", phone: "47991526777" },
  { date: "2026-12-13", shift: "noite", groupId: "noite-prof-5", volunteerName: "Yasmin Carvalho", phone: "47991742980" },
  { date: "2026-12-13", shift: "noite", groupId: "noite-aux-5", volunteerName: "Heloisy Duarte", phone: "47933854337" },
  { date: "2026-12-13", shift: "noite", groupId: "noite-aux-5", volunteerName: "Heloisa Carbonera", phone: "" },
  { date: "2026-12-13", shift: "noite", groupId: "noite-prof-6", volunteerName: "Tina Fadanelli", phone: "47988729840" },
  { date: "2026-12-13", shift: "noite", groupId: "noite-aux-6", volunteerName: "Clara Castrini", phone: "67991622652" },
  { date: "2026-12-13", shift: "noite", groupId: "noite-aux-6", volunteerName: "Gabi Correa", phone: "" },
  { date: "2026-12-13", shift: "noite", groupId: "noite-prof-7", volunteerName: "Sabrina Ramos", phone: "47996583714" },
  { date: "2026-12-13", shift: "noite", groupId: "noite-aux-7", volunteerName: "Anthony Carvalho", phone: "47991742980" },
  { date: "2026-12-13", shift: "noite", groupId: "noite-aux-7", volunteerName: "Leia Duarte", phone: "47997535139" },
  { date: "2026-12-13", shift: "noite", groupId: "noite-prof-8", volunteerName: "Lisiane Fonseca", phone: "21982255700" },
  { date: "2026-12-13", shift: "noite", groupId: "noite-aux-8", volunteerName: "Gabriel Goulart", phone: "47997086131" },
  { date: "2026-12-13", shift: "noite", groupId: "noite-aux-8", volunteerName: "Gabriella Alves", phone: "11990002090" },
  { date: "2026-12-13", shift: "noite", groupId: "noite-prof-9e10", volunteerName: "Fabio Moraes", phone: "47984690181" },
  { date: "2026-12-13", shift: "noite", groupId: "noite-aux-9e10", volunteerName: "Laureni Goulart", phone: "47996973105" },
  { date: "2026-12-13", shift: "noite", groupId: "noite-aux-9e10", volunteerName: "Danielle Souza", phone: "47997154515" },
  { date: "2026-12-13", shift: "noite", groupId: "noite-aux-9e10", volunteerName: "Layla Lima", phone: "47999255564" },
  { date: "2026-12-13", shift: "noite", groupId: "noite-prof-11e12", volunteerName: "Pr. William e Liara", phone: "47996126214" },
  { date: "2026-12-13", shift: "noite", groupId: "noite-aux-11e12", volunteerName: "Ana Zulian", phone: "" },
  { date: "2026-12-13", shift: "noite", groupId: "noite-seguranca", volunteerName: "Eduardo Ramos", phone: "47996002510" },
  { date: "2026-12-13", shift: "noite", groupId: "noite-seguranca", volunteerName: "Eder Goulart", phone: "47997224718" },
  { date: "2026-12-13", shift: "noite", groupId: "noite-pastores", volunteerName: "Mailon e Sheyla", phone: "47997593915" },
  { date: "2026-12-13", shift: "noite", groupId: "noite-coordenador", volunteerName: "Rafael e Raniele", phone: "47997339051" },

  // =========================================================
  // 20/12/2026 (Culto de Natal) — MANHÃ
  // =========================================================
  { date: "2026-12-20", shift: "manha", groupId: "manha-prof-3e4", volunteerName: "Alejandra Matheus", phone: "47992423086" },
  { date: "2026-12-20", shift: "manha", groupId: "manha-aux-3e4", volunteerName: "Carleane de Jesus", phone: "27997594671" },
  { date: "2026-12-20", shift: "manha", groupId: "manha-prof-5e6", volunteerName: "Lucilene Farias", phone: "47997244691" },
  { date: "2026-12-20", shift: "manha", groupId: "manha-aux-5e6", volunteerName: "Elieser Farias", phone: "" },
  { date: "2026-12-20", shift: "manha", groupId: "manha-prof-7e8", volunteerName: "Nubia Silva", phone: "11947585935" },
  { date: "2026-12-20", shift: "manha", groupId: "manha-aux-7e8", volunteerName: "Laysa Freire", phone: "11990105029" },
  { date: "2026-12-20", shift: "manha", groupId: "manha-aux-7e8", volunteerName: "Joyce Fonseca", phone: "47992364623" },
  { date: "2026-12-20", shift: "manha", groupId: "manha-prof-9a12", volunteerName: "Paulo e Sara Kauer", phone: "47984734629" },
  { date: "2026-12-20", shift: "manha", groupId: "manha-aux-9a12", volunteerName: "Arthur Barneche", phone: "49998190455" },
  { date: "2026-12-20", shift: "manha", groupId: "manha-seguranca", volunteerName: "Victor Matos", phone: "47997546904" },
  { date: "2026-12-20", shift: "manha", groupId: "manha-seguranca", volunteerName: "Felipe Freire", phone: "11976070901" },
  { date: "2026-12-20", shift: "manha", groupId: "manha-pastores", volunteerName: "Odivaldo e Nice", phone: "47984355812" },
  { date: "2026-12-20", shift: "manha", groupId: "manha-coordenador", volunteerName: "Robertha Maia", phone: "47997864894" },

  // =========================================================
  // 20/12/2026 (Culto de Natal) — NOITE
  // =========================================================
  { date: "2026-12-20", shift: "noite", groupId: "noite-louvor-3a6", volunteerName: "Imer", phone: "47996203550" },
  { date: "2026-12-20", shift: "noite", groupId: "noite-prof-3e4", volunteerName: "Sarah Raquel", phone: "47996478065" },
  { date: "2026-12-20", shift: "noite", groupId: "noite-aux-3e4", volunteerName: "Beatriz Tavares", phone: "47999884295" },
  { date: "2026-12-20", shift: "noite", groupId: "noite-aux-3e4", volunteerName: "Doris Pereira", phone: "48984644862" },
  { date: "2026-12-20", shift: "noite", groupId: "noite-prof-5", volunteerName: "Beatriz Cassol", phone: "47992106523" },
  { date: "2026-12-20", shift: "noite", groupId: "noite-aux-5", volunteerName: "Lucilla de Jesus", phone: "47989055501" },
  { date: "2026-12-20", shift: "noite", groupId: "noite-aux-5", volunteerName: "Yasmin Lazarin", phone: "47999331732" },
  { date: "2026-12-20", shift: "noite", groupId: "noite-prof-6", volunteerName: "Heloise Souza", phone: "47933817561" },
  { date: "2026-12-20", shift: "noite", groupId: "noite-aux-6", volunteerName: "Isabela Gonçalves", phone: "51989917285" },
  { date: "2026-12-20", shift: "noite", groupId: "noite-aux-6", volunteerName: "Ana Clara Dantas", phone: "11951771671" },
  { date: "2026-12-20", shift: "noite", groupId: "noite-prof-7", volunteerName: "Chrystian", phone: "47984795908" },
  { date: "2026-12-20", shift: "noite", groupId: "noite-aux-7", volunteerName: "Gabrielle Dantas", phone: "11943237181" },
  { date: "2026-12-20", shift: "noite", groupId: "noite-aux-7", volunteerName: "Clara Castrini", phone: "67991622652" },
  { date: "2026-12-20", shift: "noite", groupId: "noite-prof-8", volunteerName: "Imer", phone: "47996203550" },
  { date: "2026-12-20", shift: "noite", groupId: "noite-aux-8", volunteerName: "Daniel Ramos", phone: "47999887381" },
  { date: "2026-12-20", shift: "noite", groupId: "noite-aux-8", volunteerName: "Denise Cruz", phone: "47996961332" },
  { date: "2026-12-20", shift: "noite", groupId: "noite-prof-9e10", volunteerName: "Marcos e Henedina", phone: "22992156096" },
  { date: "2026-12-20", shift: "noite", groupId: "noite-aux-9e10", volunteerName: "Sandro Martins", phone: "47996766861" },
  { date: "2026-12-20", shift: "noite", groupId: "noite-aux-9e10", volunteerName: "Ana Paula Martins", phone: "47997845590" },
  { date: "2026-12-20", shift: "noite", groupId: "noite-prof-11e12", volunteerName: "Rafael e Raniele", phone: "47997339051" },
  { date: "2026-12-20", shift: "noite", groupId: "noite-refeitorio", volunteerName: "Rosangela Aguiar", phone: "47999660933" },
  { date: "2026-12-20", shift: "noite", groupId: "noite-aux-refeitorio", volunteerName: "Kauane Domingues", phone: "51992102780" },
  { date: "2026-12-20", shift: "noite", groupId: "noite-pipoca", volunteerName: "Jair Vieira", phone: "53984535096" },
  { date: "2026-12-20", shift: "noite", groupId: "noite-seguranca", volunteerName: "Itamar Flores", phone: "47991650072" },
  { date: "2026-12-20", shift: "noite", groupId: "noite-seguranca", volunteerName: "Nivaldo Cruz", phone: "47996388027" },
  { date: "2026-12-20", shift: "noite", groupId: "noite-pastores", volunteerName: "Odivaldo e Nice", phone: "47984355812" },
  { date: "2026-12-20", shift: "noite", groupId: "noite-coordenador", volunteerName: "Denilson e Vivi", phone: "19988021057" },
];

export const DECEMBER_2026_SCHEDULE_ENTRIES: ScheduleEntry[] =
  RAW_DECEMBER_2026_ROWS.map((row, idx) => ({
    id: `dez26-${row.date.slice(8)}-${row.groupId}-${idx + 1}`,
    date: row.date,
    shift: row.shift,
    groupId: row.groupId,
    volunteerName: row.volunteerName,
    phone: row.phone,
    status: "pendente",
    messageSent: false,
  }));
