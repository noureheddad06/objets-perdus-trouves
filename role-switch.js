const ROLE_VUE_KEY = "roleVue";
let onRoleVueChange = null;

function echapperHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Retourne la vue active ("finder" pour Trouveur, "loser" pour Perdant).
 */
function obtenirVue() {
  const saved = localStorage.getItem(ROLE_VUE_KEY);
  return saved === "loser" ? "loser" : "finder";
}

/**
 * Met à jour l'interface du sélecteur de vue et déclenche le rappel de page.
 */
function definirVue(vue) {
  const cible = vue === "loser" ? "loser" : "finder";
  localStorage.setItem(ROLE_VUE_KEY, cible);
  document.body.dataset.role = cible;

  document.querySelectorAll("[data-role-btn]").forEach(btn => {
    const actif = btn.getAttribute("data-role-btn") === cible;
    btn.classList.toggle("active", actif);
    btn.setAttribute("aria-pressed", String(actif));
  });

  if (typeof onRoleVueChange === "function") {
    onRoleVueChange(cible);
  }
}

/**
 * Bascule entre la vue Trouveur (finder) et la vue Perdant (loser).
 */
function basculerVue() {
  const suivante = obtenirVue() === "finder" ? "loser" : "finder";
  const icon = document.querySelector(".switch-icon-btn svg");
  if (icon) {
    icon.classList.toggle("flipped");
  }
  definirVue(suivante);
}

/**
 * Enregistre le rappel de mise à jour de page et applique la vue mémorisée.
 */
function initialiserSwitchVue(callback) {
  onRoleVueChange = callback;
  definirVue(obtenirVue());
}

/**
 * Détecte les paires perdu/trouvé ayant un score >= 2.
 */
function calculerCorrespondances(objets) {
  const actifs = (objets || []).filter(o => !o.archive);
  const perdus = actifs.filter(o => o.type === "perdu");
  const trouves = actifs.filter(o => o.type === "trouve");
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
  return propositions;
}

/**
 * Détermine à qui est le tour pour une demande donnée selon son état et le dernier message.
 */
function calculerTourDemande(demande, tousMessages) {
  const msgs = (tousMessages || []).filter(m => m.demandeId === demande.id);
  const dernier = msgs.length ? msgs[msgs.length - 1] : null;

  if (demande.ferme) {
    return {
      acteur: "done",
      badge: "Clôturé & archivé",
      titre: "Flux terminé : objet restitué au propriétaire",
      message: "Ce dossier a été validé par l'agent et archivé.",
      dernier
    };
  }

  if (demande.verifie) {
    return {
      acteur: "admin",
      badge: "Tour de l'Agent (Admin)",
      titre: "Détails vérifiés — Remise finale à valider",
      message: "Le propriétaire a été authentifié. L'Agent de dépôt peut remettre l'objet et archiver le dossier sur Agent & Administrateur.",
      dernier
    };
  }

  if (!dernier) {
    return {
      acteur: "finder",
      badge: "Tour du Trouveur / Agent",
      titre: "Vérification à démarrer dans l'échange privé",
      message: "Posez une question au Perdant sur le détail caché (ou le Perdant peut envoyer un premier indice secret).",
      dernier: null
    };
  }

  if (dernier.auteur === "Déclarant") {
    return {
      acteur: "finder",
      badge: "Tour du Trouveur / Agent",
      titre: "Le Perdant a répondu — En attente du Trouveur",
      message: "Le propriétaire a fourni des précisions. En attente de vérification par le Trouveur (ou l'Agent) avec le détail secret.",
      dernier
    };
  }

  return {
    acteur: "loser",
    badge: "Tour du Perdant (Propriétaire)",
    titre: "Question envoyée — En attente du Perdant",
    message: "Une question de vérification a été envoyée. En attente de la réponse du Perdant dans l'échange privé.",
    dernier
  };
}

/**
 * Calcule l'état global du flux et le prochain acteur attendu pour le bandeau indicatif.
 */
function calculerEtatFlux() {
  const objets = JSON.parse(localStorage.getItem("objets")) || [];
  const demandes = JSON.parse(localStorage.getItem("demandes")) || [];
  const messages = JSON.parse(localStorage.getItem("messages")) || [];

  const actifs = objets.filter(o => !o.archive);
  const perdus = actifs.filter(o => o.type === "perdu");
  const trouves = actifs.filter(o => o.type === "trouve");
  const demandesActives = demandes.filter(d => !d.ferme);
  const demandesArchivees = demandes.filter(d => d.ferme);
  const matches = calculerCorrespondances(objets);

  if (demandesActives.length > 0) {
    const principale = demandesActives[demandesActives.length - 1];
    const tour = calculerTourDemande(principale, messages);
    return {
      etape: tour.acteur === "admin" ? 4 : 3,
      acteur: tour.acteur,
      badge: tour.badge,
      titre: `${principale.id} (${principale.objet}) — ${tour.titre}`,
      detail: tour.message,
      lien: tour.acteur === "admin"
        ? { href: "Admin.html", label: "Ouvrir Agent & Administrateur →" }
        : { href: "restitution.html", label: "Ouvrir Correspondances & Échange →" }
    };
  }

  if (matches.length > 0) {
    return {
      etape: 2,
      acteur: "loser",
      badge: "Tour du Perdant (Propriétaire)",
      titre: `${matches.length} correspondance(s) détectée(s) — En attente du Perdant`,
      detail: "Une correspondance est prête. En attente que le Perdant dépose une demande de restitution dans Correspondances & Échange.",
      lien: { href: "restitution.html", label: "Voir les correspondances →" }
    };
  }

  if (trouves.length > 0 && perdus.length === 0) {
    return {
      etape: 1,
      acteur: "loser",
      badge: "En attente du Perdant",
      titre: "Objet trouvé publié — En attente du propriétaire",
      detail: "L'objet trouvé est en ligne. En attente qu'un propriétaire le reconnaisse ou publie un avis de perte correspondant.",
      lien: { href: "index.html", label: "Consulter le catalogue →" }
    };
  }

  if (perdus.length > 0 && trouves.length === 0) {
    return {
      etape: 1,
      acteur: "finder",
      badge: "En attente du Trouveur",
      titre: "Avis de perte publié — En attente d'un objet trouvé",
      detail: "L'avis de perte est en ligne. En attente qu'un trouveur déclare l'objet correspondant.",
      lien: { href: "index.html", label: "Consulter le catalogue →" }
    };
  }

  if (perdus.length > 0 && trouves.length > 0) {
    return {
      etape: 1,
      acteur: "finder",
      badge: "Aucune correspondance détectée",
      titre: "Objets perdus et trouvés publiés sans rapprochement automatique",
      detail: "Vérifiez que la catégorie, le lieu ou le nom de l'objet correspondent entre l'avis de perte et l'objet trouvé.",
      lien: { href: "index.html", label: "Vérifier les annonces →" }
    };
  }

  if (demandesArchivees.length > 0) {
    return {
      etape: 4,
      acteur: "done",
      badge: "Flux terminé",
      titre: `${demandesArchivees.length} restitution(s) clôturée(s) et archivée(s)`,
      detail: "Le cycle complet est terminé. Vous pouvez déclarer un nouvel objet ou réinitialiser la démo côté Admin.",
      lien: { href: "Admin.html", label: "Voir les archives →" }
    };
  }

  return {
    etape: 1,
    acteur: "finder",
    badge: "En attente d'une déclaration",
    titre: "Aucune déclaration active pour le moment",
    detail: "Un Trouveur peut déclarer un objet trouvé, ou un Perdant peut signaler un objet perdu.",
    lien: null
  };
}

/**
 * Rend le bandeau global d'indication de tour dans un conteneur donné.
 */
function afficherBandeauTour(containerId, pageActuelle) {
  const el = document.getElementById(containerId);
  if (!el) return;

  const etat = calculerEtatFlux();
  const vue = obtenirVue();
  let cEstVotreTour = false;
  if (pageActuelle === "admin") {
    cEstVotreTour = etat.acteur === "admin";
  } else if (etat.acteur === "finder" || etat.acteur === "loser") {
    cEstVotreTour = etat.acteur === vue;
  }

  const afficheLien = etat.lien && !(
    (pageActuelle === "index" && etat.lien.href === "index.html") ||
    (pageActuelle === "restitution" && etat.lien.href === "restitution.html") ||
    (pageActuelle === "admin" && etat.lien.href === "Admin.html")
  );

  el.className = `turn-card turn-${etat.acteur}${cEstVotreTour ? " is-your-turn" : ""}`;
  el.innerHTML = `
    <div class="turn-header">
      <span class="turn-badge">${echapperHtml(etat.badge)}</span>
      ${cEstVotreTour ? '<span class="turn-you">C\'est votre tour sur cette vue</span>' : ""}
    </div>
    <div class="turn-title">${echapperHtml(etat.titre)}</div>
    <div class="turn-detail">${echapperHtml(etat.detail)}</div>
    ${afficheLien ? `<div class="item-actions"><a class="item-link" href="${etat.lien.href}">${echapperHtml(etat.lien.label)}</a></div>` : ""}
  `;
}

/**
 * Synchronise automatiquement l'interface lorsqu'un autre onglet/profil modifie localStorage.
 */
function ecouterSynchronisationStorage(onSync) {
  window.addEventListener("storage", event => {
    const clesDonnees = ["objets", "demandes", "messages"];
    if (event.key === null || clesDonnees.includes(event.key)) {
      if (typeof onSync === "function") {
        onSync();
      }
    }
  });
}
