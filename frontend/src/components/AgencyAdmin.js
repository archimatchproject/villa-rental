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

const VitrineCustomization = ({ agencyInfo }) => {
  return (
    <div className="min-h-screen">
      <AgencyNavbar agencyInfo={agencyInfo} />
      
      <div className="container py-8">
        <div className="mb-8">
          <h2>Personnalisation de la Vitrine</h2>
          <p className="text-slate-600">Personnalisez l'apparence de votre site vitrine</p>
        </div>

        <div className="card text-center py-12">
          <div className="text-6xl mb-4">🎨</div>
          <h3 className="card-title">Fonctionnalité en développement</h3>
          <p className="text-slate-600">
            La personnalisation de la vitrine sera bientôt disponible.
          </p>
        </div>
      </div>
    </div>
  );
};

export default AgencyAdmin;