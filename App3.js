function lireDemandes() {
  return JSON.parse(localStorage.getItem("demandes")) || [];
}

function lireObjets() {
  return JSON.parse(localStorage.getItem("objets")) || [];
}

function lireMessages() {
  return JSON.parse(localStorage.getItem("messages")) || [];
}

function voirDemandes() {
  const demandes = lireDemandes();
  const objets = lireObjets();
  const messages = lireMessages();

  if (typeof afficherBandeauTour === "function") {
    afficherBandeauTour("tourActuel", "admin");
  }

  const actives = demandes.filter(d => !d.ferme);
  document.getElementById("demandes").innerHTML = actives.map(d => {
    const objTrouve = objets.find(o => o.id === d.objetId || o.titre === d.objet);
    const objPerdu = d.perduId ? objets.find(o => o.id === d.perduId) : null;
    const detailSecret = objTrouve ? objTrouve.secret : "Non renseigné";
    const msgsDossier = messages.filter(m => m.demandeId === d.id);
    const tour = typeof calculerTourDemande === "function"
      ? calculerTourDemande(d, messages)
      : { badge: d.statut, message: "", dernier: null };

    const contacts = [];
    if (objTrouve && objTrouve.contactPrive) {
      contacts.push(`Trouveur/Dépôt : ${echapperHtml(objTrouve.contactPrive)}`);
    }
    if (objPerdu && objPerdu.contactPrive) {
      contacts.push(`Propriétaire : ${echapperHtml(objPerdu.contactPrive)}`);
    }
    const blocContacts = contacts.length
      ? `<div>Contacts privés : <em>${contacts.join(" | ")}</em></div>`
      : "";

    const historiqueMsgs = msgsDossier.length
      ? `<div class="msg-quote"><strong>Échange privé (${msgsDossier.length}) :</strong><br>${msgsDossier.map(m =>
          `${echapperHtml(m.auteur)} <small>(${echapperHtml(m.heure)})</small> : « ${echapperHtml(m.texte)} »`
        ).join("<br>")}</div>`
      : `<div class="msg-quote">Aucun message privé enregistré pour le moment.</div>`;

    return `
      <div class="item">
        <div>
          <strong>${echapperHtml(d.id)}</strong> — Objet : <strong>${echapperHtml(d.objet)}</strong>
          <span class="badge">${echapperHtml(d.statut)}</span>
          <span class="badge">${echapperHtml(tour.badge)}</span>
        </div>
        <div>Dossiers liés : ${echapperHtml(d.objetId)}${d.perduId ? ` ↔ ${echapperHtml(d.perduId)}` : ""}</div>
        <div>Détails non publiés à vérifier : <em>${echapperHtml(detailSecret)}</em></div>
        ${blocContacts}
        ${historiqueMsgs}
        <div style="margin-top:6px; font-size:0.86rem; color:#334155;">${echapperHtml(tour.message)}</div>
        <br>
        <label>
          <input type="checkbox" ${d.verifie ? "checked" : ""} onchange="cocher('${d.id}', this.checked)">
          Détails vérifiés avec le propriétaire
        </label>
        <div class="row">
          <input id="agent-${d.id}" placeholder="Nom / matricule agent de dépôt" value="${echapperHtml(d.agentNom || "")}">
        </div>
        <button class="success" onclick="valider('${d.id}')">Valider la remise &amp; Archiver</button>
      </div>
    `;
  }).join("") || "<p>Aucune demande en attente de validation.</p>";

  const fermees = demandes.filter(d => d.ferme);
  document.getElementById("archives").innerHTML = fermees.map(d => `
    <div class="item">
      <span class="badge">ARCHIVÉ</span>
      <strong>${echapperHtml(d.id)}</strong> — ${echapperHtml(d.objet)} | Remis le ${echapperHtml(d.dateRemise || "aujourd'hui")} (Agent : ${echapperHtml(d.agentNom || "Agent")})
    </div>
  `).join("") || "<p>Aucun dossier archivé.</p>";
}

function cocher(id, etat) {
  const demandes = lireDemandes().map(d =>
    d.id === id
      ? { ...d, verifie: etat, statut: etat ? "Vérifié — prêt pour remise" : "Vérification en cours" }
      : d
  );
  localStorage.setItem("demandes", JSON.stringify(demandes));
  voirDemandes();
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
    (o.id === d.objetId || (d.perduId && o.id === d.perduId) || o.titre === d.objet)
      ? { ...o, etat: "Restitué", archive: true }
      : o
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

if (typeof ecouterSynchronisationStorage === "function") {
  ecouterSynchronisationStorage(voirDemandes);
}