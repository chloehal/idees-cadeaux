const filtres = document.querySelector("#filtres");
const liste = document.querySelector("#liste");
const vide = document.querySelector("#vide");
const adresse = document.querySelector("#adresse");
const partage = document.querySelector("#partage");

const etatReservations = document.querySelector("#etat-reservations");
const modePartage = Boolean(reservations.url && reservations.clePublique);
const cleLocale = `cadeaux-reservations:${location.pathname}`;
let reserves = null;
let enCours = false;

document.querySelector("#mode-local").hidden = modePartage;

function lireMesReservations() {
  return JSON.parse(localStorage.getItem(cleLocale) || "{}");
}

async function appelerReservation(nom, parametres = {}) {
  const reponse = await fetch(`${reservations.url.replace(/\/$/, "")}/rest/v1/rpc/${nom}`, {
    method: "POST",
    headers: { apikey: reservations.clePublique, "Content-Type": "application/json" },
    body: JSON.stringify(parametres)
  });
  if (!reponse.ok) throw new Error("Service indisponible");
  return reponse.json();
}

async function actualiserReservations() {
  reserves = new Set(modePartage
    ? await appelerReservation("cadeaux_reserves")
    : Object.keys(lireMesReservations()));
}

async function reserverCadeau(id) {
  if (enCours) return;
  enCours = true;
  afficher();
  try {
    const mesReservations = lireMesReservations();
    const jeton = mesReservations[id] || crypto.randomUUID();
    const confirme = modePartage
      ? await appelerReservation("reserver_cadeau", { p_cadeau: id, p_jeton: jeton })
      : true;
    if (confirme) {
      mesReservations[id] = jeton;
      localStorage.setItem(cleLocale, JSON.stringify(mesReservations));
    }
    reserves.add(id);
    etatReservations.textContent = confirme
      ? "C’est noté : les autres verront que quelqu’un s’occupe de ce cadeau."
      : "Quelqu’un vient déjà de s’occuper de ce cadeau.";
  } catch {
    etatReservations.textContent = "Impossible de confirmer la réservation. Réessaie dans un instant.";
  } finally {
    enCours = false;
    afficher();
  }
}

async function annulerCadeau(id) {
  if (enCours) return;
  enCours = true;
  afficher();
  try {
    const mesReservations = lireMesReservations();
    const jeton = mesReservations[id];
    if (modePartage && jeton) {
      await appelerReservation("annuler_cadeau", { p_cadeau: id, p_jeton: jeton });
    }
    delete mesReservations[id];
    localStorage.setItem(cleLocale, JSON.stringify(mesReservations));
    reserves.delete(id);
    etatReservations.textContent = "C’est annulé : le cadeau est de nouveau disponible.";
  } catch {
    etatReservations.textContent = "Impossible d’annuler pour le moment. Réessaie dans un instant.";
  } finally {
    enCours = false;
    afficher();
  }
}

const categories = [...new Set(cadeaux.map(cadeau => cadeau.categorie).filter(Boolean))];
let categorieActive = "";

function creerFiltres() {
  const boutons = [["", "Tout", cadeaux.length], ...categories.map(categorie => [
    categorie,
    categorie,
    cadeaux.filter(cadeau => cadeau.categorie === categorie).length
  ])].map(([valeur, libelle, nombre]) => {
    const bouton = document.createElement("button");
    bouton.type = "button";
    bouton.setAttribute("aria-pressed", String(valeur === categorieActive));
    const compte = document.createElement("span");
    compte.textContent = nombre;
    bouton.append(libelle, " ", compte);
    bouton.addEventListener("click", () => {
      categorieActive = valeur;
      creerFiltres();
      afficher();
    });
    return bouton;
  });
  filtres.replaceChildren(...boutons);
}

function creerImage(sources, alt, index, quandAbsente) {
  const image = document.createElement("img");
  image.alt = alt;
  image.loading = index < 8 ? "eager" : "lazy";
  image.decoding = "async";
  image.referrerPolicy = "no-referrer";
  const restantes = [...sources];
  function suivante() {
    const source = restantes.shift();
    if (!source) {
      image.remove();
      quandAbsente?.();
      return;
    }
    image.src = source;
  }
  image.addEventListener("error", suivante);
  suivante();
  return image;
}

function creerVisuel(cadeau, index) {
  const lienValide = typeof cadeau.lien === "string" && /^https?:\/\//i.test(cadeau.lien);
  const visuel = document.createElement(lienValide ? "a" : "div");
  if (lienValide) {
    visuel.href = cadeau.lien;
    visuel.tabIndex = -1;
    visuel.setAttribute("aria-hidden", "true");
  }
  const estLivre = Boolean(cadeau.auteur);
  visuel.className = "visuel";
  visuel.classList.add(estLivre ? "visuel-livre" : cadeau.cadrage === "produit" ? "visuel-produit" : "visuel-photo");

  const remplacement = document.createElement("span");
  remplacement.className = "remplacement";
  remplacement.setAttribute("aria-hidden", "true");
  const titre = document.createElement("strong");
  titre.textContent = cadeau.nom;
  remplacement.append(titre);
  if (estLivre) {
    const auteur = document.createElement("small");
    auteur.textContent = cadeau.auteur;
    remplacement.append(auteur);
  }
  visuel.append(remplacement);

  const sources = [cadeau.moodboard, cadeau.image, ...(cadeau.imagesAlternatives || [])].filter(Boolean);
  const sansImage = () => {
    if (estLivre) {
      visuel.classList.add("visuel-livre-generique");
      visuel.prepend(creerImage(["images/livre-sans-couverture.jpg"], "", index));
    } else {
      visuel.classList.add("visuel-vide");
    }
  };
  if (sources.length) {
    const alt = cadeau.moodboard ? `Moodboard pour « ${cadeau.nom} »` : "";
    visuel.prepend(creerImage(sources, alt, index, sansImage));
  } else {
    sansImage();
  }
  return visuel;
}

function creerCarte(cadeau, index) {
  const carte = document.createElement("li");
  carte.className = "carte";
  const reserve = reserves?.has(cadeau.id);
  if (reserve) carte.classList.add("reserve");

  const visuel = creerVisuel(cadeau, index);
  if (reserve) {
    const pastille = document.createElement("span");
    pastille.className = "pastille";
    pastille.textContent = "Quelqu’un s’en occupe";
    visuel.append(pastille);
  }
  carte.append(visuel);

  const infos = document.createElement("div");
  infos.className = "infos";
  if (!cadeau.auteur && cadeau.categorie) {
    const categorie = document.createElement("p");
    categorie.className = "categorie";
    categorie.textContent = cadeau.categorie;
    infos.append(categorie);
  }
  const nom = document.createElement("h3");
  nom.textContent = cadeau.nom;
  infos.append(nom);
  if (cadeau.auteur) {
    const auteur = document.createElement("p");
    auteur.className = "auteur";
    auteur.textContent = cadeau.auteur;
    infos.append(auteur);
  }
  if (cadeau.note) {
    const note = document.createElement("p");
    note.className = "note";
    note.textContent = cadeau.note;
    infos.append(note);
  }
  if (cadeau.prix) {
    const prix = document.createElement("p");
    prix.className = "prix";
    prix.textContent = cadeau.prix;
    infos.append(prix);
  }
  const liens = document.createElement("p");
  liens.className = "liens";
  if (typeof cadeau.lien === "string" && /^https?:\/\//i.test(cadeau.lien)) {
    const lien = document.createElement("a");
    lien.href = cadeau.lien;
    lien.textContent = "Voir le cadeau";
    lien.setAttribute("aria-label", `Voir le cadeau « ${cadeau.nom} »`);
    liens.append(lien);
  }
  if (cadeau.moodboard) {
    const lienMoodboard = document.createElement("a");
    lienMoodboard.href = cadeau.moodboard;
    lienMoodboard.textContent = "Voir le moodboard";
    lienMoodboard.setAttribute("aria-label", `Voir le moodboard « ${cadeau.nom} » en grand`);
    liens.append(lienMoodboard);
  }
  if (liens.childElementCount) infos.append(liens);
  carte.append(infos);

  const reservation = document.createElement("div");
  reservation.className = "reservation";
  if (reserve) {
    const statut = document.createElement("p");
    statut.className = "statut-reserve";
    statut.textContent = "Quelqu’un s’en occupe";
    reservation.append(statut);
    if (lireMesReservations()[cadeau.id]) {
      const annuler = document.createElement("button");
      annuler.type = "button";
      annuler.className = "bouton-annuler";
      annuler.textContent = "Finalement, je ne l’offre pas";
      annuler.disabled = enCours;
      annuler.addEventListener("click", () => annulerCadeau(cadeau.id));
      reservation.append(annuler);
    }
  } else if (reserves) {
    const bouton = document.createElement("button");
    bouton.type = "button";
    bouton.textContent = "Offrir ce cadeau";
    bouton.setAttribute("aria-label", `Offrir « ${cadeau.nom} »`);
    bouton.disabled = enCours;
    bouton.addEventListener("click", () => reserverCadeau(cadeau.id));
    reservation.append(bouton);
  }
  carte.append(reservation);
  return carte;
}

function afficher() {
  let index = 0;
  const visibles = cadeaux.filter(cadeau => !categorieActive || cadeau.categorie === categorieActive);
  const rayons = [
    ["Idées cadeaux", "rayon", visibles.filter(cadeau => !cadeau.auteur)],
    ["Livres · petits cadeaux", "rayon rayon-livres", visibles.filter(cadeau => cadeau.auteur)]
  ].filter(([, , elements]) => elements.length);
  const sections = rayons.map(([libelle, classe, elements]) => {
    const section = document.createElement("section");
    section.className = classe;
    const titre = document.createElement("h2");
    titre.textContent = libelle;
    const grille = document.createElement("ul");
    grille.className = "grille";
    grille.append(...elements.map(cadeau => creerCarte(cadeau, index++)));
    section.append(titre, grille);
    return section;
  });
  liste.replaceChildren(...sections);
  vide.hidden = index > 0;
}

creerFiltres();
afficher();

async function chargerReservations() {
  if (enCours) return;
  enCours = true;
  try {
    await actualiserReservations();
  } catch {
    etatReservations.textContent = "Les réservations sont temporairement indisponibles.";
  } finally {
    enCours = false;
    afficher();
  }
}

chargerReservations();
window.addEventListener("focus", chargerReservations);

document.querySelector("#copier").addEventListener("click", async () => {
  if (location.protocol === "file:") {
    partage.textContent = "Le lien à partager sera disponible après la publication.";
    return;
  }
  try {
    await navigator.clipboard.writeText(location.href);
    adresse.hidden = true;
    partage.textContent = "Lien copié.";
  } catch {
    partage.textContent = "Copie cette adresse pour partager la liste.";
    adresse.value = location.href;
    adresse.hidden = false;
    adresse.select();
  }
});
