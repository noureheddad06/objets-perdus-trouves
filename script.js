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
  objets.push({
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
  });

  sauverObjets(objets);
  document.getElementById("titre").value = "";
  document.getElementById("lieu").value = "";
  document.getElementById("description").value = "";
  document.getElementById("secret").value = "";
  document.getElementById("contactPrive").value = "";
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

  // Règle de gestion : jamais de secret, contactPrive ou photo de pièce d'identité en public
  document.getElementById("liste").innerHTML = objets.map(o => `
    <div class="item">
      <span class="badge">${o.type === "perdu" ? "PERDU" : "TROUVÉ"}</span>
      <span class="badge">${o.categorie}</span>
      <span class="badge">${o.etat || "Ouvert"}</span>
      <div><strong>${o.titre}</strong> — ${o.lieu} (${o.date})</div>
      <div>${o.description}</div>
    </div>
  `).join("") || "<p>Aucune annonce active correspondante.</p>";
}

afficherObjets();