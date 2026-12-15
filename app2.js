function lireObjets() {
  return JSON.parse(localStorage.getItem("objets")) || [];
}

function lireDemandes() {
  return JSON.parse(localStorage.getItem("demandes")) || [];
}

function sauverDemandes(d) {
  localStorage.setItem("demandes", JSON.stringify(d));
}

function lireMessages() {
  return JSON.parse(localStorage.getItem("messages")) || [];
}

function voirMatches() {
  const objets = lireObjets();
  const propositions = calculerCorrespondances(objets);
  const demandesActives = lireDemandes().filter(d => !d.ferme);
  const messages = lireMessages();
  const vue = typeof obtenirVue === "function" ? obtenirVue() : "finder";

  document.getElementById("matches").innerHTML = propositions.map(m => {
    const safeTitre = m.t.titre.replace(/'/g, "\\'");
    const safePerduTitre = m.p.titre.replace(/'/g, "\\'");
    const demandeActive = demandesActives.find(
      d => d.objetId === m.t.id && (!d.perduId || d.perduId === m.p.id)
    );

    if (demandeActive) {
      const tour = calculerTourDemande(demandeActive, messages);
      const aMoi = (tour.acteur === vue);
      return `
        <div class="item">
          <span class="badge">Score ${m.score}/5</span>
          <span class="badge">${echapperHtml(demandeActive.id)}</span>
          <span class="badge">${echapperHtml(tour.badge)}</span>
          <div><strong>${echapperHtml(m.p.titre)}</strong> (${echapperHtml(m.p.id)}) ↔ <strong>${echapperHtml(m.t.titre)}</strong> (${echapperHtml(m.t.id)})</div>
          <div>Lieu : ${echapperHtml(m.t.lieu)} | Catégorie : ${echapperHtml(m.t.categorie)}</div>
          <div style="margin-top:6px; font-size:0.88rem; color:#334155;">
            ${aMoi ? "<strong>À votre tour :</strong> " : ""}${echapperHtml(tour.message)}
          </div>
          <br>
          <button class="secondary" onclick="ouvrirEchange('${demandeActive.id}')">Ouvrir l'échange privé (${echapperHtml(demandeActive.id)}) ↓</button>
        </div>
      `;
    }

    const labelBtn = vue === "loser"
      ? "C'est mon objet — Déposer une demande de restitution"
      : "Ouvrir un dossier de restitution (guichet)";
    const indic = vue === "loser"
      ? "C'est votre tour : cliquez ci-dessous pour réclamer cet objet et démarrer la vérification privée."
      : "En attente du Perdant : le propriétaire doit déposer sa demande de restitution pour démarrer la vérification.";

    return `
      <div class="item">
        <span class="badge">Score ${m.score}/5</span>
        <span class="badge">${vue === "loser" ? "À votre tour (Perdant)" : "En attente du Perdant"}</span>
        <div><strong>${echapperHtml(m.p.titre)}</strong> (${echapperHtml(m.p.id)}) ↔ <strong>${echapperHtml(m.t.titre)}</strong> (${echapperHtml(m.t.id)})</div>
        <div>Lieu : ${echapperHtml(m.t.lieu)} | Catégorie : ${echapperHtml(m.t.categorie)}</div>
        <div style="margin-top:6px; font-size:0.88rem; color:#334155;">${indic}</div>
        <br>
        <button class="${vue === "finder" ? "secondary" : ""}" onclick="demander('${m.t.id}', '${safeTitre}', '${m.p.id}', '${safePerduTitre}')">${labelBtn}</button>
      </div>
    `;
  }).join("") || "<p>Aucune correspondance proposée pour l'instant.</p>";
}

function demander(objetId, titreObjet, perduId, perduTitre) {
  const demandes = lireDemandes();
  const existante = demandes.find(
    d => !d.ferme && d.objetId === objetId && (!d.perduId || !perduId || d.perduId === perduId)
  );
  if (existante) {
    ouvrirEchange(existante.id);
    return;
  }

  const nouvelle = {
    id: "DEM-" + Date.now().toString().slice(-4),
    objetId,
    objet: titreObjet,
    perduId: perduId || "",
    perduTitre: perduTitre || "",
    statut: "Vérification en cours",
    verifie: false,
    ferme: false,
    agentNom: "",
    dateRemise: ""
  };
  demandes.push(nouvelle);
  sauverDemandes(demandes);

  const objets = lireObjets().map(o =>
    (o.id === objetId || (perduId && o.id === perduId))
      ? { ...o, etat: "Vérification en cours" }
      : o
  );
  localStorage.setItem("objets", JSON.stringify(objets));

  chargerSelectDemandes(nouvelle.id);
  voirMatches();
  afficherBandeauTour("tourActuel", "restitution");
  ouvrirEchange(nouvelle.id);
}

function ouvrirEchange(demandeId) {
  const select = document.getElementById("selectDemande");
  if (select) {
    select.value = demandeId;
  }
  voirMsgs();
  const box = document.getElementById("echangeBox");
  if (box) {
    box.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

function chargerSelectDemandes(selectionId) {
  const select = document.getElementById("selectDemande");
  const precedente = selectionId || select.value;
  const actives = lireDemandes().filter(d => !d.ferme);
  select.innerHTML = actives.map(d =>
    `<option value="${d.id}">${echapperHtml(d.id)} — ${echapperHtml(d.objet)} (${echapperHtml(d.statut)})</option>`
  ).join("") || `<option value="">Aucune demande active</option>`;
  if (precedente && actives.some(d => d.id === precedente)) {
    select.value = precedente;
  }
  voirMsgs();
}

function envoyerMsg() {
  const demandeId = document.getElementById("selectDemande").value;
  const texte = document.getElementById("msg").value.trim();
  const auteur = document.getElementById("expediteur").value;
  if (!demandeId || !texte) return;

  const msgs = lireMessages();
  msgs.push({ demandeId, auteur, texte, heure: new Date().toLocaleTimeString() });
  localStorage.setItem("messages", JSON.stringify(msgs));
  document.getElementById("msg").value = "";
  voirMsgs();
  voirMatches();
  afficherBandeauTour("tourActuel", "restitution");
}

function confirmerVerification(demandeId) {
  const demandes = lireDemandes().map(d =>
    d.id === demandeId ? { ...d, verifie: true, statut: "Vérifié — prêt pour remise" } : d
  );
  sauverDemandes(demandes);
  chargerSelectDemandes(demandeId);
  voirMatches();
  afficherBandeauTour("tourActuel", "restitution");
}

function voirMsgs() {
  const demandeId = document.getElementById("selectDemande").value;
  const demande = lireDemandes().find(d => d.id === demandeId);
  const tousMessages = lireMessages();
  const msgs = tousMessages.filter(m => m.demandeId === demandeId);
  const banner = document.getElementById("turnChatBanner");
  const vue = typeof obtenirVue === "function" ? obtenirVue() : "finder";

  if (banner) {
    if (!demande) {
      banner.className = "turn-card turn-inline";
      banner.innerHTML = `
        <div class="turn-title">Aucune demande sélectionnée</div>
        <div class="turn-detail">Déposez d'abord une demande de restitution sur une correspondance ci-dessus pour ouvrir l'échange privé.</div>
      `;
    } else {
      const tour = calculerTourDemande(demande, tousMessages);
      const aMoi = tour.acteur === vue;
      const aReponseDeclarant = msgs.some(m => m.auteur === "Déclarant");
      let conseil = tour.message;

      if (!demande.verifie) {
        if (tour.acteur === "finder" && vue === "loser") {
          conseil = msgs.length === 0
            ? "En attente du Trouveur : il va vous poser une question de vérification, ou vous pouvez déjà envoyer un indice secret prouvant que l'objet est à vous."
            : "Votre réponse a été transmise. En attente de la vérification du Trouveur ou de l'Agent.";
        } else if (tour.acteur === "loser" && vue === "finder") {
          conseil = "Votre question a été transmise. En attente de la réponse du Perdant.";
        } else if (tour.acteur === "finder" && vue === "finder") {
          conseil = msgs.length === 0
            ? "À votre tour : posez une question au Perdant sur le détail caché (sans révéler la réponse)."
            : "À votre tour : le Perdant a répondu. Vérifiez sa réponse avec le détail secret, posez une autre question ou confirmez ci-dessous.";
        } else if (tour.acteur === "loser" && vue === "loser") {
          conseil = "À votre tour : répondez au Trouveur en précisant un détail secret que seul le propriétaire connaît.";
        }
      }

      const objets = lireObjets();
      const objTrouve = objets.find(o => o.id === demande.objetId);
      const objPerdu = demande.perduId ? objets.find(o => o.id === demande.perduId) : null;

      // Rappel confidentiel réservé au Trouveur pour comparer les réponses du Perdant
      const aideSecretTrouveur = (vue === "finder" && objTrouve && objTrouve.secret)
        ? `<div class="msg-quote"><strong>Détail à vérifier (visible uniquement en Vue Trouveur) :</strong> ${echapperHtml(objTrouve.secret)}</div>`
        : "";

      const contactsPrives = [];
      if (demande.verifie) {
        if (objTrouve && objTrouve.contactPrive) {
          contactsPrives.push(`Contact trouveur / dépôt : ${echapperHtml(objTrouve.contactPrive)}`);
        }
        if (objPerdu && objPerdu.contactPrive) {
          contactsPrives.push(`Contact propriétaire : ${echapperHtml(objPerdu.contactPrive)}`);
        }
      }
      const blocContacts = contactsPrives.length
        ? `<div class="msg-quote">${contactsPrives.join(" | ")}</div>`
        : "";

      const btnConfirmer = (vue === "finder" && !demande.verifie && aReponseDeclarant)
        ? `<div class="item-actions"><button class="success" type="button" onclick="confirmerVerification('${demande.id}')">Confirmer les détails (Transmettre à l'Agent) ✓</button></div>`
        : "";

      const lienAdmin = demande.verifie
        ? `<div class="item-actions"><a class="item-link" href="Admin.html">Finaliser la remise sur Agent &amp; Administrateur →</a></div>`
        : "";

      banner.className = `turn-card turn-inline turn-${tour.acteur}${aMoi ? " is-your-turn" : ""}`;
      banner.innerHTML = `
        <div class="turn-header">
          <span class="turn-badge">${echapperHtml(tour.badge)}</span>
          ${aMoi ? '<span class="turn-you">C\'est votre tour</span>' : ""}
        </div>
        <div class="turn-title">${echapperHtml(tour.titre)}</div>
        <div class="turn-detail">${echapperHtml(conseil)}</div>
        ${aideSecretTrouveur}
        ${blocContacts}
        ${btnConfirmer}
        ${lienAdmin}
      `;
    }
  }

  document.getElementById("msgs").innerHTML = msgs.map(m =>
    `<div class="item"><strong>${echapperHtml(m.auteur)}</strong> <small>(${echapperHtml(m.heure)})</small> : ${echapperHtml(m.texte)}</div>`
  ).join("") || "<p>Aucun message dans cet échange privé.</p>";
}

function appliquerVueRestitution(vue) {
  const estTrouveur = vue === "finder";
  const banner = document.getElementById("vueBanner");
  const expediteur = document.getElementById("expediteur");

  if (banner) {
    banner.innerHTML = estTrouveur
      ? `<span class="vue-pill">Vue Trouveur</span><span class="vue-banner-text">Comparez votre objet trouvé aux avis de perte et vérifiez les détails secrets avec le propriétaire via l'échange privé.</span>`
      : `<span class="vue-pill">Vue Perdant (Propriétaire)</span><span class="vue-banner-text">Identifiez votre objet parmi les correspondances, déposez une demande et confirmez les caractéristiques privées.</span>`;
  }

  if (expediteur) {
    expediteur.value = estTrouveur ? "Trouveur" : "Déclarant";
  }

  afficherBandeauTour("tourActuel", "restitution");
  voirMatches();
  voirMsgs();
}

chargerSelectDemandes();
if (typeof initialiserSwitchVue === "function") {
  initialiserSwitchVue(appliquerVueRestitution);
} else {
  voirMatches();
}

if (typeof ecouterSynchronisationStorage === "function") {
  ecouterSynchronisationStorage(() => {
    afficherBandeauTour("tourActuel", "restitution");
    chargerSelectDemandes();
    voirMatches();
  });
}

