import { useState } from "react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:4000";

const statuses = [
  ["new", "Nouvelle"],
  ["processing", "En traitement"],
  ["quote_sent", "Devis envoyé"],
  ["confirmed", "Confirmée"],
  ["cancelled", "Annulée"],
];

export default function Admin() {
  const [token, setToken] = useState("");
  const [requests, setRequests] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function loadRequests(accessToken) {
    const response = await fetch(`${API_URL}/api/admin/requests`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Impossible de charger les demandes.");
    }

    setRequests(data.requests);
  }

  async function handleLogin(event) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);

    setError("");
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: formData.get("email"),
          password: formData.get("password"),
        }),
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Connexion refusée.");
      }

      setToken(data.token);
      await loadRequests(data.token);
    } catch (loginError) {
      setError(
        loginError instanceof Error
          ? loginError.message
          : "Impossible de joindre le serveur."
      );
    } finally {
      setLoading(false);
    }
  }

  async function changeStatus(id, status) {
    setError("");

    try {
      const response = await fetch(
        `${API_URL}/api/admin/requests/${id}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ status }),
        }
      );
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Impossible de modifier le statut.");
      }

      setRequests((current) =>
        current.map((request) =>
          request.id === id ? { ...request, status: data.request.status } : request
        )
      );
    } catch (updateError) {
      setError(
        updateError instanceof Error
          ? updateError.message
          : "Impossible de joindre le serveur."
      );
    }
  }

  if (!token) {
    return (
      <section className="page-section">
        <div className="page-heading">
          <span className="eyebrow">ADMINISTRATION</span>
          <h1>Connexion</h1>
          <p>Connecte-toi avec le compte administrateur créé précédemment.</p>
        </div>

        <form className="form-card" onSubmit={handleLogin}>
          <label>
            E-mail
            <input name="email" type="email" autoComplete="username" required />
          </label>
          <label>
            Mot de passe
            <input
              name="password"
              type="password"
              autoComplete="current-password"
              required
            />
          </label>
          <button className="button" type="submit" disabled={loading}>
            {loading ? "Connexion..." : "Se connecter"}
          </button>
          {error && <p className="form-notice" role="alert">{error}</p>}
        </form>
      </section>
    );
  }

  return (
    <section className="page-section">
      <div className="page-heading">
        <span className="eyebrow">ADMINISTRATION</span>
        <h1>Demandes reçues</h1>
        <button
          className="button button-outline"
          type="button"
          onClick={() => {
            setToken("");
            setRequests([]);
          }}
        >
          Déconnexion
        </button>
      </div>

      {error && <p className="form-notice" role="alert">{error}</p>}

      {requests.length === 0 ? (
        <p>Aucune demande pour le moment.</p>
      ) : (
        <div className="cards">
          {requests.map((request) => (
            <article className="card service-card" key={request.id}>
              <h2>
                {request.request_type === "flight"
                  ? "Billet d’avion"
                  : request.request_type === "hotel"
                    ? "Hôtel"
                    : "Contact"}
              </h2>
              <p><strong>Client :</strong> {request.full_name}</p>
              <p><strong>E-mail :</strong> {request.email}</p>
              <p><strong>Téléphone :</strong> {request.phone}</p>
              <p>
                <strong>Reçue le :</strong>{" "}
                {new Date(request.created_at).toLocaleString("fr-FR")}
              </p>

              <label>
                Statut
                <select
                  value={request.status}
                  onChange={(event) =>
                    changeStatus(request.id, event.target.value)
                  }
                >
                  {statuses.map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </label>

              <details>
                <summary>Voir les détails de la demande</summary>
                <pre>{JSON.stringify(request.details, null, 2)}</pre>
              </details>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}