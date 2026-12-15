function lireObjets() {
  return JSON.parse(localStorage.getItem("objets")) || [];
}

function lireDemandes() {
  return JSON.parse(localStorage.getItem("demandes")) || [];
}

function sauverDemandes(d) {
  localStorage.setItem("demandes", JSON.stringify(d));
}

function voirMatches() {
  const objets = lireObjets().filter(o => !o.archive);
  const perdus = objets.filter(o => o.type === "perdu");
  const trouves = objets.filter(o => o.type === "trouve");

  const propositions = [];
  for (const p of perdus) {
    for (const t of trouves) {
      let score = 0;
      if (p.categorie === t.categorie) score += 1;
      if (p.lieu.trim().toLowerCase() === t.lieu.trim().toLowerCase()) score += 2;
      if (p.titre.trim().toLowerCase() === t.titre.trim().toLowerCase()) score += 2;
      if (score >= 2) {
        propositions.push({ p, t, score });
      }
    }
  }

  document.getElementById("matches").innerHTML = propositions.map(m => `
    <div class="item">
      <span class="badge">Score ${m.score}/5</span>
      <strong>${m.p.titre}</strong> (${m.p.id}) ↔ <strong>${m.t.titre}</strong> (${m.t.id})
      <div>Lieu : ${m.t.lieu} | Catégorie : ${m.t.categorie}</div>
      <br>
      <button onclick="demander('${m.t.id}', '${m.t.titre}')">Déposer une demande de restitution</button>
    </div>
  `).join("") || "<p>Aucune correspondance proposée pour l'instant.</p>";
}

function demander(objetId, titreObjet) {
  const demandes = lireDemandes();
  const nouvelle = {
    id: "DEM-" + Date.now().toString().slice(-4),
    objetId,
    objet: titreObjet,
    statut: "Vérification en cours",
    verifie: false,
    ferme: false,
    agentNom: "",
    dateRemise: ""
  };
  demandes.push(nouvelle);
  sauverDemandes(demandes);

  const objets = lireObjets().map(o => o.id === objetId ? { ...o, etat: "Vérification en cours" } : o);
  localStorage.setItem("objets", JSON.stringify(objets));

  chargerSelectDemandes();
  alert("Demande créée (" + nouvelle.id + "). Passez par l'échange privé avant validation.");
}

function chargerSelectDemandes() {
  const select = document.getElementById("selectDemande");
  const actives = lireDemandes().filter(d => !d.ferme);
  select.innerHTML = actives.map(d =>
    `<option value="${d.id}">${d.id} — ${d.objet} (${d.statut})</option>`
  ).join("") || `<option value="">Aucune demande active</option>`;
  voirMsgs();
}

function envoyerMsg() {
  const demandeId = document.getElementById("selectDemande").value;
  const texte = document.getElementById("msg").value.trim();
  const auteur = document.getElementById("expediteur").value;
  if (!demandeId || !texte) return;

  const msgs = JSON.parse(localStorage.getItem("messages")) || [];
  msgs.push({ demandeId, auteur, texte, heure: new Date().toLocaleTimeString() });
  localStorage.setItem("messages", JSON.stringify(msgs));
  document.getElementById("msg").value = "";
  voirMsgs();
}

function voirMsgs() {
  const demandeId = document.getElementById("selectDemande").value;
  const msgs = (JSON.parse(localStorage.getItem("messages")) || []).filter(m => m.demandeId === demandeId);
  document.getElementById("msgs").innerHTML = msgs.map(m =>
    `<div class="item"><strong>${m.auteur}</strong> <small>(${m.heure})</small> : ${m.texte}</div>`
  ).join("") || "<p>Aucun message dans cet échange privé.</p>";
}

voirMatches();
chargerSelectDemandes();
