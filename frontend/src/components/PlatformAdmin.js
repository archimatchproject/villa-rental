import React, { useState, useEffect } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API } from '../App';

const PlatformAdmin = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem('platform_token');
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      setIsAuthenticated(true);
    }
    setLoading(false);
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="loading">
          <div className="spinner"></div>
          Chargement...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      <Routes>
        <Route path="/login" element={<PlatformLogin setIsAuthenticated={setIsAuthenticated} />} />
        <Route path="/dashboard" element={
          isAuthenticated ? <PlatformDashboard /> : <Navigate to="/admin/login" />
        } />
        <Route path="/" element={<Navigate to={isAuthenticated ? "/admin/dashboard" : "/admin/login"} />} />
      </Routes>
    </div>
  );
};

const PlatformLogin = ({ setIsAuthenticated }) => {
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await axios.post('/platform/login', formData);
      const { access_token } = response.data;
      
      localStorage.setItem('platform_token', access_token);
      axios.defaults.headers.common['Authorization'] = `Bearer ${access_token}`;
      
      setIsAuthenticated(true);
      navigate('/admin/dashboard');
    } catch (err) {
      setError(err.response?.data?.detail || 'Erreur de connexion');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="container-xs">
        <div className="card fade-in">
          <div className="card-header text-center">
            <h1 className="card-title">Administration Plateforme</h1>
            <p className="text-slate-600">Connectez-vous pour gérer les agences</p>
          </div>

          {error && (
            <div className="alert alert-error">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Email</label>
              <input
                type="email"
                className="form-input"
                value={formData.email}
                onChange={(e) => setFormData({...formData, email: e.target.value})}
                required
                placeholder="admin@villarental.com"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Mot de passe</label>
              <input
                type="password"
                className="form-input"
                value={formData.password}
                onChange={(e) => setFormData({...formData, password: e.target.value})}
                required
                placeholder="••••••••"
              />
            </div>

            <button 
              type="submit" 
              className="btn btn-primary w-full"
              disabled={loading}
            >
              {loading ? (
                <div className="loading">
                  <div className="spinner"></div>
                  Connexion...
                </div>
              ) : (
                'Se connecter'
              )}
            </button>
          </form>

          <div className="mt-4 text-center text-sm text-slate-500">
            Compte par défaut : admin@villarental.com / admin123
          </div>
        </div>
      </div>
    </div>
  );
};

const PlatformDashboard = () => {
  const [agencies, setAgencies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    nom: '',
    admin_nom: '',
    admin_prenom: '',
    adresse: '',
    email: '',
    telephone: ''
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    fetchAgencies();
  }, []);

  const fetchAgencies = async () => {
    try {
      const response = await axios.get('/platform/agencies');
      setAgencies(response.data);
    } catch (err) {
      if (err.response?.status === 401) {
        setError('Session expirée. Redirection vers la page de connexion...');
        localStorage.removeItem('platform_token');
        delete axios.defaults.headers.common['Authorization'];
        setTimeout(() => {
          navigate('/admin/login');
        }, 2000);
      } else {
        setError('Erreur lors du chargement des agences');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      const response = await axios.post('/platform/agencies', formData);
      const { agency, activation_link, is_simulation } = response.data;
      
      if (is_simulation && activation_link) {
        setSuccess(
          <div>
            <div className="mb-4">Agence créée avec succès ! 🎉</div>
            <div className="mb-2"><strong>Lien d'activation généré</strong> - Envoyez ce lien au responsable de l'agence :</div>
            <div className="bg-blue-50 p-4 rounded-lg border">
              <div className="mb-2">
                <strong>Email du responsable :</strong> {formData.email}
              </div>
              <div className="mb-2">
                <strong>Lien d'activation :</strong>
              </div>
              <div className="bg-white p-2 rounded border break-all text-sm font-mono">
                {activation_link}
              </div>
              <div className="mt-3 flex gap-2">
                <button
                  onClick={() => navigator.clipboard.writeText(activation_link)}
                  className="btn btn-secondary text-xs px-3 py-1"
                >
                  📋 Copier le lien
                </button>
                <a 
                  href={activation_link} 
                  className="btn btn-primary text-xs px-3 py-1"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  🔗 Tester le lien
                </a>
              </div>
            </div>
            <div className="mt-3 p-3 bg-amber-50 rounded-lg border border-amber-200">
              <div className="text-sm text-amber-800">
                <strong>📧 Instructions :</strong> Envoyez ce lien au responsable de l'agence. 
                Quand il cliquera dessus, son email sera pré-rempli et il n'aura qu'à définir son mot de passe.
              </div>
            </div>
          </div>
        );
      } else {
        setSuccess('Agence créée avec succès ! Un email d\'activation a été envoyé.');
      }
      
      setFormData({
        nom: '',
        admin_nom: '',
        admin_prenom: '',
        adresse: '',
        email: '',
        telephone: ''
      });
      setShowForm(false);
      fetchAgencies();
    } catch (err) {
      if (err.response?.status === 401) {
        setError('Session expirée. Veuillez vous reconnecter.');
        // Clear token and redirect to login
        localStorage.removeItem('platform_token');
        delete axios.defaults.headers.common['Authorization'];
        setTimeout(() => {
          navigate('/admin/login');
        }, 2000);
      } else {
        setError(err.response?.data?.detail || 'Erreur lors de la création');
      }
    }
  };

  const handleDelete = async (agencyId) => {
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer cette agence ?')) {
      return;
    }

    try {
      await axios.delete(`/platform/agencies/${agencyId}`);
      setSuccess('Agence supprimée avec succès');
      fetchAgencies();
    } catch (err) {
      setError('Erreur lors de la suppression');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('platform_token');
    delete axios.defaults.headers.common['Authorization'];
    navigate('/admin/login');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="loading">
          <div className="spinner"></div>
          Chargement...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      {/* Navigation */}
      <nav className="navbar">
        <div className="container">
          <div className="navbar-content">
            <h1 className="navbar-brand">Villa Rental - Admin</h1>
            <button onClick={handleLogout} className="btn btn-secondary">
              Déconnexion
            </button>
          </div>
        </div>
      </nav>

      <div className="container py-8">
        <div className="mb-8">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h2>Gestion des Agences</h2>
              <p className="text-slate-600">Gérez les agences de location de villas</p>
            </div>
            <button 
              onClick={() => setShowForm(!showForm)}
              className="btn btn-primary"
            >
              + Nouvelle Agence
            </button>
          </div>

          {error && (
            <div className="alert alert-error">
              {error}
            </div>
          )}

          {success && (
            <div className="alert alert-success">
              {typeof success === 'string' ? success : success}
            </div>
          )}

          {/* Form */}
          {showForm && (
            <div className="card mb-8 fade-in">
              <div className="card-header">
                <h3 className="card-title">Nouvelle Agence</h3>
              </div>

              <form onSubmit={handleSubmit}>
                <div className="grid grid-cols-2">
                  <div className="form-group">
                    <label className="form-label">Nom de l'agence</label>
                    <input
                      type="text"
                      className="form-input"
                      value={formData.nom}
                      onChange={(e) => setFormData({...formData, nom: e.target.value})}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Adresse</label>
                    <input
                      type="text"
                      className="form-input"
                      value={formData.adresse}
                      onChange={(e) => setFormData({...formData, adresse: e.target.value})}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Nom de l'admin</label>
                    <input
                      type="text"
                      className="form-input"
                      value={formData.admin_nom}
                      onChange={(e) => setFormData({...formData, admin_nom: e.target.value})}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Prénom de l'admin</label>
                    <input
                      type="text"
                      className="form-input"
                      value={formData.admin_prenom}
                      onChange={(e) => setFormData({...formData, admin_prenom: e.target.value})}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Email</label>
                    <input
                      type="email"
                      className="form-input"
                      value={formData.email}
                      onChange={(e) => setFormData({...formData, email: e.target.value})}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Téléphone</label>
                    <input
                      type="tel"
                      className="form-input"
                      value={formData.telephone}
                      onChange={(e) => setFormData({...formData, telephone: e.target.value})}
                      required
                    />
                  </div>
                </div>

                <div className="flex gap-4">
                  <button type="submit" className="btn btn-success">
                    Créer l'agence
                  </button>
                  <button 
                    type="button" 
                    onClick={() => setShowForm(false)}
                    className="btn btn-secondary"
                  >
                    Annuler
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Agencies List */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Agences ({agencies.length})</h3>
            </div>

            {agencies.length === 0 ? (
              <div className="text-center py-8 text-slate-500">
                Aucune agence enregistrée
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Agence</th>
                      <th>Administrateur</th>
                      <th>Contact</th>
                      <th>Statut</th>
                      <th>Date création</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {agencies.map((agency) => (
                      <tr key={agency.id}>
                        <td>
                          <div>
                            <div className="font-semibold">{agency.nom}</div>
                            <div className="text-sm text-slate-500">{agency.adresse}</div>
                          </div>
                        </td>
                        <td>
                          <div>
                            <div className="font-medium">{agency.admin_prenom} {agency.admin_nom}</div>
                          </div>
                        </td>
                        <td>
                          <div>
                            <div className="text-sm">{agency.email}</div>
                            <div className="text-sm text-slate-500">{agency.telephone}</div>
                          </div>
                        </td>
                        <td>
                          <span className={`inline-flex px-3 py-1 rounded-full text-xs font-medium ${
                            agency.is_active 
                              ? 'bg-green-100 text-green-800' 
                              : 'bg-yellow-100 text-yellow-800'
                          }`}>
                            {agency.is_active ? 'Actif' : 'En attente'}
                          </span>
                        </td>
                        <td className="text-sm text-slate-500">
                          {new Date(agency.created_at).toLocaleDateString('fr-FR')}
                        </td>
                        <td>
                          <button
                            onClick={() => handleDelete(agency.id)}
                            className="btn btn-danger text-sm px-3 py-1"
                          >
                            Supprimer
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PlatformAdmin;