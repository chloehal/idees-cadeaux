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

async function reserverCadeau(id) {
  if (enCours) return;
  enCours = true;
  afficher();
  try {
    const mesReservations = lireMesReservations();
    const jeton = mesReservations[id] || crypto.randomUUID();
    if (modePartage) {
      const confirme = await appelerReservation("reserver_cadeau", { p_cadeau: id, p_jeton: jeton });
      reserves.add(id);
      etatReservations.textContent = confirme
        ? "Cadeau réservé. Il a été retiré de la liste."
        : "Ce cadeau vient d’être réservé.";
    } else {
      mesReservations[id] = jeton;
      localStorage.setItem(cleLocale, JSON.stringify(mesReservations));
      reserves.add(id);
      etatReservations.textContent = "Cadeau réservé. Il a été retiré de la liste.";
    }
  } catch {
    etatReservations.textContent = "Impossible de confirmer la réservation. Réessaie dans un instant.";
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
  const cartes = cadeaux
    .filter(cadeau => !reserves?.has(cadeau.id) && (!filtre.value || cadeau.categorie === filtre.value))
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
      if (cadeau.auteur) {
        const auteurVisuel = document.createElement("small");
        auteurVisuel.textContent = cadeau.auteur;
        titreVisuel.prepend(auteurVisuel);
      }
      titreVisuel.setAttribute("aria-hidden", "true");
      visuel.append(titreVisuel);
      const illustrationLivre = "images/livre-sans-couverture.jpg";
      const sources = [
        cadeau.moodboard,
        cadeau.image,
        ...(cadeau.imagesAlternatives || []),
        cadeau.auteur && illustrationLivre
      ].filter(Boolean);
      if (sources.length) {
        const image = document.createElement("img");
        image.alt = cadeau.moodboard ? `Moodboard pour « ${cadeau.nom} »` : "";
        image.loading = index < 8 ? "eager" : "lazy";
        image.decoding = "async";
        image.referrerPolicy = "no-referrer";
        function chargerImage() {
          const source = sources.shift();
          if (!source) {
            image.remove();
            return;
          }
          if (source === illustrationLivre) {
            visuel.classList.add("visuel-livre-generique");
            image.alt = "Photo d’illustration, couverture indisponible";
          }
          image.src = source;
        }
        image.addEventListener("error", chargerImage);
        visuel.append(image);
        chargerImage();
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
      if (reserves) {
        const bouton = document.createElement("button");
        bouton.type = "button";
        bouton.textContent = "Offrir un cadeau";
        bouton.disabled = enCours;
        bouton.addEventListener("click", () => reserverCadeau(cadeau.id));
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
