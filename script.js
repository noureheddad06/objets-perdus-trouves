function lireObjets() {
  return JSON.parse(localStorage.getItem("objets")) || [];
}

function sauverObjets(liste) {
  localStorage.setItem("objets", JSON.stringify(liste));
}

function ajouterObjet() {
  const titre = document.getElementById("titre").value.trim();
  const lieu = document.getElementById("lieu").value.trim();
  const secret = document.getElementById("secret").value.trim();

  if (!titre || !lieu || !secret) {
    alert("Veuillez renseigner au minimum l'objet, le lieu et un détail de vérification.");
    return;
  }

  const objets = lireObjets();
  const nouveau = {
    id: "OBJ-" + Date.now().toString().slice(-4),
    type: document.getElementById("type").value,
    categorie: document.getElementById("categorie").value,
    date: document.getElementById("date").value || new Date().toISOString().slice(0, 10),
    lieu,
    titre,
    description: document.getElementById("description").value.trim() || "Aucune description complémentaire.",
    secret,
    contactPrive: document.getElementById("contactPrive").value.trim(),
    etat: "Ouvert",
    archive: false
  };
  objets.push(nouveau);

  sauverObjets(objets);
  document.getElementById("titre").value = "";
  document.getElementById("lieu").value = "";
  document.getElementById("description").value = "";
  document.getElementById("secret").value = "";
  document.getElementById("contactPrive").value = "";

  const feedback = document.getElementById("declarationFeedback");
  if (feedback) {
    const labelType = nouveau.type === "trouve" ? "Objet trouvé" : "Avis de perte";
    const matches = typeof calculerCorrespondances === "function" ? calculerCorrespondances(objets) : [];
    const matchTrouve = matches.some(m => m.t.id === nouveau.id || m.p.id === nouveau.id);
    let suiteMsg = "";

    if (matchTrouve) {
      suiteMsg = nouveau.type === "trouve"
        ? `Une correspondance existe déjà ! En attente du Perdant dans <a href="restitution.html" class="item-link">Correspondances &amp; Échange →</a>`
        : `Une correspondance existe ! C'est votre tour : ouvrez <a href="restitution.html" class="item-link">Déposer une demande de restitution →</a>`;
    } else {
      suiteMsg = nouveau.type === "trouve"
        ? `En attente du Perdant : votre déclaration est visible pour qu'un propriétaire puisse l'identifier ou déclarer sa perte.`
        : `En attente d'un Trouveur : vous serez informé dès qu'un objet trouvé correspondant sera déclaré.`;
    }

    feedback.innerHTML = `
      <div class="alerte-secu" style="margin-top: 14px; margin-bottom: 0;">
        <strong>${labelType} enregistré (${echapperHtml(nouveau.id)})</strong> — ${echapperHtml(nouveau.titre)}.<br>
        ${suiteMsg}
      </div>
    `;
  }
  if (typeof afficherBandeauTour === "function") {
    afficherBandeauTour("tourActuel", "index");
  }
  afficherObjets();
}

function afficherObjets() {
  const mot = document.getElementById("recherche").value.trim().toLowerCase();
  const filtreType = document.getElementById("filtreType").value;
  const filtreCat = document.getElementById("filtreCategorie").value;

  const objets = lireObjets().filter(o => {
    if (o.archive) return false;
    const texte = `${o.titre} ${o.lieu} ${o.description}`.toLowerCase();
    const okMot = !mot || texte.includes(mot);
    const okType = !filtreType || o.type === filtreType;
    const okCat = !filtreCat || o.categorie === filtreCat;
    return okMot && okType && okCat;
  });

  const vue = typeof obtenirVue === "function" ? obtenirVue() : "finder";

  // Règle de gestion : jamais de secret, contactPrive ou photo de pièce d'identité en public
  document.getElementById("liste").innerHTML = objets.map(o => {
    let actionHtml = "";
    if (vue === "loser" && o.type === "trouve") {
      actionHtml = `<div class="item-actions"><a class="item-link" href="restitution.html">C'est mon objet ? Vérifier &amp; réclamer →</a></div>`;
    } else if (vue === "finder" && o.type === "perdu") {
      actionHtml = `<div class="item-actions"><a class="item-link" href="restitution.html">Comparer dans Correspondances →</a></div>`;
    }
    return `
      <div class="item">
        <span class="badge">${o.type === "perdu" ? "PERDU" : "TROUVÉ"}</span>
        <span class="badge">${echapperHtml(o.id)}</span>
        <span class="badge">${echapperHtml(o.categorie)}</span>
        <span class="badge">${echapperHtml(o.etat || "Ouvert")}</span>
        <div><strong>${echapperHtml(o.titre)}</strong> — ${echapperHtml(o.lieu)} (${echapperHtml(o.date)})</div>
        <div>${echapperHtml(o.description)}</div>
        ${actionHtml}
      </div>
    `;
  }).join("") || "<p>Aucune annonce active correspondante.</p>";
}

function appliquerVueIndex(vue) {
  const estTrouveur = vue === "finder";
  const banner = document.getElementById("vueBanner");
  const titreDecl = document.getElementById("titreDeclaration");
  const titreCat = document.getElementById("titreCatalogue");
  const selectType = document.getElementById("type");
  const filtreType = document.getElementById("filtreType");
  const secretInput = document.getElementById("secret");
  const contactInput = document.getElementById("contactPrive");
  const btnDeclarer = document.getElementById("btnDeclarer");

  if (banner) {
    banner.innerHTML = estTrouveur
      ? `<span class="vue-pill">Vue Trouveur</span><span class="vue-banner-text">1. Déclarez l'objet trouvé avec un détail caché → 2. Comparez aux avis de perte → 3. Vérifiez le propriétaire en échange privé.</span>`
      : `<span class="vue-pill">Vue Perdant (Propriétaire)</span><span class="vue-banner-text">1. Consultez les objets trouvés → 2. Publiez un avis de perte si besoin → 3. Réclamez et prouvez que l'objet est à vous.</span>`;
  }

  if (selectType) {
    selectType.value = estTrouveur ? "trouve" : "perdu";
    selectType.disabled = true;
  }

  if (titreDecl) {
    titreDecl.textContent = estTrouveur
      ? "Déclarer un objet trouvé (Vue Trouveur)"
      : "Déclarer un objet perdu (Vue Perdant)";
  }

  if (secretInput) {
    secretInput.placeholder = estTrouveur
      ? "Détail caché pour vérifier le propriétaire (ex: contenu, gravure)"
      : "Détail secret que vous seul connaissez (ex: gravure, contenu)";
  }

  if (contactInput) {
    contactInput.placeholder = estTrouveur
      ? "Votre contact privé ou point de dépôt (non publié)"
      : "Vos coordonnées privées pour être recontacté (non publiées)";
  }

  if (btnDeclarer) {
    btnDeclarer.textContent = estTrouveur ? "Publier l'objet trouvé" : "Publier l'avis de perte";
    btnDeclarer.classList.toggle("success", estTrouveur);
  }

  if (titreCat) {
    titreCat.textContent = estTrouveur
      ? "Avis de perte signalés (Correspondances potentielles)"
      : "Objets trouvés disponibles à réclamer";
  }

  if (filtreType) {
    filtreType.value = estTrouveur ? "perdu" : "trouve";
  }

  const feedback = document.getElementById("declarationFeedback");
  if (feedback) feedback.innerHTML = "";

  if (typeof afficherBandeauTour === "function") {
    afficherBandeauTour("tourActuel", "index");
  }
  afficherObjets();
}

if (typeof initialiserSwitchVue === "function") {
  initialiserSwitchVue(appliquerVueIndex);
} else {
  afficherObjets();
}

if (typeof ecouterSynchronisationStorage === "function") {
  ecouterSynchronisationStorage(() => {
    afficherBandeauTour("tourActuel", "index");
    afficherObjets();
  });
}