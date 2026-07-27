const SUPABASE_URL =
  "https://magfiztbufddyhutptdd.supabase.co";

const SUPABASE_ANON_KEY =
  "sb_publishable_yINpI3MnA7jWaLLROmechw_7K0GqwwR";

const isConfigured =
  SUPABASE_URL.startsWith("https://") &&
  SUPABASE_ANON_KEY.startsWith("sb_publishable_");

const db = isConfigured
  ? window.supabase.createClient(
      SUPABASE_URL,
      SUPABASE_ANON_KEY
    )
  : null;
  
const els = {
  code: document.getElementById("employeeCode"),
  entryBtn: document.getElementById("entryBtn"),
  exitBtn: document.getElementById("exitBtn"),
  resultCard: document.getElementById("resultCard"),
  resultIcon: document.getElementById("resultIcon"),
  resultTitle: document.getElementById("resultTitle"),
  resultText: document.getElementById("resultText"),
  connectionDot: document.getElementById("connectionDot"),
  connectionText: document.getElementById("connectionText"),
  currentDate: document.getElementById("currentDate"),
  currentTime: document.getElementById("currentTime"),
  adminEmail: document.getElementById("adminEmail"),
  adminPassword: document.getElementById("adminPassword"),
  adminLoginBtn: document.getElementById("adminLoginBtn"),
  adminLogin: document.getElementById("adminLogin"),
  adminPanel: document.getElementById("adminPanel"),
  adminUser: document.getElementById("adminUser"),
  recordsBody: document.getElementById("recordsBody"),
  refreshBtn: document.getElementById("refreshBtn"),
  exportBtn: document.getElementById("exportBtn"),
  logoutBtn: document.getElementById("logoutBtn")
};

let currentRecords = [];

function updateClock() {
  const now = new Date();
  els.currentTime.textContent = now.toLocaleTimeString("ca-ES", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit"
  });
  els.currentDate.textContent = now.toLocaleDateString("ca-ES", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  });
}

function setConnection(ok, text) {
  els.connectionDot.classList.toggle("online", ok);
  els.connectionDot.classList.toggle("offline", !ok);
  els.connectionText.textContent = text;
}

function showResult(ok, title, text) {
  els.resultCard.classList.remove("hidden");
  els.resultCard.classList.toggle("error", !ok);
  els.resultIcon.textContent = ok ? "✓" : "!";
  els.resultTitle.textContent = title;
  els.resultText.textContent = text;
  window.clearTimeout(showResult.timer);
  showResult.timer = window.setTimeout(() => els.resultCard.classList.add("hidden"), 7000);
}

function setBusy(busy) {
  els.entryBtn.disabled = busy;
  els.exitBtn.disabled = busy;
}

async function verifyConnection() {
  if (!db) {
    setConnection(false, "Falta configurar Supabase a app.js");
    return;
  }

  const { error } = await db.from("empleats").select("id").limit(1);
  if (error) {
    setConnection(false, `Error de connexió: ${error.message}`);
  } else {
    setConnection(true, "Connectat a Supabase");
  }
}

async function registerPunch(type) {
  const code = els.code.value.trim();
  if (!code) {
    showResult(false, "Falta el codi", "Introdueix el codi de treballador abans de fitxar.");
    els.code.focus();
    return;
  }
  if (!db) {
    showResult(false, "Supabase no configurat", "Obre app.js i posa la URL i la clau pública del projecte.");
    return;
  }

  setBusy(true);
  try {
    const { data, error } = await db.rpc("registrar_fitxatge", {
      p_codi: code,
      p_tipus: type
    });
    if (error) throw error;

    const record = Array.isArray(data) ? data[0] : data;
    const stamp = new Date(record.data_hora).toLocaleString("ca-ES", {
      timeZone: "Europe/Madrid",
      dateStyle: "short",
      timeStyle: "medium"
    });

    showResult(
      true,
      type === "entrada" ? "Entrada registrada" : "Sortida registrada",
      `${record.nom} · ${stamp}`
    );
    els.code.value = "";
    els.code.focus();
  } catch (error) {
    showResult(false, "No s'ha pogut registrar", humanizeError(error.message));
  } finally {
    setBusy(false);
  }
}

function humanizeError(message = "") {
  if (message.includes("CODI_INCORRECTE")) return "El codi no correspon a cap treballador actiu.";
  if (message.includes("FITXATGE_DUPLICAT")) return "Aquest treballador ja ha registrat aquest mateix tipus de fitxatge consecutivament.";
  return message || "S'ha produït un error inesperat.";
}

async function adminLogin() {
  if (!db) return showResult(false, "Supabase no configurat", "Configura el projecte abans d'entrar.");
  const email = els.adminEmail.value.trim();
  const password = els.adminPassword.value;
  if (!email || !password) return showResult(false, "Dades incompletes", "Escriu el correu i la contrasenya.");

  els.adminLoginBtn.disabled = true;
  const { data, error } = await db.auth.signInWithPassword({ email, password });
  els.adminLoginBtn.disabled = false;
  if (error) return showResult(false, "Accés denegat", error.message);

  els.adminUser.textContent = data.user.email;
  els.adminLogin.classList.add("hidden");
  els.adminPanel.classList.remove("hidden");
  await loadRecords();
}

async function loadRecords() {
  els.recordsBody.innerHTML = '<tr><td colspan="3" class="empty-row">Carregant...</td></tr>';
  const { data, error } = await db
    .from("vista_fitxatges")
    .select("id,data_hora,tipus,nom,codi")
    .order("data_hora", { ascending: false })
    .limit(500);

  if (error) {
    els.recordsBody.innerHTML = `<tr><td colspan="3" class="empty-row">${escapeHtml(error.message)}</td></tr>`;
    return;
  }

  currentRecords = data || [];
  if (!currentRecords.length) {
    els.recordsBody.innerHTML = '<tr><td colspan="3" class="empty-row">Encara no hi ha fitxatges.</td></tr>';
    return;
  }

  els.recordsBody.innerHTML = currentRecords.map(record => {
    const date = new Date(record.data_hora).toLocaleString("ca-ES", {
      timeZone: "Europe/Madrid",
      dateStyle: "short",
      timeStyle: "medium"
    });
    const badgeClass = record.tipus === "entrada" ? "entry" : "exit";
    return `<tr>
      <td>${escapeHtml(date)}</td>
      <td>${escapeHtml(record.nom)} <small>(${escapeHtml(record.codi)})</small></td>
      <td><span class="badge ${badgeClass}">${escapeHtml(record.tipus)}</span></td>
    </tr>`;
  }).join("");
}

function exportCsv() {
  if (!currentRecords.length) return showResult(false, "Sense dades", "No hi ha fitxatges per exportar.");
  const rows = [["Data i hora", "Treballador", "Codi", "Tipus"]];
  currentRecords.forEach(record => {
    rows.push([
      new Date(record.data_hora).toLocaleString("ca-ES", { timeZone: "Europe/Madrid" }),
      record.nom,
      record.codi,
      record.tipus
    ]);
  });
  const csv = "\uFEFF" + rows.map(row => row.map(csvCell).join(";")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `fitxatges-pcm-${new Date().toISOString().slice(0,10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

function csvCell(value) {
  return `"${String(value ?? "").replaceAll('"', '""')}"`;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

async function logout() {
  await db.auth.signOut();
  els.adminPanel.classList.add("hidden");
  els.adminLogin.classList.remove("hidden");
  els.adminPassword.value = "";
}

async function restoreSession() {
  if (!db) return;
  const { data } = await db.auth.getSession();
  if (data.session?.user) {
    els.adminUser.textContent = data.session.user.email;
    els.adminLogin.classList.add("hidden");
    els.adminPanel.classList.remove("hidden");
    await loadRecords();
  }
}

els.entryBtn.addEventListener("click", () => registerPunch("entrada"));
els.exitBtn.addEventListener("click", () => registerPunch("sortida"));
els.adminLoginBtn.addEventListener("click", adminLogin);
els.refreshBtn.addEventListener("click", loadRecords);
els.exportBtn.addEventListener("click", exportCsv);
els.logoutBtn.addEventListener("click", logout);
els.code.addEventListener("keydown", event => {
  if (event.key === "Enter") registerPunch("entrada");
});

updateClock();
setInterval(updateClock, 1000);
verifyConnection();
restoreSession();
