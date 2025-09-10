import React, { useState, useEffect, useCallback } from 'react';
import { Routes, Route, Navigate, useNavigate, Link, useSearchParams } from 'react-router-dom';
import { useDropzone } from 'react-dropzone';
import axios from 'axios';
import { API } from '../App';

const AgencyAdmin = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [agencyInfo, setAgencyInfo] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem('agency_token');
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      setIsAuthenticated(true);
      fetchAgencyProfile();
    } else {
      setLoading(false);
    }
  }, []);

  const fetchAgencyProfile = async () => {
    try {
      const response = await axios.get('/agency/profile');
      setAgencyInfo(response.data);
    } catch (err) {
      console.error('Error fetching agency profile:', err);
      // Token might be invalid
      localStorage.removeItem('agency_token');
      delete axios.defaults.headers.common['Authorization'];
      setIsAuthenticated(false);
    } finally {
      setLoading(false);
    }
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
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      <Routes>
        <Route path="/login" element={<AgencyLogin setIsAuthenticated={setIsAuthenticated} setAgencyInfo={setAgencyInfo} />} />
        <Route path="/dashboard" element={
          isAuthenticated ? <AgencyDashboard agencyInfo={agencyInfo} /> : <Navigate to="/agency/login" />
        } />
        <Route path="/villas" element={
          isAuthenticated ? <VillaManagement agencyInfo={agencyInfo} /> : <Navigate to="/agency/login" />
        } />
        <Route path="/repas-services" element={
          isAuthenticated ? <RepasServices agencyInfo={agencyInfo} /> : <Navigate to="/agency/login" />
        } />
        <Route path="/reservations" element={
          isAuthenticated ? <ReservationManagement agencyInfo={agencyInfo} /> : <Navigate to="/agency/login" />
        } />
        <Route path="/vitrine" element={
          isAuthenticated ? <VitrineCustomization agencyInfo={agencyInfo} /> : <Navigate to="/agency/login" />
        } />
        <Route path="/" element={<Navigate to={isAuthenticated ? "/agency/dashboard" : "/agency/login"} />} />
      </Routes>
    </div>
  );
};

const AgencyLogin = ({ setIsAuthenticated, setAgencyInfo }) => {
  const [searchParams] = useSearchParams();
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const emailFromUrl = searchParams.get('email');
    if (emailFromUrl) {
      setFormData(prev => ({ ...prev, email: emailFromUrl }));
    }
  }, [searchParams]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await axios.post('/agency/login', formData);
      const { access_token } = response.data;
      
      localStorage.setItem('agency_token', access_token);
      axios.defaults.headers.common['Authorization'] = `Bearer ${access_token}`;
      
      // Fetch agency profile
      const profileResponse = await axios.get('/agency/profile');
      setAgencyInfo(profileResponse.data);
      
      setIsAuthenticated(true);
      navigate('/agency/dashboard');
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
            <h1 className="card-title">Espace Agence</h1>
            <p className="text-slate-600">Connectez-vous pour gérer vos villas</p>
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
                placeholder="votre-email@agence.com"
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

          <div className="mt-6 text-center">
            <Link to="/" className="text-slate-500 hover:text-slate-700 text-sm">
              ← Retour à l'accueil
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

const AgencyNavbar = ({ agencyInfo }) => {
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem('agency_token');
    delete axios.defaults.headers.common['Authorization'];
    navigate('/agency/login');
  };

  return (
    <nav className="navbar">
      <div className="container">
        <div className="navbar-content">
          <Link to="/agency/dashboard" className="navbar-brand">
            {agencyInfo?.nom || 'Mon Agence'}
          </Link>
          
          <ul className="navbar-nav">
            <li><Link to="/agency/dashboard" className="nav-link">Tableau de bord</Link></li>
            <li><Link to="/agency/villas" className="nav-link">Villas</Link></li>
            <li><Link to="/agency/repas-services" className="nav-link">Repas et Services</Link></li>
            <li><Link to="/agency/reservations" className="nav-link">Réservations</Link></li>
            <li><Link to="/agency/vitrine" className="nav-link">Vitrine</Link></li>
          </ul>

          <button onClick={handleLogout} className="btn btn-secondary">
            Déconnexion
          </button>
        </div>
      </div>
    </nav>
  );
};

const AgencyDashboard = ({ agencyInfo }) => {
  const [stats, setStats] = useState({
    villas: 0,
    reservations: 0,
    reservations_en_attente: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const villasResponse = await axios.get('/agency/villas');
      // Since we don't have reservations endpoint for agency yet, we'll mock it
      setStats({
        villas: villasResponse.data.length,
        reservations: 12, // Mock data
        reservations_en_attente: 3 // Mock data
      });
    } catch (err) {
      console.error('Error fetching stats:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen">
      <AgencyNavbar agencyInfo={agencyInfo} />
      
      <div className="container py-8">
        <div className="mb-8">
          <h2>Tableau de bord</h2>
          <p className="text-slate-600">Bienvenue, {agencyInfo?.admin_prenom} {agencyInfo?.admin_nom}</p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="loading">
              <div className="spinner"></div>
              Chargement...
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-3 mb-8">
            <div className="card text-center">
              <div className="text-3xl font-bold text-blue-600">{stats.villas}</div>
              <div className="text-slate-600 mt-2">Villas</div>
            </div>
            
            <div className="card text-center">
              <div className="text-3xl font-bold text-green-600">{stats.reservations}</div>
              <div className="text-slate-600 mt-2">Réservations</div>
            </div>
            
            <div className="card text-center">
              <div className="text-3xl font-bold text-yellow-600">{stats.reservations_en_attente}</div>
              <div className="text-slate-600 mt-2">En attente</div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-2">
          <div className="card">
            <h3 className="card-title">Actions rapides</h3>
            <div className="space-y-4">
              <Link to="/agency/villas" className="btn btn-primary w-full">
                Gérer mes villas
              </Link>
              <Link to="/agency/reservations" className="btn btn-secondary w-full">
                Voir les réservations
              </Link>
              <Link to="/agency/vitrine" className="btn btn-success w-full">
                Personnaliser ma vitrine
              </Link>
            </div>
          </div>

          <div className="card">
            <h3 className="card-title">Informations de l'agence</h3>
            <div className="space-y-2">
              <div><strong>Nom:</strong> {agencyInfo?.nom}</div>
              <div><strong>Adresse:</strong> {agencyInfo?.adresse}</div>
              <div><strong>Email:</strong> {agencyInfo?.email}</div>
              <div><strong>Téléphone:</strong> {agencyInfo?.telephone}</div>
              <div><strong>Statut:</strong> 
                <span className="inline-flex px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800 ml-2">
                  Actif
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const VillaManagement = ({ agencyInfo }) => {
  const [villas, setVillas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingVilla, setEditingVilla] = useState(null);
  const [formData, setFormData] = useState({
    nom: '',
    description: '',
    localisation: '',
    capacite: '',
    equipements: '',
    tarif_jour: '',
    is_featured: false
  });
  const [selectedEquipments, setSelectedEquipments] = useState([]);
  const [customEquipments, setCustomEquipments] = useState('');
  const [uploadedImages, setUploadedImages] = useState([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [deleteLoading, setDeleteLoading] = useState(null);
  const [uploadLoading, setUploadLoading] = useState(false);

  useEffect(() => {
    fetchVillas();
  }, []);

  const fetchVillas = async () => {
    try {
      const response = await axios.get('/agency/villas');
      setVillas(response.data);
    } catch (err) {
      setError('Erreur lors du chargement des villas');
    } finally {
      setLoading(false);
    }
  };

  const onDrop = useCallback(async (acceptedFiles) => {
    setUploadLoading(true);
    setError('');
    
    try {
      for (const file of acceptedFiles) {
        // Validate file size (max 5MB)
        if (file.size > 5 * 1024 * 1024) {
          setError(`Le fichier ${file.name} est trop volumineux (max 5MB)`);
          continue;
        }

        const formData = new FormData();
        formData.append('file', file);

        try {
          const response = await axios.post('/agency/upload-image', formData, {
            headers: {
              'Content-Type': 'multipart/form-data',
            },
          });
          
          setUploadedImages(prev => [...prev, response.data.url]);
          console.log('Image uploaded:', response.data.url); // Debug log
          
          // Force a re-render to show the image immediately
          setTimeout(() => {
            setUploadedImages(current => [...current]);
          }, 100);
        } catch (err) {
          console.error('Upload error:', err); // Debug log
          setError(`Erreur lors du téléchargement de ${file.name}: ${err.response?.data?.detail || err.message}`);
        }
      }
    } finally {
      setUploadLoading(false);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.jpeg', '.jpg', '.png', '.webp']
    },
    multiple: true
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      // Combine selected equipments and custom equipments
      const allEquipments = [
        ...selectedEquipments,
        ...customEquipments.split(',').map(e => e.trim()).filter(e => e)
      ];

      const villaData = {
        ...formData,
        capacite: parseInt(formData.capacite),
        tarif_jour: parseFloat(formData.tarif_jour),
        equipements: allEquipments,
        photos: uploadedImages
      };

      if (editingVilla) {
        // Update existing villa
        await axios.put(`/agency/villas/${editingVilla.id}`, villaData);
        setSuccess('Villa modifiée avec succès !');
      } else {
        // Create new villa
        await axios.post('/agency/villas', villaData);
        setSuccess('Villa créée avec succès !');
      }

      // Reset form
      resetForm();
      fetchVillas();
    } catch (err) {
      setError(err.response?.data?.detail || 'Erreur lors de la sauvegarde');
    }
  };

  const resetForm = () => {
    setFormData({
      nom: '',
      description: '',
      localisation: '',
      capacite: '',
      equipements: '',
      tarif_jour: '',
      is_featured: false
    });
    setSelectedEquipments([]);
    setCustomEquipments('');
    setUploadedImages([]);
    setShowForm(false);
    setEditingVilla(null);
  };

  const handleEdit = async (villa) => {
    try {
      // Fetch full villa details
      const response = await axios.get(`/agency/villas/${villa.id}`);
      const villaData = response.data;
      
      // Populate form with villa data
      setFormData({
        nom: villaData.nom,
        description: villaData.description,
        localisation: villaData.localisation,
        capacite: villaData.capacite.toString(),
        equipements: '',
        tarif_jour: villaData.tarif_jour.toString(),
        is_featured: villaData.is_featured
      });

      // Separate predefined and custom equipments
      const predefinedEquipments = [
        'Piscine', 'Wifi', 'Climatisation', 'Chauffage', 'Barbecue', 'Jacuzzi',
        'Parking', 'Jardin', 'Terrasse', 'Balcon', 'Vue mer', 'Vue montagne',
        'Cuisine équipée', 'Lave-vaisselle', 'Lave-linge', 'Sèche-linge',
        'TV', 'Netflix', 'Sono/Musique', 'Billard', 'Baby-foot', 'Ping-pong',
        'Salle de sport', 'Sauna', 'Hammam', 'Cheminée', 'Alarme', 'Coffre-fort'
      ];

      const selected = villaData.equipements.filter(eq => predefinedEquipments.includes(eq));
      const custom = villaData.equipements.filter(eq => !predefinedEquipments.includes(eq));

      setSelectedEquipments(selected);
      setCustomEquipments(custom.join(', '));
      setUploadedImages(villaData.photos || []);
      setEditingVilla(villaData);
      setShowForm(true);
    } catch (err) {
      setError('Erreur lors du chargement de la villa');
    }
  };

  const handleDelete = async (villaId) => {
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer cette villa ?')) {
      return;
    }

    setDeleteLoading(villaId);
    try {
      await axios.delete(`/agency/villas/${villaId}`);
      setSuccess('Villa supprimée avec succès !');
      fetchVillas();
    } catch (err) {
      setError(err.response?.data?.detail || 'Erreur lors de la suppression');
    } finally {
      setDeleteLoading(null);
    }
  };

  const removeImage = (index) => {
    setUploadedImages(prev => prev.filter((_, i) => i !== index));
  };

  return (
    <div className="min-h-screen">
      <AgencyNavbar agencyInfo={agencyInfo} />
      
      <div className="container py-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h2>Gestion des Villas</h2>
            <p className="text-slate-600">Gérez votre catalogue de villas</p>
          </div>
          <button 
            onClick={() => {
              resetForm();
              setShowForm(!showForm);
            }}
            className="btn btn-primary"
          >
            + Nouvelle Villa
          </button>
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

        {/* Form */}
        {showForm && (
          <div className="card mb-8 fade-in">
            <div className="card-header">
              <h3 className="card-title">
                {editingVilla ? 'Modifier la Villa' : 'Nouvelle Villa'}
              </h3>
              {editingVilla && (
                <button 
                  onClick={resetForm}
                  className="btn btn-secondary text-sm"
                >
                  Annuler la modification
                </button>
              )}
            </div>

            <form onSubmit={handleSubmit}>
              <div className="grid grid-cols-2">
                <div className="form-group">
                  <label className="form-label">Nom de la villa</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.nom}
                    onChange={(e) => setFormData({...formData, nom: e.target.value})}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Localisation</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.localisation}
                    onChange={(e) => setFormData({...formData, localisation: e.target.value})}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Capacité (personnes)</label>
                  <input
                    type="number"
                    className="form-input"
                    value={formData.capacite}
                    onChange={(e) => setFormData({...formData, capacite: e.target.value})}
                    required
                    min="1"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Tarif par jour (€)</label>
                  <input
                    type="number"
                    step="0.01"
                    className="form-input"
                    value={formData.tarif_jour}
                    onChange={(e) => setFormData({...formData, tarif_jour: e.target.value})}
                    required
                    min="0"
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                  required
                  rows="4"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Équipements</label>
                
                {/* Pre-defined equipment options */}
                <div className="mb-4">
                  <div className="text-sm text-slate-600 mb-3">Sélectionnez les équipements disponibles :</div>
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      'Piscine', 'Wifi', 'Climatisation', 'Chauffage', 'Barbecue', 'Jacuzzi',
                      'Parking', 'Jardin', 'Terrasse', 'Balcon', 'Vue mer', 'Vue montagne',
                      'Cuisine équipée', 'Lave-vaisselle', 'Lave-linge', 'Sèche-linge',
                      'TV', 'Netflix', 'Sono/Musique', 'Billard', 'Baby-foot', 'Ping-pong',
                      'Salle de sport', 'Sauna', 'Hammam', 'Cheminée', 'Alarme', 'Coffre-fort'
                    ].map((equipment) => (
                      <label key={equipment} className="flex items-center gap-2 p-2 border rounded-lg hover:bg-slate-50 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectedEquipments.includes(equipment)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedEquipments([...selectedEquipments, equipment]);
                            } else {
                              setSelectedEquipments(selectedEquipments.filter(eq => eq !== equipment));
                            }
                          }}
                          className="rounded border-slate-300"
                        />
                        <span className="text-sm">{equipment}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Custom equipment input */}
                <div>
                  <label className="form-label text-sm">Équipements personnalisés (séparés par des virgules)</label>
                  <input
                    type="text"
                    className="form-input"
                    value={customEquipments}
                    onChange={(e) => setCustomEquipments(e.target.value)}
                    placeholder="Équipements spéciaux, Piano, Salle de jeux..."
                  />
                </div>

                {/* Preview of selected equipments */}
                {(selectedEquipments.length > 0 || customEquipments) && (
                  <div className="mt-3 p-3 bg-blue-50 rounded-lg">
                    <div className="text-sm text-blue-800 font-medium mb-2">Équipements sélectionnés :</div>
                    <div className="flex flex-wrap gap-2">
                      {selectedEquipments.map((eq, index) => (
                        <span key={index} className="bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-xs">
                          {eq}
                        </span>
                      ))}
                      {customEquipments.split(',').map(eq => eq.trim()).filter(eq => eq).map((eq, index) => (
                        <span key={`custom-${index}`} className="bg-green-100 text-green-800 px-2 py-1 rounded-full text-xs">
                          {eq}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="form-group">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={formData.is_featured}
                    onChange={(e) => setFormData({...formData, is_featured: e.target.checked})}
                  />
                  <span className="form-label mb-0">Villa mise en avant</span>
                </label>
              </div>

              {/* Image Upload */}
              <div className="form-group">
                <label className="form-label">Photos de la villa</label>
                <div 
                  {...getRootProps()} 
                  className={`dropzone ${isDragActive ? 'active' : ''} ${uploadLoading ? 'opacity-50' : ''}`}
                >
                  <input {...getInputProps()} />
                  {uploadLoading ? (
                    <div className="loading">
                      <div className="spinner"></div>
                      <p>Téléchargement en cours...</p>
                    </div>
                  ) : (
                    <p>
                      {isDragActive
                        ? "Déposez les images ici..."
                        : "Glissez-déposez des images ici, ou cliquez pour sélectionner"
                      }
                    </p>
                  )}
                  <div className="text-xs text-slate-500 mt-2">
                    Formats acceptés: JPG, PNG, WebP (max 5MB par image)
                  </div>
                </div>

                {uploadedImages.length > 0 && (
                  <div className="image-gallery">
                    {uploadedImages.map((imageUrl, index) => (
                      <div key={index} className="image-item">
                        <img 
                          src={imageUrl.startsWith('http') ? imageUrl : `${process.env.REACT_APP_BACKEND_URL}${imageUrl}`} 
                          alt={`Upload ${index + 1}`} 
                          onError={(e) => {
                            console.error('Image failed to load:', imageUrl);
                            e.target.style.display = 'none';
                          }}
                        />
                        <button
                          type="button"
                          className="delete-btn"
                          onClick={() => removeImage(index)}
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex gap-4">
                <button type="submit" className="btn btn-success">
                  {editingVilla ? 'Modifier la villa' : 'Créer la villa'}
                </button>
                <button 
                  type="button" 
                  onClick={resetForm}
                  className="btn btn-secondary"
                >
                  Annuler
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Villas List */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Mes Villas ({villas.length})</h3>
          </div>

          {loading ? (
            <div className="text-center py-8">
              <div className="loading">
                <div className="spinner"></div>
                Chargement...
              </div>
            </div>
          ) : villas.length === 0 ? (
            <div className="text-center py-8 text-slate-500">
              Aucune villa enregistrée
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6">
              {villas.map((villa) => (
                <div key={villa.id} className="border border-slate-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <h4 className="text-lg font-semibold">{villa.nom}</h4>
                        {villa.is_featured && (
                          <span className="bg-yellow-100 text-yellow-800 text-xs px-2 py-1 rounded-full">
                            ⭐ Mise en avant
                          </span>
                        )}
                      </div>
                      <p className="text-slate-600 mb-2">{villa.description}</p>
                      <div className="text-sm text-slate-500 mb-3">
                        <div>📍 {villa.localisation}</div>
                        <div>👥 {villa.capacite} personnes</div>
                        <div>💰 {villa.tarif_jour}€/jour</div>
                        {villa.equipements.length > 0 && (
                          <div className="mt-2">
                            <span className="font-medium">🏠 Équipements: </span>
                            <div className="flex flex-wrap gap-1 mt-1">
                              {villa.equipements.slice(0, 6).map((equipement, index) => (
                                <span key={index} className="bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-xs">
                                  {equipement}
                                </span>
                              ))}
                              {villa.equipements.length > 6 && (
                                <span className="bg-slate-100 text-slate-600 px-2 py-1 rounded-full text-xs">
                                  +{villa.equipements.length - 6} autres
                                </span>
                              )}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Action buttons */}
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleEdit(villa)}
                          className="btn btn-secondary text-sm px-3 py-1"
                          disabled={deleteLoading === villa.id}
                        >
                          ✏️ Modifier
                        </button>
                        <button
                          onClick={() => handleDelete(villa.id)}
                          className="btn btn-danger text-sm px-3 py-1"
                          disabled={deleteLoading === villa.id}
                        >
                          {deleteLoading === villa.id ? (
                            <div className="loading">
                              <div className="spinner"></div>
                              Suppression...
                            </div>
                          ) : (
                            <>🗑️ Supprimer</>
                          )}
                        </button>
                      </div>
                    </div>
                    
                    {villa.photos.length > 0 && (
                      <div className="flex gap-2 ml-4">
                        {villa.photos.slice(0, 3).map((photo, index) => (
                          <img
                            key={index}
                            src={photo.startsWith('http') ? photo : `${process.env.REACT_APP_BACKEND_URL}${photo}`}
                            onError={(e) => {
                              console.error('Villa image failed to load:', photo);
                              e.target.style.display = 'none';
                            }}
                            alt={villa.nom}
                            className="w-16 h-16 object-cover rounded"
                          />
                        ))}
                        {villa.photos.length > 3 && (
                          <div className="w-16 h-16 bg-slate-100 rounded flex items-center justify-center text-xs text-slate-500">
                            +{villa.photos.length - 3}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const ReservationManagement = ({ agencyInfo }) => {
  return (
    <div className="min-h-screen">
      <AgencyNavbar agencyInfo={agencyInfo} />
      
      <div className="container py-8">
        <div className="mb-8">
          <h2>Gestion des Réservations</h2>
          <p className="text-slate-600">Suivez et gérez les réservations de vos villas</p>
        </div>

        <div className="card text-center py-12">
          <div className="text-6xl mb-4">🏗️</div>
          <h3 className="card-title">Fonctionnalité en développement</h3>
          <p className="text-slate-600">
            La gestion des réservations sera bientôt disponible.
          </p>
        </div>
      </div>
    </div>
  );
};

const RepasServices = ({ agencyInfo }) => {
  const [activeSection, setActiveSection] = useState('repas');
  const [menus, setMenus] = useState([]);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const subMenus = [
    { id: 'repas', label: 'Liste des repas', icon: '🍽️' },
    { id: 'services', label: 'Liste des services', icon: '🔧' }
  ];

  // Form states
  const [showMenuForm, setShowMenuForm] = useState(false);
  const [showServiceForm, setShowServiceForm] = useState(false);
  const [editingMenu, setEditingMenu] = useState(null);
  const [editingService, setEditingService] = useState(null);

  const [menuForm, setMenuForm] = useState({
    nom: '',
    prix: '',
    description: '',
    type_repas: 'menu',
    image_url: ''
  });

  const [serviceForm, setServiceForm] = useState({
    nom: '',
    prix: '',
    description: '',
    prix_type: 'par_prestation'
  });

  useEffect(() => {
    fetchMenusAndServices();
  }, []);

  const fetchMenusAndServices = async () => {
    try {
      const [menusResponse, servicesResponse] = await Promise.all([
        axios.get('/agency/menus'),
        axios.get('/agency/services')
      ]);
      setMenus(menusResponse.data);
      setServices(servicesResponse.data);
    } catch (err) {
      setError('Erreur lors du chargement des données');
    } finally {
      setLoading(false);
    }
  };

  const handleMenuSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      const menuData = {
        ...menuForm,
        prix: parseFloat(menuForm.prix)
      };

      if (editingMenu) {
        await axios.put(`/agency/menus/${editingMenu.id}`, menuData);
        setSuccess('Repas modifié avec succès !');
      } else {
        await axios.post('/agency/menus', menuData);
        setSuccess('Repas ajouté avec succès !');
      }

      resetMenuForm();
      fetchMenusAndServices();
    } catch (err) {
      setError(err.response?.data?.detail || 'Erreur lors de la sauvegarde du repas');
    }
  };

  const handleServiceSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      const serviceData = {
        ...serviceForm,
        prix: parseFloat(serviceForm.prix)
      };

      if (editingService) {
        await axios.put(`/agency/services/${editingService.id}`, serviceData);
        setSuccess('Service modifié avec succès !');
      } else {
        await axios.post('/agency/services', serviceData);
        setSuccess('Service ajouté avec succès !');
      }

      resetServiceForm();
      fetchMenusAndServices();
    } catch (err) {
      setError(err.response?.data?.detail || 'Erreur lors de la sauvegarde du service');
    }
  };

  const resetMenuForm = () => {
    setMenuForm({
      nom: '',
      prix: '',
      description: '',
      type_repas: 'menu',
      image_url: ''
    });
    setEditingMenu(null);
    setShowMenuForm(false);
  };

  const resetServiceForm = () => {
    setServiceForm({
      nom: '',
      prix: '',
      description: '',
      prix_type: 'par_prestation'
    });
    setEditingService(null);
    setShowServiceForm(false);
  };

  const handleEditMenu = (menu) => {
    setMenuForm({
      nom: menu.nom,
      prix: menu.prix.toString(),
      description: menu.description,
      type_repas: menu.type_repas,
      image_url: menu.image_url || ''
    });
    setEditingMenu(menu);
    setShowMenuForm(true);
  };

  const handleEditService = (service) => {
    setServiceForm({
      nom: service.nom,
      prix: service.prix.toString(),
      description: service.description,
      prix_type: service.prix_type
    });
    setEditingService(service);
    setShowServiceForm(true);
  };

  const handleDeleteMenu = async (menuId) => {
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer ce repas ?')) return;

    try {
      await axios.delete(`/agency/menus/${menuId}`);
      setSuccess('Repas supprimé avec succès !');
      fetchMenusAndServices();
    } catch (err) {
      setError('Erreur lors de la suppression du repas');
    }
  };

  const handleDeleteService = async (serviceId) => {
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer ce service ?')) return;

    try {
      await axios.delete(`/agency/services/${serviceId}`);
      setSuccess('Service supprimé avec succès !');
      fetchMenusAndServices();
    } catch (err) {
      setError('Erreur lors de la suppression du service');
    }
  };

  const handleImageUpload = async (file) => {
    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await axios.post('/agency/upload-image', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      setMenuForm(prev => ({ ...prev, image_url: response.data.url }));
      setSuccess('Image uploadée avec succès !');
    } catch (err) {
      setError('Erreur lors de l\'upload de l\'image');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen">
        <AgencyNavbar agencyInfo={agencyInfo} />
        <div className="flex items-center justify-center py-12">
          <div className="loading">
            <div className="spinner"></div>
            Chargement...
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <AgencyNavbar agencyInfo={agencyInfo} />
      
      <div className="container py-8">
        <div className="mb-8">
          <h2>Repas et Services</h2>
          <p className="text-slate-600">Gérez les repas et services proposés à vos clients</p>
        </div>

        {error && <div className="alert alert-error mb-6">{error}</div>}
        {success && <div className="alert alert-success mb-6">{success}</div>}

        {/* Action Buttons */}
        <div className="flex gap-4 mb-8">
          <button
            onClick={() => {
              resetMenuForm();
              setShowMenuForm(true);
            }}
            className="btn btn-primary"
          >
            🍽️ Ajouter un Repas
          </button>
          <button
            onClick={() => {
              resetServiceForm();
              setShowServiceForm(true);
            }}
            className="btn btn-success"
          >
            🔧 Ajouter un Service
          </button>
        </div>

        {/* Menu Form */}
        {showMenuForm && (
          <div className="card mb-8 fade-in">
            <div className="card-header">
              <h3 className="card-title">
                {editingMenu ? 'Modifier le Repas' : 'Nouveau Repas'}
              </h3>
              <button
                onClick={resetMenuForm}
                className="btn btn-secondary text-sm"
              >
                Annuler
              </button>
            </div>

            <form onSubmit={handleMenuSubmit}>
              <div className="grid grid-cols-2 gap-4">
                <div className="form-group">
                  <label className="form-label">Nom du repas</label>
                  <input
                    type="text"
                    className="form-input"
                    value={menuForm.nom}
                    onChange={(e) => setMenuForm({...menuForm, nom: e.target.value})}
                    required
                    placeholder="Menu Gastronomique"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Type de repas</label>
                  <select
                    className="form-select"
                    value={menuForm.type_repas}
                    onChange={(e) => setMenuForm({...menuForm, type_repas: e.target.value})}
                  >
                    <option value="menu">Menu</option>
                    <option value="diner">Dîner</option>
                    <option value="collation">Collation</option>
                    <option value="repas_anniversaire">Repas d'anniversaire</option>
                    <option value="buffet">Buffet</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Prix par personne (€)</label>
                <input
                  type="number"
                  step="0.01"
                  className="form-input"
                  value={menuForm.prix}
                  onChange={(e) => setMenuForm({...menuForm, prix: e.target.value})}
                  required
                  min="0"
                  placeholder="25.00"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Description détaillée du repas</label>
                <textarea
                  className="form-textarea"
                  rows="6"
                  value={menuForm.description}
                  onChange={(e) => setMenuForm({...menuForm, description: e.target.value})}
                  required
                  placeholder="Entrée: Salade César&#10;Plat principal: Filet de saumon grillé avec légumes&#10;Dessert: Tarte au chocolat&#10;Boissons: 2 boissons par personne au choix"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Image du repas</label>
                {menuForm.image_url && (
                  <div className="mb-3">
                    <img 
                      src={menuForm.image_url.startsWith('http') ? menuForm.image_url : `${process.env.REACT_APP_BACKEND_URL}${menuForm.image_url}`}
                      alt="Aperçu du repas" 
                      className="w-32 h-32 object-cover rounded-lg"
                    />
                  </div>
                )}
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => e.target.files[0] && handleImageUpload(e.target.files[0])}
                  className="form-input"
                />
                <div className="text-sm text-slate-500 mt-1">
                  Ajoutez une photo représentative du repas
                </div>
              </div>

              <div className="flex gap-4">
                <button type="submit" className="btn btn-success">
                  {editingMenu ? 'Modifier le repas' : 'Ajouter le repas'}
                </button>
                <button type="button" onClick={resetMenuForm} className="btn btn-secondary">
                  Annuler
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Service Form */}
        {showServiceForm && (
          <div className="card mb-8 fade-in">
            <div className="card-header">
              <h3 className="card-title">
                {editingService ? 'Modifier le Service' : 'Nouveau Service'}
              </h3>
              <button
                onClick={resetServiceForm}
                className="btn btn-secondary text-sm"
              >
                Annuler
              </button>
            </div>

            <form onSubmit={handleServiceSubmit}>
              <div className="grid grid-cols-2 gap-4">
                <div className="form-group">
                  <label className="form-label">Nom du service</label>
                  <input
                    type="text"
                    className="form-input"
                    value={serviceForm.nom}
                    onChange={(e) => setServiceForm({...serviceForm, nom: e.target.value})}
                    required
                    placeholder="Décoration d'anniversaire"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Type de prix</label>
                  <select
                    className="form-select"
                    value={serviceForm.prix_type}
                    onChange={(e) => setServiceForm({...serviceForm, prix_type: e.target.value})}
                  >
                    <option value="par_prestation">Prix par prestation</option>
                    <option value="par_jour">Prix par jour</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">
                  Prix {serviceForm.prix_type === 'par_jour' ? 'par jour' : 'par prestation'} (€)
                </label>
                <input
                  type="number"
                  step="0.01"
                  className="form-input"
                  value={serviceForm.prix}
                  onChange={(e) => setServiceForm({...serviceForm, prix: e.target.value})}
                  required
                  min="0"
                  placeholder="150.00"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Description du service</label>
                <textarea
                  className="form-textarea"
                  rows="5"
                  value={serviceForm.description}
                  onChange={(e) => setServiceForm({...serviceForm, description: e.target.value})}
                  required
                  placeholder="Décoration complète avec thème personnalisé (ballons, guirlandes, centre de table)..."
                />
              </div>

              <div className="flex gap-4">
                <button type="submit" className="btn btn-success">
                  {editingService ? 'Modifier le service' : 'Ajouter le service'}
                </button>
                <button type="button" onClick={resetServiceForm} className="btn btn-secondary">
                  Annuler
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Lists */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Menus List */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Repas ({menus.length})</h3>
            </div>

            {menus.length === 0 ? (
              <div className="text-center py-8 text-slate-500">
                Aucun repas ajouté
              </div>
            ) : (
              <div className="space-y-4">
                {menus.map((menu) => (
                  <div key={menu.id} className="border border-slate-200 rounded-lg p-4">
                    <div className="flex justify-between items-start mb-2">
                      <div className="flex-1">
                        <h4 className="font-semibold text-lg">{menu.nom}</h4>
                        <div className="text-sm text-slate-500 mb-2">
                          <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-xs mr-2">
                            {menu.type_repas.replace('_', ' ')}
                          </span>
                          <span className="font-medium text-green-600">{menu.prix}€/personne</span>
                        </div>
                        <p className="text-slate-600 text-sm whitespace-pre-line">{menu.description}</p>
                      </div>
                      
                      {menu.image_url && (
                        <img
                          src={menu.image_url.startsWith('http') ? menu.image_url : `${process.env.REACT_APP_BACKEND_URL}${menu.image_url}`}
                          alt={menu.nom}
                          className="w-16 h-16 object-cover rounded ml-4"
                        />
                      )}
                    </div>
                    
                    <div className="flex gap-2 mt-3">
                      <button
                        onClick={() => handleEditMenu(menu)}
                        className="btn btn-secondary text-sm px-3 py-1"
                      >
                        ✏️ Modifier
                      </button>
                      <button
                        onClick={() => handleDeleteMenu(menu.id)}
                        className="btn btn-danger text-sm px-3 py-1"
                      >
                        🗑️ Supprimer
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Services List */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Services ({services.length})</h3>
            </div>

            {services.length === 0 ? (
              <div className="text-center py-8 text-slate-500">
                Aucun service ajouté
              </div>
            ) : (
              <div className="space-y-4">
                {services.map((service) => (
                  <div key={service.id} className="border border-slate-200 rounded-lg p-4">
                    <div className="mb-2">
                      <h4 className="font-semibold text-lg">{service.nom}</h4>
                      <div className="text-sm text-slate-500 mb-2">
                        <span className="bg-green-100 text-green-800 px-2 py-1 rounded-full text-xs mr-2">
                          {service.prix_type.replace('_', ' ')}
                        </span>
                        <span className="font-medium text-green-600">{service.prix}€</span>
                      </div>
                      <p className="text-slate-600 text-sm">{service.description}</p>
                    </div>
                    
                    <div className="flex gap-2 mt-3">
                      <button
                        onClick={() => handleEditService(service)}
                        className="btn btn-secondary text-sm px-3 py-1"
                      >
                        ✏️ Modifier
                      </button>
                      <button
                        onClick={() => handleDeleteService(service.id)}
                        className="btn btn-danger text-sm px-3 py-1"
                      >
                        🗑️ Supprimer
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const VitrineCustomization = ({ agencyInfo }) => {
  const [activeTab, setActiveTab] = useState('general');
  const [loading, setLoading] = useState(false);
  const [publishLoading, setPublishLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [vitrineLinks, setVitrineLinks] = useState({ vitrine_url: '', preview_url: '' });
  const [isPublished, setIsPublished] = useState(agencyInfo?.is_vitrine_published || false);
  
  const [vitrineData, setVitrineData] = useState({
    logo_url: agencyInfo?.logo_url || '',
    slider_images: agencyInfo?.slider_images || [],
    custom_message: agencyInfo?.custom_message || '',
    custom_message_images: agencyInfo?.custom_message_images || [],
    testimonials: agencyInfo?.testimonials || [],
    footer_info: agencyInfo?.footer_info || {
      description: '',
      address: agencyInfo?.adresse || '',
      phone: agencyInfo?.telephone || '',
      email: agencyInfo?.email || '',
      social_media: {
        facebook: '',
        instagram: '',
        twitter: ''
      }
    },
    contact_info: agencyInfo?.contact_info || {
      description: '',
      map_embed: '',
      additional_info: ''
    },
    featured_villa_order: agencyInfo?.featured_villa_order || []
  });

  const [newTestimonial, setNewTestimonial] = useState({
    client_name: '',
    client_location: '',
    rating: 5,
    comment: '',
    date: ''
  });

  const tabs = [
    { id: 'general', label: 'Général', icon: '🏠' },
    { id: 'publication', label: 'Publication', icon: '🌐' },
    { id: 'slider', label: 'Slider', icon: '🖼️' },
    { id: 'message', label: 'Message', icon: '💬' },
    { id: 'testimonials', label: 'Avis Clients', icon: '⭐' },
    { id: 'footer', label: 'Footer', icon: '📄' },
    { id: 'contact', label: 'Contact', icon: '📧' }
  ];

  // Fetch vitrine links on component mount
  useEffect(() => {
    fetchVitrineLinks();
  }, []);

  const fetchVitrineLinks = async () => {
    try {
      const response = await axios.get('/agency/vitrine/link');
      setVitrineLinks(response.data);
    } catch (err) {
      console.error('Error fetching vitrine links:', err);
    }
  };

  const handleSave = async () => {
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      await axios.put('/agency/vitrine', vitrineData);
      setSuccess('Personnalisation sauvegardée avec succès !');
    } catch (err) {
      setError(err.response?.data?.detail || 'Erreur lors de la sauvegarde');
    } finally {
      setLoading(false);
    }
  };

  const handleImageUpload = async (file, section) => {
    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await axios.post('/agency/upload-image', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      if (section === 'logo') {
        setVitrineData(prev => ({ ...prev, logo_url: response.data.url }));
      } else if (section === 'slider') {
        setVitrineData(prev => ({ 
          ...prev, 
          slider_images: [...prev.slider_images, response.data.url] 
        }));
      } else if (section === 'message') {
        setVitrineData(prev => ({ 
          ...prev, 
          custom_message_images: [...prev.custom_message_images, response.data.url] 
        }));
      }

      setSuccess('Image uploadée avec succès !');
    } catch (err) {
      setError('Erreur lors de l\'upload de l\'image');
    }
  };

  const handlePublishToggle = async () => {
    setPublishLoading(true);
    setError('');
    setSuccess('');

    try {
      const endpoint = isPublished ? '/agency/vitrine/unpublish' : '/agency/vitrine/publish';
      await axios.post(endpoint);
      setIsPublished(!isPublished);
      setSuccess(isPublished ? 'Vitrine dépubliée avec succès !' : 'Vitrine publiée avec succès !');
    } catch (err) {
      setError(err.response?.data?.detail || 'Erreur lors de la publication');
    } finally {
      setPublishLoading(false);
    }
  };

  const handlePreview = () => {
    if (vitrineLinks.preview_url) {
      window.open(vitrineLinks.preview_url, '_blank');
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text).then(() => {
      setSuccess('Lien copié dans le presse-papiers !');
    });
  };

  const addTestimonial = async () => {
    if (!newTestimonial.client_name || !newTestimonial.comment) {
      setError('Nom du client et commentaire sont requis');
      return;
    }

    try {
      const response = await axios.post('/agency/testimonials', newTestimonial);
      setVitrineData(prev => ({
        ...prev,
        testimonials: [...prev.testimonials, response.data.testimonial]
      }));
      setNewTestimonial({
        client_name: '',
        client_location: '',
        rating: 5,
        comment: '',
        date: ''
      });
      setSuccess('Avis client ajouté avec succès !');
    } catch (err) {
      setError('Erreur lors de l\'ajout de l\'avis');
    }
  };

  const deleteTestimonial = async (testimonialId) => {
    try {
      await axios.delete(`/agency/testimonials/${testimonialId}`);
      setVitrineData(prev => ({
        ...prev,
        testimonials: prev.testimonials.filter(t => t.id !== testimonialId)
      }));
      setSuccess('Avis supprimé avec succès !');
    } catch (err) {
      setError('Erreur lors de la suppression');
    }
  };

  const removeImage = (index, section) => {
    if (section === 'slider') {
      setVitrineData(prev => ({
        ...prev,
        slider_images: prev.slider_images.filter((_, i) => i !== index)
      }));
    } else if (section === 'message') {
      setVitrineData(prev => ({
        ...prev,
        custom_message_images: prev.custom_message_images.filter((_, i) => i !== index)
      }));
    }
  };

  return (
    <div className="min-h-screen">
      <AgencyNavbar agencyInfo={agencyInfo} />
      
      <div className="container py-8">
        <div className="mb-8">
          <h2>Personnalisation de la Vitrine</h2>
          <p className="text-slate-600">Personnalisez l'apparence de votre site vitrine</p>
        </div>

        {error && <div className="alert alert-error mb-6">{error}</div>}
        {success && <div className="alert alert-success mb-6">{success}</div>}

        <div className="card">
          {/* Tabs Navigation */}
          <div className="border-b border-slate-200 mb-6">
            <div className="flex space-x-8 overflow-x-auto">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 py-4 px-2 border-b-2 font-medium text-sm whitespace-nowrap ${
                    activeTab === tab.id
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-slate-500 hover:text-slate-700'
                  }`}
                >
                  <span>{tab.icon}</span>
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Tab Content */}
          <div className="space-y-6">
            {activeTab === 'general' && (
              <div>
                <h3 className="text-lg font-semibold mb-4">Paramètres Généraux</h3>
                
                <div className="form-group">
                  <label className="form-label">Logo de l'agence</label>
                  {vitrineData.logo_url && (
                    <div className="mb-3">
                      <img 
                        src={vitrineData.logo_url.startsWith('http') ? vitrineData.logo_url : `${process.env.REACT_APP_BACKEND_URL}${vitrineData.logo_url}`}
                        alt="Logo actuel" 
                        className="w-32 h-32 object-contain border rounded-lg"
                      />
                    </div>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => e.target.files[0] && handleImageUpload(e.target.files[0], 'logo')}
                    className="form-input"
                  />
                  <div className="text-sm text-slate-500 mt-1">
                    Format recommandé : PNG avec fond transparent, 200x200px
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'publication' && (
              <div>
                <h3 className="text-lg font-semibold mb-4">Gestion de la Publication</h3>
                
                {/* Publication Status */}
                <div className="bg-slate-50 rounded-lg p-6 mb-6">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h4 className="font-medium text-lg">Statut de votre vitrine</h4>
                      <p className="text-slate-600">
                        {isPublished 
                          ? 'Votre vitrine est actuellement visible par vos clients'
                          : 'Votre vitrine est en mode brouillon, non visible publiquement'
                        }
                      </p>
                    </div>
                    <div className={`px-4 py-2 rounded-full text-sm font-medium ${
                      isPublished 
                        ? 'bg-green-100 text-green-800'
                        : 'bg-yellow-100 text-yellow-800'
                    }`}>
                      {isPublished ? '🟢 Publiée' : '🟡 Brouillon'}
                    </div>
                  </div>
                  
                  <div className="flex gap-3">
                    <button
                      onClick={handlePublishToggle}
                      className={`btn ${isPublished ? 'btn-secondary' : 'btn-success'}`}
                      disabled={publishLoading}
                    >
                      {publishLoading ? (
                        <div className="loading">
                          <div className="spinner"></div>
                          {isPublished ? 'Dépublication...' : 'Publication...'}
                        </div>
                      ) : (
                        <>
                          {isPublished ? '📤 Dépublier' : '🚀 Publier'}
                        </>
                      )}
                    </button>
                    
                    <button
                      onClick={handlePreview}
                      className="btn btn-primary"
                      disabled={!vitrineLinks.preview_url}
                    >
                      👁️ Prévisualiser
                    </button>
                  </div>
                </div>

                {/* Vitrine Links */}
                <div className="space-y-4">
                  <div>
                    <h4 className="font-medium mb-3">🔗 Lien de votre vitrine</h4>
                    <div className="bg-white border border-slate-200 rounded-lg p-4">
                      <div className="flex items-center gap-3">
                        <input
                          type="text"
                          value={vitrineLinks.vitrine_url}
                          readOnly
                          className="form-input flex-1 bg-slate-50"
                        />
                        <button
                          onClick={() => copyToClipboard(vitrineLinks.vitrine_url)}
                          className="btn btn-secondary text-sm px-3 py-2"
                        >
                          📋 Copier
                        </button>
                        {isPublished && (
                          <button
                            onClick={() => window.open(vitrineLinks.vitrine_url, '_blank')}
                            className="btn btn-primary text-sm px-3 py-2"
                          >
                            🌐 Ouvrir
                          </button>
                        )}
                      </div>
                      <div className="text-sm text-slate-500 mt-2">
                        {isPublished 
                          ? 'Partagez ce lien avec vos clients pour qu\'ils accèdent à votre vitrine'
                          : 'Ce lien sera accessible après publication'
                        }
                      </div>
                    </div>
                  </div>

                  <div>
                    <h4 className="font-medium mb-3">🔍 Lien de prévisualisation</h4>
                    <div className="bg-white border border-slate-200 rounded-lg p-4">
                      <div className="flex items-center gap-3">
                        <input
                          type="text"
                          value={vitrineLinks.preview_url}
                          readOnly
                          className="form-input flex-1 bg-slate-50"
                        />
                        <button
                          onClick={() => copyToClipboard(vitrineLinks.preview_url)}
                          className="btn btn-secondary text-sm px-3 py-2"
                        >
                          📋 Copier
                        </button>
                        <button
                          onClick={handlePreview}
                          className="btn btn-primary text-sm px-3 py-2"
                        >
                          👁️ Prévisualiser
                        </button>
                      </div>
                      <div className="text-sm text-slate-500 mt-2">
                        Utilisez ce lien pour prévisualiser votre vitrine avant publication
                      </div>
                    </div>
                  </div>
                </div>

                {/* Instructions */}
                <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
                  <h4 className="font-medium text-blue-900 mb-2">📋 Instructions</h4>
                  <ul className="text-sm text-blue-800 space-y-1">
                    <li>• <strong>Prévisualisation :</strong> Testez votre vitrine avant de la rendre publique</li>
                    <li>• <strong>Publication :</strong> Rendez votre vitrine accessible à vos clients</li>
                    <li>• <strong>Partage :</strong> Copiez et partagez le lien avec vos clients</li>
                    <li>• <strong>Modification :</strong> Vous pouvez modifier votre vitrine même après publication</li>
                  </ul>
                </div>
              </div>
            )}

            {activeTab === 'slider' && (
              <div>
                <h3 className="text-lg font-semibold mb-4">Images du Slider</h3>
                
                <div className="form-group">
                  <label className="form-label">Ajouter des images au slider</label>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={(e) => {
                      Array.from(e.target.files).forEach(file => 
                        handleImageUpload(file, 'slider')
                      );
                    }}
                    className="form-input"
                  />
                  <div className="text-sm text-slate-500 mt-1">
                    Format recommandé : JPG/PNG, 1920x800px pour un meilleur rendu
                  </div>
                </div>

                {vitrineData.slider_images.length > 0 && (
                  <div className="mt-4">
                    <h4 className="font-medium mb-3">Images actuelles du slider</h4>
                    <div className="grid grid-cols-3 gap-4">
                      {vitrineData.slider_images.map((image, index) => (
                        <div key={index} className="relative">
                          <img
                            src={image.startsWith('http') ? image : `${process.env.REACT_APP_BACKEND_URL}${image}`}
                            alt={`Slider ${index + 1}`}
                            className="w-full h-32 object-cover rounded-lg"
                          />
                          <button
                            onClick={() => removeImage(index, 'slider')}
                            className="absolute top-2 right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-sm hover:bg-red-600"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'message' && (
              <div>
                <h3 className="text-lg font-semibold mb-4">Message Personnalisé</h3>
                
                <div className="form-group">
                  <label className="form-label">Texte du message</label>
                  <textarea
                    className="form-textarea"
                    rows="6"
                    value={vitrineData.custom_message}
                    onChange={(e) => setVitrineData(prev => ({
                      ...prev,
                      custom_message: e.target.value
                    }))}
                    placeholder="Écrivez votre message de bienvenue ou vos informations spéciales..."
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Images pour accompagner le message</label>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={(e) => {
                      Array.from(e.target.files).forEach(file => 
                        handleImageUpload(file, 'message')
                      );
                    }}
                    className="form-input"
                  />
                </div>

                {vitrineData.custom_message_images.length > 0 && (
                  <div className="mt-4">
                    <h4 className="font-medium mb-3">Images du message</h4>
                    <div className="grid grid-cols-4 gap-3">
                      {vitrineData.custom_message_images.map((image, index) => (
                        <div key={index} className="relative">
                          <img
                            src={image.startsWith('http') ? image : `${process.env.REACT_APP_BACKEND_URL}${image}`}
                            alt={`Message ${index + 1}`}
                            className="w-full h-24 object-cover rounded-lg"
                          />
                          <button
                            onClick={() => removeImage(index, 'message')}
                            className="absolute top-1 right-1 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs hover:bg-red-600"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'testimonials' && (
              <div>
                <h3 className="text-lg font-semibold mb-4">Avis Clients</h3>
                
                {/* Add new testimonial form */}
                <div className="bg-slate-50 rounded-lg p-4 mb-6">
                  <h4 className="font-medium mb-3">Ajouter un nouvel avis</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="form-group mb-0">
                      <label className="form-label">Nom du client</label>
                      <input
                        type="text"
                        className="form-input"
                        value={newTestimonial.client_name}
                        onChange={(e) => setNewTestimonial(prev => ({
                          ...prev,
                          client_name: e.target.value
                        }))}
                        placeholder="Marie Dupont"
                      />
                    </div>
                    <div className="form-group mb-0">
                      <label className="form-label">Localisation (optionnel)</label>
                      <input
                        type="text"
                        className="form-input"
                        value={newTestimonial.client_location}
                        onChange={(e) => setNewTestimonial(prev => ({
                          ...prev,
                          client_location: e.target.value
                        }))}
                        placeholder="Paris, France"
                      />
                    </div>
                  </div>
                  
                  <div className="form-group">
                    <label className="form-label">Note (sur 5)</label>
                    <select
                      className="form-select"
                      value={newTestimonial.rating}
                      onChange={(e) => setNewTestimonial(prev => ({
                        ...prev,
                        rating: parseInt(e.target.value)
                      }))}
                    >
                      {[5, 4, 3, 2, 1].map(rating => (
                        <option key={rating} value={rating}>
                          {rating} étoile{rating > 1 ? 's' : ''} {'⭐'.repeat(rating)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Commentaire</label>
                    <textarea
                      className="form-textarea"
                      rows="3"
                      value={newTestimonial.comment}
                      onChange={(e) => setNewTestimonial(prev => ({
                        ...prev,
                        comment: e.target.value
                      }))}
                      placeholder="Excellent service, villa magnifique..."
                    />
                  </div>

                  <button
                    onClick={addTestimonial}
                    className="btn btn-primary"
                  >
                    Ajouter l'avis
                  </button>
                </div>

                {/* Existing testimonials */}
                {vitrineData.testimonials.length > 0 ? (
                  <div>
                    <h4 className="font-medium mb-3">Avis existants ({vitrineData.testimonials.length})</h4>
                    <div className="space-y-4">
                      {vitrineData.testimonials.map((testimonial) => (
                        <div key={testimonial.id} className="border border-slate-200 rounded-lg p-4">
                          <div className="flex justify-between items-start mb-2">
                            <div>
                              <div className="font-medium">{testimonial.client_name}</div>
                              {testimonial.client_location && (
                                <div className="text-sm text-slate-500">{testimonial.client_location}</div>
                              )}
                            </div>
                            <div className="flex items-center gap-2">
                              <div className="text-yellow-500">
                                {'⭐'.repeat(testimonial.rating)}
                              </div>
                              <button
                                onClick={() => deleteTestimonial(testimonial.id)}
                                className="text-red-500 hover:text-red-700"
                              >
                                🗑️
                              </button>
                            </div>
                          </div>
                          <p className="text-slate-700">{testimonial.comment}</p>
                          <div className="text-xs text-slate-400 mt-2">
                            {testimonial.date}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-8 text-slate-500">
                    Aucun avis client ajouté
                  </div>
                )}
              </div>
            )}

            {activeTab === 'footer' && (
              <div>
                <h3 className="text-lg font-semibold mb-4">Personnalisation du Footer</h3>
                
                <div className="space-y-4">
                  <div className="form-group">
                    <label className="form-label">Description de l'agence</label>
                    <textarea
                      className="form-textarea"
                      rows="3"
                      value={vitrineData.footer_info.description}
                      onChange={(e) => setVitrineData(prev => ({
                        ...prev,
                        footer_info: {
                          ...prev.footer_info,
                          description: e.target.value
                        }
                      }))}
                      placeholder="Spécialisés dans la location de villas d'exception..."
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="form-group">
                      <label className="form-label">Adresse</label>
                      <input
                        type="text"
                        className="form-input"
                        value={vitrineData.footer_info.address}
                        onChange={(e) => setVitrineData(prev => ({
                          ...prev,
                          footer_info: {
                            ...prev.footer_info,
                            address: e.target.value
                          }
                        }))}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Téléphone</label>
                      <input
                        type="text"
                        className="form-input"
                        value={vitrineData.footer_info.phone}
                        onChange={(e) => setVitrineData(prev => ({
                          ...prev,
                          footer_info: {
                            ...prev.footer_info,
                            phone: e.target.value
                          }
                        }))}
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Email</label>
                    <input
                      type="email"
                      className="form-input"
                      value={vitrineData.footer_info.email}
                      onChange={(e) => setVitrineData(prev => ({
                        ...prev,
                        footer_info: {
                          ...prev.footer_info,
                          email: e.target.value
                        }
                      }))}
                    />
                  </div>

                  <div className="border-t pt-4">
                    <h4 className="font-medium mb-3">Réseaux sociaux</h4>
                    <div className="grid grid-cols-3 gap-4">
                      <div className="form-group">
                        <label className="form-label">Facebook</label>
                        <input
                          type="url"
                          className="form-input"
                          value={vitrineData.footer_info.social_media?.facebook || ''}
                          onChange={(e) => setVitrineData(prev => ({
                            ...prev,
                            footer_info: {
                              ...prev.footer_info,
                              social_media: {
                                ...prev.footer_info.social_media,
                                facebook: e.target.value
                              }
                            }
                          }))}
                          placeholder="https://facebook.com/votre-page"
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Instagram</label>
                        <input
                          type="url"
                          className="form-input"
                          value={vitrineData.footer_info.social_media?.instagram || ''}
                          onChange={(e) => setVitrineData(prev => ({
                            ...prev,
                            footer_info: {
                              ...prev.footer_info,
                              social_media: {
                                ...prev.footer_info.social_media,
                                instagram: e.target.value
                              }
                            }
                          }))}
                          placeholder="https://instagram.com/votre-compte"
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Twitter</label>
                        <input
                          type="url"
                          className="form-input"
                          value={vitrineData.footer_info.social_media?.twitter || ''}
                          onChange={(e) => setVitrineData(prev => ({
                            ...prev,
                            footer_info: {
                              ...prev.footer_info,
                              social_media: {
                                ...prev.footer_info.social_media,
                                twitter: e.target.value
                              }
                            }
                          }))}
                          placeholder="https://twitter.com/votre-compte"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'contact' && (
              <div>
                <h3 className="text-lg font-semibold mb-4">Page de Contact</h3>
                
                <div className="space-y-4">
                  <div className="form-group">
                    <label className="form-label">Description de la page contact</label>
                    <textarea
                      className="form-textarea"
                      rows="4"
                      value={vitrineData.contact_info.description}
                      onChange={(e) => setVitrineData(prev => ({
                        ...prev,
                        contact_info: {
                          ...prev.contact_info,
                          description: e.target.value
                        }
                      }))}
                      placeholder="Nous sommes à votre disposition pour répondre à toutes vos questions..."
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Code d'intégration Google Maps (optionnel)</label>
                    <textarea
                      className="form-textarea"
                      rows="3"
                      value={vitrineData.contact_info.map_embed}
                      onChange={(e) => setVitrineData(prev => ({
                        ...prev,
                        contact_info: {
                          ...prev.contact_info,
                          map_embed: e.target.value
                        }
                      }))}
                      placeholder='<iframe src="https://www.google.com/maps/embed?..." width="600" height="450" style="border:0;" allowfullscreen></iframe>'
                    />
                    <div className="text-sm text-slate-500 mt-1">
                      Allez sur Google Maps, trouvez votre adresse, cliquez sur "Partager" puis "Intégrer une carte"
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Informations supplémentaires</label>
                    <textarea
                      className="form-textarea"
                      rows="3"
                      value={vitrineData.contact_info.additional_info}
                      onChange={(e) => setVitrineData(prev => ({
                        ...prev,
                        contact_info: {
                          ...prev.contact_info,
                          additional_info: e.target.value
                        }
                      }))}
                      placeholder="Horaires d'ouverture, instructions particulières..."
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Save Button */}
          <div className="border-t pt-6 mt-8">
            <div className="flex justify-end">
              <button
                onClick={handleSave}
                className="btn btn-success"
                disabled={loading}
              >
                {loading ? (
                  <div className="loading">
                    <div className="spinner"></div>
                    Sauvegarde...
                  </div>
                ) : (
                  'Sauvegarder les modifications'
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AgencyAdmin;