function lireDemandes() {
  return JSON.parse(localStorage.getItem("demandes")) || [];
}

function lireObjets() {
  return JSON.parse(localStorage.getItem("objets")) || [];
}

function voirDemandes() {
  const demandes = lireDemandes();
  const objets = lireObjets();

  const actives = demandes.filter(d => !d.ferme);
  document.getElementById("demandes").innerHTML = actives.map(d => {
    const obj = objets.find(o => o.id === d.objetId || o.titre === d.objet);
    const detailSecret = obj ? obj.secret : "Non renseigné";
    return `
      <div class="item">
        <div><strong>${d.id}</strong> — Objet : <strong>${d.objet}</strong> <span class="badge">${d.statut}</span></div>
        <div>Détails non publiés à vérifier : <em>${detailSecret}</em></div>
        <br>
        <label>
          <input type="checkbox" ${d.verifie ? "checked" : ""} onchange="cocher('${d.id}', this.checked)">
          Détails vérifiés avec le propriétaire
        </label>
        <div class="row">
          <input id="agent-${d.id}" placeholder="Nom / matricule agent de dépôt" value="${d.agentNom || ""}">
        </div>
        <button class="success" onclick="valider('${d.id}')">Valider la remise & Archiver</button>
      </div>
    `;
  }).join("") || "<p>Aucune demande en attente de validation.</p>";

  const fermees = demandes.filter(d => d.ferme);
  document.getElementById("archives").innerHTML = fermees.map(d => `
    <div class="item">
      <span class="badge">ARCHIVÉ</span>
      <strong>${d.id}</strong> — ${d.objet} | Remis le ${d.dateRemise || "aujourd'hui"} (Agent : ${d.agentNom || "Agent"})
    </div>
  `).join("") || "<p>Aucun dossier archivé.</p>";
}

function cocher(id, etat) {
  const demandes = lireDemandes().map(d => d.id === id ? { ...d, verifie: etat } : d);
  localStorage.setItem("demandes", JSON.stringify(demandes));
}

function valider(id) {
  const demandes = lireDemandes();
  const d = demandes.find(x => x.id === id);
  if (!d) return;

  // Règle de gestion : validation interdite sans vérification préalable des détails cachés
  if (!d.verifie) {
    alert("Validation refusée : cochez d'abord « Détails vérifiés avec le propriétaire ».");
    return;
  }

  const agentInput = document.getElementById("agent-" + id);
  d.agentNom = (agentInput && agentInput.value.trim()) || "Agent point de dépôt";
  d.dateRemise = new Date().toISOString().slice(0, 10);
  d.statut = "Remis et archivé";
  d.ferme = true;
  localStorage.setItem("demandes", JSON.stringify(demandes));

  const objets = lireObjets().map(o =>
    (o.id === d.objetId || o.titre === d.objet) ? { ...o, etat: "Restitué", archive: true } : o
  );
  localStorage.setItem("objets", JSON.stringify(objets));

  voirDemandes();
}

function resetDemo() {
  localStorage.clear();
  voirDemandes();
  alert("Données de démonstration réinitialisées.");
}

voirDemandes();