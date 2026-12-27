import { useState } from "react";
import { Link, NavLink, Route, Routes } from "react-router-dom";
import Admin from "./Admin.jsx";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:4000";

const destinations = [
  {
    name: "Paris",
    location: "France · Europe",
    description:
      "Découvrez les monuments, les musées et les quartiers emblématiques de la capitale française.",
    icon: "🗼",
  },
  {
    name: "Dubaï",
    location: "Émirats arabes unis · Moyen-Orient",
    description:
      "Profitez d’une ville moderne, de ses plages et de ses paysages désertiques.",
    icon: "🏙️",
  },
  {
    name: "Istanbul",
    location: "Turquie · Europe et Asie",
    description:
      "Explorez une ville au carrefour des cultures, entre monuments historiques et grands bazars.",
    icon: "🕌",
  },
  {
    name: "Marrakech",
    location: "Maroc · Afrique",
    description:
      "Parcourez la médina, les souks et les jardins de la ville rouge.",
    icon: "🌴",
  },
  {
    name: "New York",
    location: "États-Unis · Amérique du Nord",
    description:
      "Découvrez les quartiers, les musées et les célèbres panoramas de la ville.",
    icon: "🗽",
  },
  {
    name: "Maldives",
    location: "Océan Indien · Asie",
    description:
      "Évadez-vous sur des îles tropicales et profitez des plages et des eaux turquoise.",
    icon: "🏝️",
  },
];
function Header() {
  const links = [
    ["/", "Accueil"],
    ["/vols", "Billets d’avion"],
    ["/hotels", "Hôtels"],
    ["/tourisme", "Tourisme"],
    ["/a-propos", "À propos"],
    ["/contact", "Contact"],
  ];

  return (
    <header className="header">
      <Link to="/" className="brand" aria-label="Eré-Tour, accueil">
        <span className="brand-name">
          Eré-<b>Tour</b>
        </span>
        <span className="brand-tagline">AGENCE DE VOYAGE</span>
      </Link>

      <nav className="nav" aria-label="Navigation principale">
        {links.map(([to, label]) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/"}
            className={({ isActive }) =>
              isActive ? "nav-link active" : "nav-link"
            }
          >
            {label}
          </NavLink>
        ))}
      </nav>

      <Link to="/vols" className="button button-small">
        Demander un devis
      </Link>
    </header>
  );
}

function Footer() {
  return (
    <footer className="footer">
      <div>
        <strong>Eré-Tour</strong>
        <p>Billets d’avion, réservation d’hôtels et séjours pour découvrir des destinations au Tchad et partout dans le monde.</p>
      </div>
      <div className="footer-links">
  <Link to="/admin">Administration</Link>
  <Link to="/contact">Nous contacter</Link>
  <Link to="/mentions-legales">Mentions légales</Link>
</div>
      <small>© {new Date().getFullYear()} Eré-Tour</small>
    </footer>
  );
}

function Layout({ children }) {
  return (
    <>
      <Header />
      <main>{children}</main>
      <Footer />
    </>
  );
}

function RequestForm({ type }) {
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const isFlight = type === "vol";

  async function handleSubmit(event) {
    event.preventDefault();

    const form = event.currentTarget;
    const formData = new FormData(form);

    setSent(false);
    setError("");
    setSending(true);

    const details = Object.fromEntries(
      [...formData.entries()].filter(
        ([key]) => !["nom", "email", "telephone"].includes(key)
      )
    );

    try {
      const response = await fetch(`${API_URL}/api/requests`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: isFlight ? "flight" : "hotel",
          fullName: formData.get("nom"),
          email: formData.get("email"),
          phone: formData.get("telephone"),
          details,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "L’envoi de la demande a échoué.");
      }

      setSent(true);
      form.reset();
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Impossible de joindre le serveur."
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <form className="form-card" onSubmit={handleSubmit}>
      <h2>{isFlight ? "Votre demande de billet" : "Votre demande d’hôtel"}</h2>
      <p className="muted">
        Remplissez le formulaire. Notre équipe vous recontactera pour vous
        proposer un devis.
      </p>

      <div className="form-grid">
        {isFlight ? (
          <>
            <label>
              Ville de départ
              <input name="depart" required placeholder="Ex. N'Djamena" />
            </label>
            <label>
              Destination
              <input name="arrivee" required placeholder="Ex. Paris" />
            </label>
            <label>
              Date de départ
              <input name="dateDepart" type="date" required />
            </label>
            <label>
              Date de retour
              <input name="dateRetour" type="date" />
            </label>
            <label>
              Nombre de passagers
              <input
                name="passagers"
                type="number"
                min="1"
                defaultValue="1"
                required
              />
            </label>
            <label>
              Classe souhaitée
              <select name="classe" defaultValue="economique">
                <option value="economique">Économique</option>
                <option value="affaires">Affaires</option>
                <option value="premiere">Première</option>
              </select>
            </label>
          </>
        ) : (
          <>
            <label>
              Ville ou destination
              <input name="ville" required placeholder="Ex. N'Djamena" />
            </label>
            <label>
              Nombre de chambres
              <input
                name="chambres"
                type="number"
                min="1"
                defaultValue="1"
                required
              />
            </label>
            <label>
              Date d’arrivée
              <input name="arrivee" type="date" required />
            </label>
            <label>
              Date de départ
              <input name="depart" type="date" required />
            </label>
            <label>
              Nombre de personnes
              <input
                name="personnes"
                type="number"
                min="1"
                defaultValue="1"
                required
              />
            </label>
            <label>
              Budget par nuit (XAF)
              <input
                name="budget"
                type="number"
                min="0"
                placeholder="Facultatif"
              />
            </label>
          </>
        )}

        <label>
          Votre nom
          <input name="nom" autoComplete="name" required />
        </label>
        <label>
          Téléphone ou WhatsApp
          <input name="telephone" type="tel" autoComplete="tel" required />
        </label>
        <label className="full-width">
          Adresse e-mail
          <input
            name="email"
            type="email"
            autoComplete="email"
            required
          />
        </label>
        <label className="full-width">
          Précisions (facultatif)
          <textarea
            name="message"
            rows="3"
            placeholder="Informations utiles pour votre demande"
          />
        </label>
      </div>

      <button className="button" type="submit" disabled={sending}>
        {sending ? "Envoi en cours..." : "Envoyer ma demande"}
      </button>

      {sent && (
        <p className="form-notice" role="status">
          Demande enregistrée auprès de l’agence.
        </p>
      )}
      {error && (
        <p className="form-notice" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}

function Home() {
  return (
    <>
      <section className="hero">
        <div className="hero-content">
          <span className="eyebrow">VOTRE VOYAGE, NOTRE PRIORITÉ</span>
          <h1>Le monde s’ouvre à vous avec Eré-Tour</h1>
          <p>
            Billets d’avion, réservation d’hôtels et voyages pour découvrir le
            Tchad et le monde.
          </p>
          <div className="hero-actions">
            <Link to="/vols" className="button">
              Demander un devis
            </Link>
            <Link to="/tourisme" className="button button-outline">
              Découvrir le monde
            </Link>
          </div>
        </div>
        <div className="hero-plane" aria-hidden="true">
          ✈
        </div>
      </section>

      <section className="section">
        <div className="section-heading">
          <span className="eyebrow">NOS SERVICES</span>
          <h2>On vous accompagne à chaque étape</h2>
        </div>
        <div className="cards three">
          <article className="card service-card">
            <span className="card-icon blue">✈</span>
            <h3>Billets d’avion</h3>
            <p>
              Demandez un devis pour vos voyages personnels ou professionnels.
            </p>
            <Link to="/vols" className="text-link">
              Demander un devis →
            </Link>
          </article>
          <article className="card service-card">
            <span className="card-icon orange">▦</span>
            <h3>Réservation d’hôtels</h3>
            <p>
              Indiquez votre destination et vos dates, nous recherchons une
              solution.
            </p>
            <Link to="/hotels" className="text-link">
              Trouver un hôtel →
            </Link>
          </article>
          <article className="card service-card">
            <span className="card-icon blue">⌖</span>
            <h3>Tourisme</h3>
            <p>
              Explorez des villes, des plages et des paysages aux quatre coins du monde.</p>
            <Link to="/tourisme" className="text-link">
              Voir les destinations →
            </Link>
          </article>
        </div>
      </section>

      <section className="section tinted">
        <div className="section-heading">
          <span className="eyebrow">À DÉCOUVRIR</span>
          <h2>Le monde autrement</h2>
        </div>
        <DestinationCards items={destinations} />
        <div className="center">
          <Link to="/tourisme" className="button button-outline">
            Toutes les destinations
          </Link>
        </div>
      </section>
    </>
  );
}

function DestinationCards({ items }) {
  return (
    <div className="cards three">
      {items.map((destination) => (
        <article className="card destination-card" key={destination.name}>
          <div className="destination-art" aria-hidden="true">
            {destination.icon}
          </div>
          <div className="destination-info">
            <span className="eyebrow">{destination.location}</span>
            <h3>{destination.name}</h3>
            <p>{destination.description}</p>
          </div>
        </article>
      ))}
    </div>
  );
}

function PageIntro({ eyebrow, title, description, children }) {
  return (
    <section className="page-section">
      <div className="page-heading">
        <span className="eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {children}
    </section>
  );
}

function Flights() {
  return (
    <PageIntro
      eyebrow="BILLETS D’AVION"
      title="Préparons votre prochain voyage"
      description="Partagez votre itinéraire et vos dates. Eré-Tour vous recontactera avec une proposition."
    >
      <RequestForm type="vol" />
    </PageIntro>
  );
}

function Hotels() {
  return (
    <PageIntro
      eyebrow="RÉSERVATION D’HÔTELS"
      title="Trouvez un hébergement adapté"
      description="Précisez votre destination, vos dates et votre budget pour recevoir un devis."
    >
      <RequestForm type="hotel" />
    </PageIntro>
  );
}

function Tourism() {
  return (
    <PageIntro
      eyebrow="TOURISME"
      title="Découvrez le monde"
      description="Explorez des destinations inspirantes aux quatre coins du monde et préparons ensemble votre prochain voyage."
    >
      <DestinationCards items={destinations} />
      <div className="info-banner">
        <div>
          <h2>Un circuit vous intéresse ?</h2>
          <p>Contactez-nous pour discuter de votre projet de voyage.</p>
        </div>
        <Link className="button" to="/contact">
          Nous contacter
        </Link>
      </div>
    </PageIntro>
  );
}

function About() {
  return (
    <PageIntro
      eyebrow="À PROPOS"
      title="Bienvenue chez Eré-Tour"
      description="Votre agence de voyage et de tourisme."
    >
      <div className="about-panel">
        <div className="about-mark" aria-hidden="true">
          ✈
        </div>
        <div>
          <h2>Un accompagnement pour vos voyages</h2>
          <p>
            Eré-Tour accompagne les particuliers, les entreprises et les
            organisations dans leurs projets de déplacement. L’agence propose
            des demandes de devis pour les billets d’avion et les hôtels, ainsi
            que des idées de découvertes touristiques.
          </p>
          <p>
            Les demandes sont étudiées par notre équipe, qui vous recontacte
            pour vous proposer une solution adaptée.
          </p>
          <Link to="/contact" className="button">
            Parler à l’agence
          </Link>
        </div>
      </div>
    </PageIntro>
  );
}

function Contact() {
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();

    const form = event.currentTarget;
    const formData = new FormData(form);

    setSent(false);
    setError("");
    setSending(true);

    try {
      const response = await fetch(`${API_URL}/api/requests`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "contact",
          fullName: formData.get("nom"),
          email: formData.get("email"),
          phone: formData.get("telephone"),
          details: { message: formData.get("message") },
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "L’envoi du message a échoué.");
      }

      setSent(true);
      form.reset();
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Impossible de joindre le serveur."
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <PageIntro
      eyebrow="CONTACT"
      title="Parlons de votre projet"
      description="Envoyez-nous un message ou contactez l’agence avec les coordonnées à compléter ci-dessous."
    >
      <div className="contact-layout">
        <div className="contact-details card">
          <h2>Coordonnées de l’agence</h2>
          <p><strong>Téléphone :</strong> 64600002/94011996</p>
          <p><strong>WhatsApp :</strong> 64600002</p>
          <p><strong>E-mail :</strong> mahamatahmaty22@gmail.com</p>
          <p><strong>Adresse :</strong> Avenue Gaourang, Rue 3.026, Bololo, en face du Cinquantenaire.</p>
          <p className="muted">N’Djamena</p>
        </div>

        <form className="form-card" onSubmit={handleSubmit}>
          <h2>Écrire à l’agence</h2>
          <label>
            Votre nom
            <input name="nom" required />
          </label>
          <label>
            Votre e-mail
            <input name="email" type="email" required />
          </label>
          <label>
            Votre téléphone
            <input name="telephone" type="tel" required />
          </label>
          <label>
            Votre message
            <textarea name="message" rows="5" required />
          </label>

          <button className="button" type="submit" disabled={sending}>
            {sending ? "Envoi en cours..." : "Envoyer le message"}
          </button>

          {sent && (
            <p className="form-notice" role="status">
              Message enregistré auprès de l’agence.
            </p>
          )}
          {error && (
            <p className="form-notice" role="alert">
              {error}
            </p>
          )}
        </form>
      </div>
    </PageIntro>
  );
}

function Legal() {
  return (
    <PageIntro
      eyebrow="INFORMATIONS"
      title="Mentions légales"
      description="Informations à compléter avant la mise en ligne du site."
    >
      <article className="legal-content card">
        <h2>Éditeur du site</h2>
        <p>Eré-Tour — coordonnées et informations légales à renseigner.</p>

        <h2>Demandes de devis</h2>
        <p>
          Une demande envoyée sur le site ne constitue pas une réservation
          confirmée. L’agence doit confirmer les disponibilités, les tarifs et
          les conditions avant toute réservation.
        </p>

        <h2>Annulation et conditions de vente</h2>
        <p>
          Les conditions applicables seront communiquées par l’agence avec le
          devis.
        </p>

        <h2>Données personnelles</h2>
        <p>
          Les informations saisies dans les formulaires doivent être utilisées
          uniquement pour répondre à la demande. Ne transmettez pas de copie de
          passeport via ce site.
        </p>
      </article>
    </PageIntro>
  );
}

function NotFound() {
  return (
    <PageIntro
      eyebrow="ERREUR"
      title="Page introuvable"
      description="Cette page n’existe pas."
    >
      <Link to="/" className="button">
        Retour à l’accueil
      </Link>
    </PageIntro>
  );
}

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/vols" element={<Flights />} />
        <Route path="/hotels" element={<Hotels />} />
        <Route path="/tourisme" element={<Tourism />} />
        <Route path="/a-propos" element={<About />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/mentions-legales" element={<Legal />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Layout>
  );
}