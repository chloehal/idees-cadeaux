const filtre = document.querySelector("#categorie");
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

async function modifierReservation(id, annuler) {
  if (enCours) return;
  enCours = true;
  afficher();
  try {
    const mesReservations = lireMesReservations();
    if (!annuler && !mesReservations[id]) {
      mesReservations[id] = crypto.randomUUID();
      localStorage.setItem(cleLocale, JSON.stringify(mesReservations));
    }
    const reussi = !modePartage || await appelerReservation(
      annuler ? "annuler_cadeau" : "reserver_cadeau",
      { p_cadeau: id, p_jeton: mesReservations[id] }
    );
    if (annuler || !reussi) {
      delete mesReservations[id];
      localStorage.setItem(cleLocale, JSON.stringify(mesReservations));
    }
    await actualiserReservations();
    etatReservations.textContent = reussi
      ? (annuler ? "Réservation annulée." : "Cadeau réservé.")
      : (annuler ? "Cette réservation a déjà changé." : "Ce cadeau est déjà réservé.");
  } catch {
    etatReservations.textContent = "Impossible de confirmer la modification. Réessaie dans un instant.";
  } finally {
    enCours = false;
    afficher();
  }
}

const categories = [...new Set(cadeaux.map(cadeau => cadeau.categorie).filter(Boolean))];
categories.sort((a, b) => a.localeCompare(b, "fr"));
for (const categorie of categories) {
  filtre.add(new Option(categorie, categorie));
}

function afficher() {
  let mesReservations = {};
  try {
    mesReservations = lireMesReservations();
  } catch {
    etatReservations.textContent = "Le stockage du navigateur est indisponible.";
  }
  const cartes = cadeaux
    .filter(cadeau => !filtre.value || cadeau.categorie === filtre.value)
    .map((cadeau, index) => {
      const carte = document.createElement("li");
      const categorie = document.createElement("small");
      categorie.textContent = cadeau.categorie;
      const nom = document.createElement("h2");
      nom.textContent = cadeau.nom;
      carte.append(categorie, nom);
      if (cadeau.auteur) {
        const auteur = document.createElement("p");
        auteur.textContent = cadeau.auteur;
        carte.append(auteur);
      }
      const visuel = document.createElement("div");
      visuel.className = cadeau.auteur ? "visuel visuel-livre" : "visuel visuel-cadeau";
      if (cadeau.moodboard) visuel.classList.add("visuel-moodboard");
      const titreVisuel = document.createElement("span");
      titreVisuel.textContent = cadeau.nom;
      titreVisuel.setAttribute("aria-hidden", "true");
      visuel.append(titreVisuel);
      const source = cadeau.moodboard || cadeau.image;
      if (source) {
        const image = document.createElement("img");
        image.alt = cadeau.moodboard ? `Moodboard pour « ${cadeau.nom} »` : "";
        image.loading = index < 3 ? "eager" : "lazy";
        image.decoding = "async";
        image.referrerPolicy = "no-referrer";
        image.addEventListener("error", () => image.remove(), { once: true });
        image.src = source;
        visuel.append(image);
      }
      carte.prepend(visuel);
      if (cadeau.moodboard) {
        const lienMoodboard = document.createElement("a");
        lienMoodboard.href = cadeau.moodboard;
        lienMoodboard.textContent = "Voir le moodboard en grand";
        lienMoodboard.setAttribute("aria-label", `Voir le moodboard « ${cadeau.nom} » en grand`);
        carte.append(lienMoodboard);
      }
      const texteNote = cadeau.note;
      if (texteNote) {
        const note = document.createElement("small");
        note.textContent = texteNote;
        carte.append(note);
      }
      if (cadeau.prix) {
        const prix = document.createElement("p");
        prix.textContent = cadeau.prix;
        carte.append(prix);
      }
      if (typeof cadeau.lien === "string" && /^https?:\/\//i.test(cadeau.lien)) {
        const lien = document.createElement("a");
        lien.href = cadeau.lien;
        lien.textContent = "Voir le cadeau";
        lien.setAttribute("aria-label", `Voir le cadeau « ${cadeau.nom} »`);
        carte.append(lien);
      }
      const reservation = document.createElement("div");
      reservation.className = "reservation";
      if (reserves?.has(cadeau.id)) {
        reservation.textContent = mesReservations[cadeau.id] ? "Je l’offre" : "Déjà réservé";
      }
      if (reserves && (!reserves.has(cadeau.id) || mesReservations[cadeau.id])) {
        const annuler = reserves.has(cadeau.id);
        const bouton = document.createElement("button");
        bouton.type = "button";
        bouton.textContent = annuler ? "Annuler ma réservation" : "Offrir un cadeau";
        bouton.disabled = enCours;
        bouton.addEventListener("click", () => modifierReservation(cadeau.id, annuler));
        reservation.append(bouton);
      }
      carte.append(reservation);
      return carte;
    });
  liste.replaceChildren(...cartes);
  vide.hidden = cartes.length > 0;
}

filtre.addEventListener("change", afficher);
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
