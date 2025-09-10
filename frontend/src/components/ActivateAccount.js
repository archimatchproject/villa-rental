import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import axios from 'axios';

const ActivateAccount = () => {
  const [searchParams] = useSearchParams();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const token = searchParams.get('token');
  const email = searchParams.get('email');

  useEffect(() => {
    if (!token) {
      setError('Token d\'activation manquant');
    }
  }, [token, email]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (password !== confirmPassword) {
      setError('Les mots de passe ne correspondent pas');
      return;
    }

    if (password.length < 6) {
      setError('Le mot de passe doit contenir au moins 6 caractères');
      return;
    }

    setLoading(true);

    try {
      await axios.post('/agency/activate', {
        token,
        password
      });

      setSuccess('Compte activé avec succès ! Vous allez être redirigé vers la page de connexion avec votre email pré-rempli.');
      
      setTimeout(() => {
        navigate(`/agency/login${email ? `?email=${encodeURIComponent(email)}` : ''}`);
      }, 3000);
      
    } catch (err) {
      setError(err.response?.data?.detail || 'Erreur lors de l\'activation du compte');
    } finally {
      setLoading(false);
    }
  };

  if (!token) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-blue-50">
        <div className="container-xs">
          <div className="card">
            <div className="text-center">
              <div className="text-6xl mb-4">⚠️</div>
              <h1 className="card-title text-red-600">Token manquant</h1>
              <p className="text-slate-600">
                Le lien d'activation semble être invalide ou incomplet.
              </p>
              <div className="mt-6">
                <button 
                  onClick={() => navigate('/')}
                  className="btn btn-primary"
                >
                  Retour à l'accueil
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-blue-50">
      <div className="container-xs">
        <div className="card fade-in">
          <div className="card-header text-center">
            <div className="text-6xl mb-4">🎉</div>
            <h1 className="card-title">Activation du compte</h1>
            <p className="text-slate-600">
              Bienvenue ! Définissez votre mot de passe pour accéder à votre espace agence
            </p>
            {email && (
              <div className="mt-3 p-3 bg-blue-50 rounded-lg">
                <div className="text-sm text-blue-800">
                  <strong>Compte à activer :</strong> {email}
                </div>
              </div>
            )}
          </div>

          {error && (
            <div className="alert alert-error">
              {error}
            </div>
          )}

          {success && (
            <div className="alert alert-success">
              {success}
            </div>
          )}

          {!success && (
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Nouveau mot de passe</label>
                <input
                  type="password"
                  className="form-input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                  placeholder="••••••••"
                />
                <div className="text-sm text-slate-500 mt-1">
                  Minimum 6 caractères
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Confirmer le mot de passe</label>
                <input
                  type="password"
                  className="form-input"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  minLength={6}
                  placeholder="••••••••"
                />
              </div>

              <button 
                type="submit" 
                className="btn btn-success w-full"
                disabled={loading}
              >
                {loading ? (
                  <div className="loading">
                    <div className="spinner"></div>
                    Activation en cours...
                  </div>
                ) : (
                  'Activer mon compte'
                )}
              </button>
            </form>
          )}

          <div className="mt-6 text-center">
            <button 
              onClick={() => navigate('/')}
              className="text-slate-500 hover:text-slate-700 text-sm"
            >
              ← Retour à l'accueil
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ActivateAccount;