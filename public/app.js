const $ = id => document.getElementById(id);
let token = localStorage.getItem("leadflow_token");
let currentLead = null;
const headers = () => ({ "Content-Type": "application/json", Authorization: `Bearer ${token}` });
async function api(url, options = {}) {
  const response = await fetch(`/api${url}`, { ...options, headers: { ...headers(), ...(options.headers || {}) } });
  const data = await response.json().catch(() => ({}));
  if (response.status === 401) { logout(); throw new Error(data.message || "Please log in again."); }
  if (!response.ok) throw new Error(data.message || "Something went wrong.");
  return data;
}
function toast(message) { $("toast").textContent = message; $("toast").classList.add("show"); setTimeout(() => $("toast").classList.remove("show"), 2600); }
function showApp(admin) {
  $("loginView").classList.add("hidden"); $("appView").classList.remove("hidden");
  $("adminName").textContent = admin?.name || "Administrator"; $("avatar").textContent = (admin?.name || "A")[0].toUpperCase();
  loadDashboard();
}
function logout() {
  token = null; localStorage.removeItem("leadflow_token");
  $("appView").classList.add("hidden"); $("loginView").classList.remove("hidden");
}
$("loginForm").addEventListener("submit", async e => {
  e.preventDefault(); $("loginError").textContent = "";
  try {
    const result = await fetch("/api/auth/login", { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({email:$("loginEmail").value,password:$("loginPassword").value}) }).then(r => r.json().then(d => { if(!r.ok) throw new Error(d.message); return d; }));
    token = result.token; localStorage.setItem("leadflow_token", token); showApp(result.admin);
  } catch (err) { $("loginError").textContent = err.message; }
});
$("logoutBtn").onclick = logout;
async function loadDashboard() {
  try {
    const [stats, leads] = await Promise.all([api("/stats"), api(`/leads?search=${encodeURIComponent($("searchInput").value)}&status=${encodeURIComponent($("statusFilter").value)}`)]);
    $("totalCount").textContent = stats.total; $("newCount").textContent = stats.fresh; $("contactedCount").textContent = stats.contacted; $("convertedCount").textContent = stats.converted;
    renderLeads(leads);
  } catch (err) { toast(err.message); }
}
function escapeHtml(value="") { return String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
function renderLeads(leads) {
  $("leadRows").innerHTML = leads.map(lead => `<tr>
    <td><div class="contact-cell"><div class="contact-avatar">${escapeHtml(lead.name[0]?.toUpperCase() || "?")}</div><div>${escapeHtml(lead.name)}<small>${escapeHtml(lead.email)}</small></div></div></td>
    <td>${escapeHtml(lead.company || "—")}</td><td>${escapeHtml(lead.source)}</td>
    <td><select class="status-select pill ${lead.status}" data-status="${lead._id}" aria-label="Change status">${["New","Contacted","Converted"].map(s=>`<option ${s===lead.status?"selected":""}>${s}</option>`).join("")}</select></td>
    <td>${new Date(lead.createdAt).toLocaleDateString()}</td>
    <td><div class="actions"><button class="icon-btn" data-detail="${lead._id}">Details</button><button class="icon-btn" data-edit="${lead._id}">Edit</button><button class="icon-btn" data-delete="${lead._id}">×</button></div></td></tr>`).join("");
  $("emptyState").classList.toggle("hidden", leads.length > 0);
  document.querySelectorAll("[data-status]").forEach(el => el.onchange = async () => { try { await api(`/leads/${el.dataset.status}`, {method:"PUT",body:JSON.stringify({status:el.value})}); toast("Lead status updated."); loadDashboard(); } catch(e){toast(e.message);} });
  document.querySelectorAll("[data-edit]").forEach(el => el.onclick = () => editLead(leads.find(l=>l._id===el.dataset.edit)));
  document.querySelectorAll("[data-delete]").forEach(el => el.onclick = async () => { if(confirm("Delete this lead permanently?")) try { await api(`/leads/${el.dataset.delete}`,{method:"DELETE"}); toast("Lead deleted."); loadDashboard(); } catch(e){toast(e.message);} });
  document.querySelectorAll("[data-detail]").forEach(el => el.onclick = () => openDetails(leads.find(l=>l._id===el.dataset.detail)));
}
function openModal(id) { $(id).classList.remove("hidden"); }
function closeModal(id) { $(id).classList.add("hidden"); }
document.querySelectorAll("[data-close]").forEach(b => b.onclick = () => closeModal(b.dataset.close));
function editLead(lead=null) {
  $("leadForm").reset(); $("leadId").value = lead?._id || ""; $("modalTitle").textContent = lead ? "Edit lead" : "Add a lead";
  if(lead){ $("leadName").value=lead.name; $("leadEmail").value=lead.email; $("leadPhone").value=lead.phone||""; $("leadCompany").value=lead.company||""; $("leadSource").value=lead.source||"Website"; $("leadStatus").value=lead.status; }
  openModal("leadModal");
}
$("addLeadTop").onclick = $("emptyAdd").onclick = () => editLead();
$("leadForm").onsubmit = async e => {
  e.preventDefault();
  const id=$("leadId").value, body={name:$("leadName").value,email:$("leadEmail").value,phone:$("leadPhone").value,company:$("leadCompany").value,source:$("leadSource").value,status:$("leadStatus").value};
  try { await api(id?`/leads/${id}`:"/leads",{method:id?"PUT":"POST",body:JSON.stringify(body)}); closeModal("leadModal"); toast(id?"Lead updated.":"Lead added."); loadDashboard(); } catch(err){toast(err.message);}
};
$("searchInput").addEventListener("input", debounce(loadDashboard,300)); $("statusFilter").onchange=loadDashboard;
function debounce(fn,wait){let t;return()=>{clearTimeout(t);t=setTimeout(fn,wait);};}
function openDetails(lead) {
  currentLead=lead; $("detailName").textContent=lead.name; $("detailEmail").textContent=lead.email;
  renderActivity(lead); openModal("detailModal");
}
function renderActivity(lead) {
  $("notesList").innerHTML = (lead.notes||[]).slice().reverse().map(n=>`<div class="activity-item">${escapeHtml(n.text)}<small>${new Date(n.createdAt).toLocaleString()}</small></div>`).join("") || '<p class="muted">No notes yet.</p>';
  $("followList").innerHTML = (lead.followUps||[]).map(f=>`<div class="activity-item"><label><input type="checkbox" data-follow="${f._id}" ${f.completed?"checked":""}> <span>${escapeHtml(f.text)}</span></label><small>Due ${new Date(f.dueDate).toLocaleDateString()}</small></div>`).join("") || '<p class="muted">No follow-ups scheduled.</p>';
  document.querySelectorAll("[data-follow]").forEach(cb=>cb.onchange=async()=>{try{const updated=await api(`/leads/${lead._id}/followups/${cb.dataset.follow}`,{method:"PATCH",body:JSON.stringify({completed:cb.checked})});currentLead=updated;renderActivity(updated);}catch(e){toast(e.message);}});
}
$("noteForm").onsubmit=async e=>{e.preventDefault();try{currentLead=await api(`/leads/${currentLead._id}/notes`,{method:"POST",body:JSON.stringify({text:$("noteText").value})});$("noteText").value="";renderActivity(currentLead);toast("Note added.");}catch(err){toast(err.message);}};
$("followForm").onsubmit=async e=>{e.preventDefault();try{currentLead=await api(`/leads/${currentLead._id}/followups`,{method:"POST",body:JSON.stringify({text:$("followText").value,dueDate:$("followDate").value})});$("followText").value="";$("followDate").value="";renderActivity(currentLead);toast("Follow-up scheduled.");}catch(err){toast(err.message);}};
if(token) { const payload=JSON.parse(atob(token.split(".")[1])); showApp({name:payload.name}); }
