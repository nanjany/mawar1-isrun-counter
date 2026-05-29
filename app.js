const CICILAN_RATE = 0.1;
const DEFAULT_FIXED = 1000;
const DEFAULT_KK = 30000;
const STORAGE_KEY = "isrun-counter-data";
const VALID_RATES = [0.025, 0.05, 0.1];

const MONTHS_ID = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

const REPORT_ITEMS = [
  { num: 1, label: "IR", type: "ir" },
  { num: 2, label: "Kafaroh", type: "fixed", defaultAmount: DEFAULT_FIXED },
  { num: 3, label: "Sukarela Daerah", type: "fixed", defaultAmount: DEFAULT_FIXED },
  { num: 4, label: "Sukarela Desa", type: "fixed", defaultAmount: DEFAULT_FIXED },
  { num: 5, label: "Olahraga", type: "fixed", defaultAmount: DEFAULT_FIXED },
  { num: 6, label: "Duafa", type: "fixed", defaultAmount: DEFAULT_FIXED },
  { num: 7, label: "Jatah Kelompok", type: "fixed", defaultAmount: DEFAULT_FIXED },
  { num: 8, label: "SDQ Masjid Mawar 1", type: "fixed", defaultAmount: DEFAULT_FIXED },
  { num: 9, label: "Dana Kesehatan", type: "fixed", defaultAmount: DEFAULT_FIXED },
  { num: 10, label: "Organisasi", type: "fixed", defaultAmount: DEFAULT_FIXED },
  { num: 11, label: "PPG (30k/KK)", type: "fixed", defaultAmount: DEFAULT_KK },
  { num: 12, label: "Operasional BIG BOS (30k/KK)", type: "fixed", defaultAmount: DEFAULT_KK },
  { num: 13, label: "Pondok Regular BIM", type: "fixed", defaultAmount: DEFAULT_FIXED },
  { num: 14, label: "Rumah Masa Depan (tanah makam Ciseeng)", type: "fixed", defaultAmount: DEFAULT_FIXED },
  { num: 15, label: "Cicilan Da ke Pus (10% IR)", type: "cicilan" },
];

const monthPicker = document.getElementById("month-picker");
const reporterNameInput = document.getElementById("reporter-name");
const earningForm = document.getElementById("earning-form");
const jobNameInput = document.getElementById("job-name");
const amountInput = document.getElementById("amount");
const earningsList = document.getElementById("earnings-list");
const fixedAmountsList = document.getElementById("fixed-amounts-list");
const resetFixedBtn = document.getElementById("reset-fixed");
const totalEarningsEl = document.getElementById("total-earnings");
const donationLabelEl = document.getElementById("donation-label");
const donationAmountEl = document.getElementById("donation-amount");
const jobCountEl = document.getElementById("job-count");
const clearMonthBtn = document.getElementById("clear-month");
const reportTextEl = document.getElementById("report-text");
const copyReportBtn = document.getElementById("copy-report");
const copyFeedbackEl = document.getElementById("copy-feedback");
const rateButtons = document.querySelectorAll(".rate-btn");

let data = loadData();

function getDonationRate() {
  const rate = data.donationRate ?? 0.05;
  return VALID_RATES.includes(rate) ? rate : 0.05;
}

function formatRateLabel(rate) {
  if (rate === 0.025) return "2,5%";
  if (rate === 0.1) return "10%";
  return "5%";
}

function currentMonthKey() {
  return monthPicker.value;
}

function setDefaultMonth() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  monthPicker.value = `${y}-${m}`;
}

function defaultForItem(item) {
  return item.defaultAmount ?? DEFAULT_FIXED;
}

function ensureDefaults(store) {
  if (!store.fixedAmounts) store.fixedAmounts = {};
  if (!VALID_RATES.includes(store.donationRate)) store.donationRate = 0.05;

  for (const item of REPORT_ITEMS) {
    if (item.type !== "fixed") continue;
    const key = String(item.num);
    if (store.fixedAmounts[key] == null) {
      store.fixedAmounts[key] = defaultForItem(item);
    }
  }
  return store;
}

function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return ensureDefaults({ earnings: {}, userName: "" });
    const parsed = JSON.parse(raw);
    if (parsed.earnings !== undefined) return ensureDefaults(parsed);
    return ensureDefaults({ earnings: parsed, userName: "" });
  } catch {
    return ensureDefaults({ earnings: {}, userName: "" });
  }
}

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function getFixedAmount(num) {
  const item = REPORT_ITEMS.find((i) => i.num === num);
  const key = String(num);
  const value = data.fixedAmounts[key];
  const fallback = item ? defaultForItem(item) : DEFAULT_FIXED;
  return value != null ? Math.max(0, Math.round(value)) : fallback;
}

function setFixedAmount(num, amount) {
  data.fixedAmounts[String(num)] = Math.max(0, Math.round(amount));
  saveData();
}

function formatRupiah(amount) {
  const rounded = Math.round(amount);
  const formatted = Math.abs(rounded)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const sign = rounded < 0 ? "-" : "";
  return `${sign}Rp ${formatted}`;
}

function formatMonthId(monthKey) {
  if (!monthKey) return "";
  const [year, month] = monthKey.split("-");
  const monthName = MONTHS_ID[parseInt(month, 10) - 1] ?? month;
  return `${monthName} ${year}`;
}

function formatLineNumber(num) {
  return num < 10 ? ` ${num}.` : `${num}.`;
}

function getMonthEarnings() {
  const key = currentMonthKey();
  return data.earnings[key] ?? [];
}

function setMonthEarnings(entries) {
  const key = currentMonthKey();
  if (entries.length === 0) {
    delete data.earnings[key];
  } else {
    data.earnings[key] = entries;
  }
  saveData();
}

function getAmountForItem(item, ir, cicilan) {
  if (item.type === "ir") return ir;
  if (item.type === "cicilan") return cicilan;
  return getFixedAmount(item.num);
}

function getTotals() {
  const rate = getDonationRate();
  const entries = getMonthEarnings();
  const totalEarnings = entries.reduce((sum, e) => sum + e.amount, 0);
  const ir = Math.round(totalEarnings * rate);
  const cicilan = Math.round(ir * CICILAN_RATE);
  const fixedTotal = REPORT_ITEMS
    .filter((item) => item.type === "fixed")
    .reduce((sum, item) => sum + getFixedAmount(item.num), 0);
  const reportTotal = ir + fixedTotal + cicilan;

  return { totalEarnings, ir, cicilan, fixedTotal, reportTotal, rate };
}

function buildReport() {
  const { ir, cicilan, reportTotal } = getTotals();
  const monthLabel = formatMonthId(currentMonthKey());
  const name = reporterNameInput.value.trim() || "[nama Anda]";

  const lines = [
    `BULAN ${monthLabel} - ${name}`,
    "",
  ];

  for (const item of REPORT_ITEMS) {
    const amount = getAmountForItem(item, ir, cicilan);
    lines.push(`${formatLineNumber(item.num)} ${item.label} - ${formatRupiah(amount)}`);
  }

  lines.push("");
  lines.push(`Total = ${formatRupiah(reportTotal)}`);

  return lines.join("\n");
}

function updateRateButtons() {
  const rate = getDonationRate();
  rateButtons.forEach((btn) => {
    const btnRate = parseFloat(btn.dataset.rate);
    btn.classList.toggle("is-active", btnRate === rate);
    btn.setAttribute("aria-pressed", btnRate === rate ? "true" : "false");
  });
}

function updateSummaryLabels() {
  const rate = getDonationRate();
  const label = formatRateLabel(rate);
  donationLabelEl.textContent = `Isrun (${label} / IR)`;
}

function renderFixedAmounts() {
  fixedAmountsList.innerHTML = "";

  for (const item of REPORT_ITEMS) {
    if (item.type !== "fixed") continue;

    const li = document.createElement("li");
    li.className = "fixed-amount-item";

    li.innerHTML = `
      <label class="fixed-amount-label" for="fixed-${item.num}">
        <span class="fixed-amount-num">${item.num}.</span>
        ${escapeHtml(item.label)}
      </label>
      <div class="amount-wrap amount-wrap--compact">
        <span class="currency">Rp</span>
        <input
          type="number"
          id="fixed-${item.num}"
          class="fixed-amount-input"
          min="0"
          step="1"
          value="${getFixedAmount(item.num)}"
        />
      </div>
    `;

    const input = li.querySelector(".fixed-amount-input");
    input.addEventListener("input", () => {
      const parsed = Math.round(parseFloat(input.value));
      if (Number.isNaN(parsed) || parsed < 0) return;
      setFixedAmount(item.num, parsed);
      refreshReport();
    });

    input.addEventListener("blur", () => {
      if (input.value === "" || Number.isNaN(parseFloat(input.value))) {
        input.value = String(getFixedAmount(item.num));
      }
    });

    fixedAmountsList.appendChild(li);
  }
}

function renderEarnings() {
  const entries = getMonthEarnings();
  const rate = getDonationRate();
  const rateLabel = formatRateLabel(rate);
  clearMonthBtn.hidden = entries.length === 0;
  earningsList.innerHTML = "";

  if (entries.length === 0) {
    const li = document.createElement("li");
    li.className = "empty-state";
    li.textContent = "Belum ada pekerjaan. Tambahkan penghasilan di atas.";
    earningsList.appendChild(li);
    return;
  }

  entries.forEach((entry, index) => {
    const li = document.createElement("li");
    li.className = "earning-item";
    const perJobDonation = Math.round(entry.amount * rate);

    li.innerHTML = `
      <div class="earning-info">
        <span class="earning-name">${escapeHtml(entry.name)}</span>
        <span class="earning-meta">${rateLabel} → ${formatRupiah(perJobDonation)}</span>
      </div>
      <div class="earning-right">
        <span class="earning-amount">${formatRupiah(entry.amount)}</span>
        <button type="button" class="btn-remove" aria-label="Hapus ${escapeHtml(entry.name)}">×</button>
      </div>
    `;

    li.querySelector(".btn-remove").addEventListener("click", () => {
      const updated = getMonthEarnings().filter((_, i) => i !== index);
      setMonthEarnings(updated);
      render();
    });

    earningsList.appendChild(li);
  });
}

function refreshReport() {
  const { totalEarnings, ir } = getTotals();
  totalEarningsEl.textContent = formatRupiah(totalEarnings);
  donationAmountEl.textContent = formatRupiah(ir);
  jobCountEl.textContent = String(getMonthEarnings().length);
  reportTextEl.textContent = buildReport();
  copyFeedbackEl.hidden = true;
  updateSummaryLabels();
}

function render() {
  updateRateButtons();
  refreshReport();
  renderFixedAmounts();
  renderEarnings();
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

rateButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const rate = parseFloat(btn.dataset.rate);
    if (!VALID_RATES.includes(rate)) return;
    data.donationRate = rate;
    saveData();
    render();
  });
});

earningForm.addEventListener("submit", (e) => {
  e.preventDefault();

  const name = jobNameInput.value.trim();
  const amount = Math.round(parseFloat(amountInput.value));

  if (!name || Number.isNaN(amount) || amount < 0) return;

  const entries = getMonthEarnings();
  entries.push({ name, amount });
  setMonthEarnings(entries);

  jobNameInput.value = "";
  amountInput.value = "";
  jobNameInput.focus();

  render();
});

monthPicker.addEventListener("change", render);

reporterNameInput.addEventListener("input", () => {
  data.userName = reporterNameInput.value;
  saveData();
  refreshReport();
});

resetFixedBtn.addEventListener("click", () => {
  if (!confirm("Reset semua nominal baris ke nilai default?")) return;
  for (const item of REPORT_ITEMS) {
    if (item.type === "fixed") {
      data.fixedAmounts[String(item.num)] = defaultForItem(item);
    }
  }
  saveData();
  render();
});

clearMonthBtn.addEventListener("click", () => {
  const label = formatMonthId(currentMonthKey()) || "bulan ini";
  if (!confirm(`Hapus semua penghasilan untuk ${label}?`)) return;
  setMonthEarnings([]);
  render();
});

copyReportBtn.addEventListener("click", async () => {
  const text = buildReport();
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand("copy");
    document.body.removeChild(textarea);
  }
  copyFeedbackEl.hidden = false;
});

setDefaultMonth();
reporterNameInput.value = data.userName ?? "";
render();
