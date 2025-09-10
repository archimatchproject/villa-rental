import React, { useState, useEffect } from 'react';
import { Routes, Route, Link, useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';

// Image Slider Component
const ImageSlider = ({ images, agencyName }) => {
  const [currentIndex, setCurrentIndex] = useState(0);

  // Safety check
  if (!images || images.length === 0) {
    return (
      <div className="hero">
        <div className="container">
          <div className="hero-content">
            <h1 className="hero-title">{agencyName || 'Villa Rental'}</h1>
            <p className="hero-subtitle">
              Des villas d'exception pour vos événements les plus mémorables
            </p>
          </div>
        </div>
      </div>
    );
  }

  useEffect(() => {
    if (images.length > 1) {
      const interval = setInterval(() => {
        setCurrentIndex((prev) => (prev + 1) % images.length);
      }, 5000); // Change image every 5 seconds

      return () => clearInterval(interval);
    }
  }, [images.length]);

  const goToSlide = (index) => {
    setCurrentIndex(index);
  };

  const goToPrevious = () => {
    setCurrentIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  };

  const goToNext = () => {
    setCurrentIndex((prev) => (prev + 1) % images.length);
  };

  return (
    <div className="relative h-96 md:h-[500px] overflow-hidden">
      {/* Images */}
      <div className="relative h-full">
        {images.map((image, index) => (
          <div
            key={index}
            className={`absolute inset-0 transition-opacity duration-1000 ${
              index === currentIndex ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <img
              src={image.startsWith('http') ? image : `${process.env.REACT_APP_BACKEND_URL}${image}`}
              alt={`${agencyName} - Image ${index + 1}`}
              className="w-full h-full object-cover"
            />
            {/* Dark overlay for text readability */}
            <div className="absolute inset-0 bg-black bg-opacity-30"></div>
          </div>
        ))}
      </div>

      {/* Text overlay */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="text-center text-white z-10">
          <h1 className="text-4xl md:text-6xl font-bold mb-4 text-shadow">{agencyName}</h1>
          <p className="text-xl md:text-2xl mb-8 text-shadow">
            Des villas d'exception pour vos événements les plus mémorables
          </p>
          <Link 
            to={`#villas`}
            className="btn btn-primary bg-white text-blue-600 hover:bg-blue-50"
          >
            Découvrir nos villas
          </Link>
        </div>
      </div>

      {/* Navigation arrows */}
      {images.length > 1 && (
        <>
          <button
            onClick={goToPrevious}
            className="absolute left-4 top-1/2 transform -translate-y-1/2 bg-white bg-opacity-20 hover:bg-opacity-30 text-white p-2 rounded-full transition-all"
          >
            <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
            </svg>
          </button>
          <button
            onClick={goToNext}
            className="absolute right-4 top-1/2 transform -translate-y-1/2 bg-white bg-opacity-20 hover:bg-opacity-30 text-white p-2 rounded-full transition-all"
          >
            <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
            </svg>
          </button>
        </>
      )}

      {/* Dots indicator */}
      {images.length > 1 && (
        <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex space-x-2">
          {images.map((_, index) => (
            <button
              key={index}
              onClick={() => goToSlide(index)}
              className={`w-3 h-3 rounded-full transition-all ${
                index === currentIndex 
                  ? 'bg-white' 
                  : 'bg-white bg-opacity-50 hover:bg-opacity-75'
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
};

const PublicSite = () => {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/agency/:agencyId" element={<AgencyShowcase />} />
      <Route path="/agency/:agencyId/villas" element={<VillaListings />} />
      <Route path="/agency/:agencyId/villa/:villaId" element={<VillaDetails />} />
      <Route path="/agency/:agencyId/contact" element={<ContactPage />} />
      <Route path="/booking/:villaId" element={<BookingProcess />} />
    </Routes>
  );
};

const HomePage = () => {
  const [agencies, setAgencies] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // For demo purposes, we'll show a welcome page
    // In a real scenario, you might want to list all agencies or have a different approach
    setLoading(false);
  }, []);

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <div className="hero">
        <div className="container">
          <div className="hero-content">
            <h1 className="hero-title">Villa Rental Platform</h1>
            <p className="hero-subtitle">
              Découvrez des villas d'exception pour vos événements les plus mémorables
            </p>
            <div className="flex gap-4 justify-center mt-8">
              <Link to="/admin" className="btn btn-primary">
                Administration Plateforme
              </Link>
              <Link to="/agency" className="btn btn-secondary">
                Espace Agence
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Features Section */}
      <div className="py-12 bg-white">
        <div className="container">
          <div className="text-center mb-12">
            <h2>Notre Plateforme</h2>
            <p className="text-slate-600">Une solution complète pour la location de villas événementielles</p>
          </div>

          <div className="grid grid-cols-3">
            <div className="card text-center">
              <div className="text-4xl mb-4">🏛️</div>
              <h3 className="card-title text-lg">Administration</h3>
              <p className="text-slate-600">
                Gestion centralisée des agences partenaires
              </p>
            </div>

            <div className="card text-center">
              <div className="text-4xl mb-4">🏡</div>
              <h3 className="card-title text-lg">Gestion Agences</h3>
              <p className="text-slate-600">
                Outils complets pour gérer vos villas et réservations
              </p>
            </div>

            <div className="card text-center">
              <div className="text-4xl mb-4">🎉</div>
              <h3 className="card-title text-lg">Réservations</h3>
              <p className="text-slate-600">
                Processus de réservation simple en 3 étapes
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Demo Section */}
      <div className="py-12 bg-slate-50">
        <div className="container text-center">
          <h2>Comptes de démonstration</h2>
          <p className="text-slate-600 mb-8">Testez la plateforme avec ces comptes</p>

          <div className="grid grid-cols-2 max-w-2xl mx-auto">
            <div className="card">
              <h3 className="card-title text-lg">Admin Plateforme</h3>
              <div className="text-sm text-slate-600 space-y-1">
                <div><strong>Email:</strong> admin@villarental.com</div>
                <div><strong>Mot de passe:</strong> admin123</div>
              </div>
              <Link to="/admin" className="btn btn-primary mt-4">
                Accéder
              </Link>
            </div>

            <div className="card">
              <h3 className="card-title text-lg">Agence</h3>
              <div className="text-sm text-slate-600">
                <p>Créez une agence depuis l'administration pour obtenir vos identifiants</p>
              </div>
              <Link to="/agency" className="btn btn-secondary mt-4">
                Accéder
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const AgencyShowcase = () => {
  const { agencyId } = useParams();
  const [agency, setAgency] = useState(null);
  const [villas, setVillas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isPreview, setIsPreview] = useState(false);

  useEffect(() => {
    // Check if this is a preview
    const urlParams = new URLSearchParams(window.location.search);
    setIsPreview(urlParams.get('preview') === 'true');
    
    fetchAgencyData();
  }, [agencyId]);

  const fetchAgencyData = async () => {
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const preview = urlParams.get('preview') === 'true';
      
      console.log('Fetching agency data for:', agencyId, 'preview:', preview);
      
      const agencyResponse = await axios.get(`/public/agencies/${agencyId}?preview=${preview}`);
      console.log('Agency data:', agencyResponse.data);
      
      const villasResponse = await axios.get(`/public/agencies/${agencyId}/villas`);
      console.log('Villas data:', villasResponse.data);

      setAgency(agencyResponse.data);
      setVillas(villasResponse.data);
    } catch (err) {
      console.error('Error fetching agency data:', err);
      if (err.response?.status === 404 && err.response?.data?.detail === 'Vitrine not published') {
        setError('Vitrine non publiée');
      } else {
        setError('Agence non trouvée');
      }
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="loading">
          <div className="spinner"></div>
          Chargement de l'agence {agencyId}...
        </div>
      </div>
    );
  }

  if (error) {
    if (error === 'Vitrine non publiée') {
      return (
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <div className="text-6xl mb-4">🚧</div>
            <h1 className="text-2xl font-bold text-slate-800 mb-2">Vitrine en construction</h1>
            <p className="text-slate-600">Cette vitrine n'est pas encore publiée par l'agence.</p>
            <p className="text-slate-500 mt-2">Revenez bientôt pour découvrir les villas disponibles !</p>
            <Link to="/" className="btn btn-primary mt-4">
              Retour à l'accueil
            </Link>
          </div>
        </div>
      );
    }

    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="text-6xl mb-4">😞</div>
          <h1 className="text-2xl font-bold text-slate-800 mb-2">Agence non trouvée</h1>
          <p className="text-slate-600">L'agence que vous recherchez n'existe pas ou n'est pas active.</p>
          <Link to="/" className="btn btn-primary mt-4">
            Retour à l'accueil
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      {/* Preview Banner */}
      {isPreview && (
        <div className="bg-yellow-500 text-white py-2 px-4 text-center text-sm font-medium">
          🔍 Mode Prévisualisation - Cette vitrine n'est pas encore publiée publiquement
        </div>
      )}
      
      {/* Navbar */}
      <nav className="navbar">
        <div className="container">
          <div className="navbar-content">
            <Link to={`/agency/${agency.id}`} className="navbar-brand flex items-center gap-3">
              {agency.logo_url && (
                <img 
                  src={agency.logo_url.startsWith('http') ? agency.logo_url : `${process.env.REACT_APP_BACKEND_URL}${agency.logo_url}`}
                  alt={`Logo ${agency.nom}`}
                  className="h-10 w-auto object-contain"
                />
              )}
              <span>{agency.nom}</span>
            </Link>
            
            <ul className="navbar-nav">
              <li><Link to={`/agency/${agency.id}`} className="nav-link">Accueil</Link></li>
              <li><Link to={`/agency/${agency.id}/villas`} className="nav-link">Nos Villas</Link></li>
              <li><Link to={`/agency/${agency.id}/contact`} className="nav-link">Contact</Link></li>
            </ul>
          </div>
        </div>
      </nav>

      {/* Hero Section avec Slider */}
      <div className="relative">
        {agency.slider_images && agency.slider_images.length > 0 ? (
          <ImageSlider images={agency.slider_images} agencyName={agency.nom} />
        ) : (
          <div className="hero">
            <div className="container">
              <div className="hero-content">
                <h1 className="hero-title">{agency.nom}</h1>
                <p className="hero-subtitle">
                  Des villas d'exception pour vos événements les plus mémorables
                </p>
                <Link to={`/agency/${agency.id}/villas`} className="btn btn-primary">
                  Découvrir nos villas
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Villas Available Section */}
      <div id="villas" className="py-12 bg-slate-50">
        <div className="container">
          <div className="text-center mb-12">
            <h2>Nos Villas Disponibles</h2>
            <p className="text-slate-600">Sélectionnez la villa parfaite pour votre événement</p>
          </div>

          {villas.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-6xl mb-4">🏡</div>
              <h3 className="text-xl font-semibold mb-2">Aucune villa disponible</h3>
              <p className="text-slate-600">Cette agence n'a pas encore ajouté de villas.</p>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-6">
              {villas.slice(0, 6).map((villa) => (
                <VillaCard key={villa.id} villa={villa} agencyId={agency.id} />
              ))}
            </div>
          )}

          {villas.length > 6 && (
            <div className="text-center mt-8">
              <Link to={`/agency/${agency.id}/villas`} className="btn btn-primary">
                Voir toutes les villas ({villas.length})
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Custom Message Section */}
      {(agency.custom_message || agency.custom_message_images?.length > 0) && (
        <div className="py-12 bg-white">
          <div className="container">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
              {/* Text à gauche */}
              <div>
                <h2 className="text-3xl font-bold mb-6">À propos de {agency.nom}</h2>
                <div className="prose prose-lg">
                  <p className="text-slate-600 text-lg leading-relaxed">
                    {agency.custom_message || 
                      `Bienvenue chez ${agency.nom}. Nous sommes spécialisés dans la location de villas d'exception pour tous vos événements. Notre équipe est à votre disposition pour faire de votre événement un moment inoubliable.`
                    }
                  </p>
                </div>
              </div>

              {/* Image à droite */}
              <div>
                {agency.custom_message_images && agency.custom_message_images.length > 0 ? (
                  <div className="grid grid-cols-1 gap-4">
                    {agency.custom_message_images.slice(0, 2).map((image, index) => (
                      <img
                        key={index}
                        src={image.startsWith('http') ? image : `${process.env.REACT_APP_BACKEND_URL}${image}`}
                        alt={`${agency.nom} - À propos ${index + 1}`}
                        className="w-full h-64 object-cover rounded-lg shadow-lg"
                      />
                    ))}
                  </div>
                ) : (
                  <img 
                    src="https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1NzZ8MHwxfHNlYXJjaHw0fHxldmVudCUyMHZlbnVlfGVufDB8fHx8MTc1NzQ5OTEzMXww&ixlib=rb-4.1.0&q=85" 
                    alt="À propos"
                    className="w-full h-80 object-cover rounded-lg shadow-lg"
                  />
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Avis Clients Section */}
      {agency.testimonials && agency.testimonials.length > 0 && (
        <div className="py-12 bg-slate-50">
          <div className="container">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold mb-4">Avis de nos clients</h2>
              <p className="text-slate-600">Ce que nos clients pensent de nos services</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {agency.testimonials.slice(0, 6).map((testimonial) => (
                <div key={testimonial.id} className="bg-white rounded-lg shadow-lg p-6">
                  <div className="flex mb-4">
                    {[...Array(5)].map((_, i) => (
                      <svg
                        key={i}
                        className={`w-5 h-5 ${
                          i < testimonial.rating ? 'text-yellow-400' : 'text-gray-300'
                        }`}
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                      </svg>
                    ))}
                  </div>
                  
                  <p className="text-slate-700 mb-4 italic">"{testimonial.comment}"</p>
                  
                  <div className="text-sm">
                    <div className="font-semibold text-slate-800">{testimonial.client_name}</div>
                    {testimonial.client_location && (
                      <div className="text-slate-500">{testimonial.client_location}</div>
                    )}
                    {testimonial.date && (
                      <div className="text-slate-400 mt-1">{testimonial.date}</div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="bg-slate-800 text-white py-12">
        <div className="container">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Agence Info */}
            <div>
              <div className="flex items-center gap-3 mb-4">
                {agency.logo_url && (
                  <img 
                    src={agency.logo_url.startsWith('http') ? agency.logo_url : `${process.env.REACT_APP_BACKEND_URL}${agency.logo_url}`}
                    alt={`Logo ${agency.nom}`}
                    className="h-8 w-auto object-contain"
                  />
                )}
                <h3 className="text-xl font-semibold">{agency.nom}</h3>
              </div>
              
              {agency.footer_info?.description && (
                <p className="text-slate-300 mb-4">{agency.footer_info.description}</p>
              )}
              
              <div className="text-slate-300 space-y-1">
                <div>📍 {agency.footer_info?.address || agency.adresse}</div>
                <div>📧 {agency.footer_info?.email || agency.email}</div>
                <div>📞 {agency.footer_info?.phone || agency.telephone}</div>
              </div>
            </div>
            
            {/* Navigation */}
            <div>
              <h4 className="font-semibold mb-4">Navigation</h4>
              <div className="space-y-2">
                <Link to={`/agency/${agency.id}`} className="block text-slate-300 hover:text-white transition-colors">Accueil</Link>
                <Link to={`/agency/${agency.id}/villas`} className="block text-slate-300 hover:text-white transition-colors">Nos Villas</Link>
                <Link to={`/agency/${agency.id}/contact`} className="block text-slate-300 hover:text-white transition-colors">Contact</Link>
              </div>
            </div>
            
            {/* Réseaux Sociaux */}
            <div>
              <h4 className="font-semibold mb-4">Suivez-nous</h4>
              <div className="flex space-x-4">
                {agency.footer_info?.social_media?.facebook && (
                  <a 
                    href={agency.footer_info.social_media.facebook} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-slate-300 hover:text-blue-400 transition-colors"
                  >
                    <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                    </svg>
                  </a>
                )}
                
                {agency.footer_info?.social_media?.instagram && (
                  <a 
                    href={agency.footer_info.social_media.instagram} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-slate-300 hover:text-pink-400 transition-colors"
                  >
                    <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M12.017 0C5.396 0 .029 5.367.029 11.987c0 6.62 5.367 11.987 11.988 11.987c6.62 0 11.987-5.367 11.987-11.987C24.014 5.367 18.637.001 12.017.001zM8.449 16.988c-1.297 0-2.448-.49-3.324-1.297C4.198 14.895 3.708 13.744 3.708 12.447s.49-2.448 1.297-3.324c.876-.807 2.027-1.297 3.324-1.297s2.448.49 3.324 1.297c.807.876 1.297 2.027 1.297 3.324s-.49 2.448-1.297 3.324c-.876.807-2.027 1.297-3.324 1.297z"/>
                    </svg>
                  </a>
                )}
                
                {agency.footer_info?.social_media?.twitter && (
                  <a 
                    href={agency.footer_info.social_media.twitter} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-slate-300 hover:text-blue-400 transition-colors"
                  >
                    <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M23.953 4.57a10 10 0 01-2.825.775 4.958 4.958 0 002.163-2.723c-.951.555-2.005.959-3.127 1.184a4.92 4.92 0 00-8.384 4.482C7.69 8.095 4.067 6.13 1.64 3.162a4.822 4.822 0 00-.666 2.475c0 1.71.87 3.213 2.188 4.096a4.904 4.904 0 01-2.228-.616v.06a4.923 4.923 0 003.946 4.827 4.996 4.996 0 01-2.212.085 4.936 4.936 0 004.604 3.417 9.867 9.867 0 01-6.102 2.105c-.39 0-.779-.023-1.17-.067a13.995 13.995 0 007.557 2.209c9.053 0 13.998-7.496 13.998-13.985 0-.21 0-.42-.015-.63A9.935 9.935 0 0024 4.59z"/>
                    </svg>
                  </a>
                )}
              </div>
              
              {(!agency.footer_info?.social_media?.facebook && !agency.footer_info?.social_media?.instagram && !agency.footer_info?.social_media?.twitter) && (
                <p className="text-slate-400 text-sm">Retrouvez-nous sur nos réseaux sociaux</p>
              )}
            </div>
          </div>
          
          <div className="border-t border-slate-700 mt-8 pt-8 text-center text-slate-400">
            <p>&copy; 2024 {agency.nom}. Tous droits réservés.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

const VillaCard = ({ villa, agencyId }) => {
  const defaultImage = "https://images.unsplash.com/photo-1613977257592-4871e5fcd7c4?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzF8MHwxfHNlYXJjaHwzfHxsdXh1cnklMjB2aWxsYXxlbnwwfHx8fDE3NTc0OTkxMjV8MA&ixlib=rb-4.1.0&q=85";
  
  return (
    <div className="card hover:shadow-xl transition-all duration-300">
      <div className="aspect-ratio-16-9 mb-4 overflow-hidden rounded-lg">
        <img 
          src={villa.photos.length > 0 ? `${process.env.REACT_APP_BACKEND_URL}${villa.photos[0]}` : defaultImage}
          alt={villa.nom}
          className="w-full h-48 object-cover"
        />
      </div>
      
      <div className="flex items-center gap-2 mb-2">
        <h3 className="font-semibold text-lg">{villa.nom}</h3>
        {villa.is_featured && (
          <span className="bg-yellow-100 text-yellow-800 text-xs px-2 py-1 rounded-full">
            ⭐
          </span>
        )}
      </div>
      
      <p className="text-slate-600 text-sm mb-3 line-clamp-2">{villa.description}</p>
      
      <div className="text-sm text-slate-500 space-y-1 mb-4">
        <div>📍 {villa.localisation}</div>
        <div>👥 {villa.capacite} personnes</div>
        <div className="font-semibold text-blue-600">💰 {villa.tarif_jour}€/jour</div>
      </div>
      
      <Link 
        to={`/booking/${villa.id}`}
        className="btn btn-primary w-full"
      >
        Réserver
      </Link>
    </div>
  );
};

const VillaListings = () => {
  const { agencyId } = useParams();
  const [agency, setAgency] = useState(null);
  const [villas, setVillas] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, [agencyId]);

  const fetchData = async () => {
    try {
      const [agencyResponse, villasResponse] = await Promise.all([
        axios.get(`/public/agencies/${agencyId}`),
        axios.get(`/public/agencies/${agencyId}/villas`)
      ]);

      setAgency(agencyResponse.data);
      setVillas(villasResponse.data);
    } catch (err) {
      console.error('Error fetching data:', err);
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
    <div className="min-h-screen">
      {agency && (
        <nav className="navbar">
          <div className="container">
            <div className="navbar-content">
              <Link to={`/agency/${agency.id}`} className="navbar-brand">
                {agency.nom}
              </Link>
              
              <ul className="navbar-nav">
                <li><Link to={`/agency/${agency.id}`} className="nav-link">Accueil</Link></li>
                <li><Link to={`/agency/${agency.id}/villas`} className="nav-link active">Nos Villas</Link></li>
                <li><Link to={`/agency/${agency.id}/contact`} className="nav-link">Contact</Link></li>
              </ul>
            </div>
          </div>
        </nav>
      )}

      <div className="container py-8">
        <div className="mb-8">
          <h1>Nos Villas</h1>
          <p className="text-slate-600">Découvrez notre collection de villas d'exception</p>
        </div>

        {villas.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">🏡</div>
            <h3 className="text-xl font-semibold mb-2">Aucune villa disponible</h3>
            <p className="text-slate-600">Cette agence n'a pas encore ajouté de villas.</p>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-6">
            {villas.map((villa) => (
              <VillaCard key={villa.id} villa={villa} agencyId={agencyId} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

const VillaDetails = () => {
  // This component would show detailed villa information
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="card text-center">
        <div className="text-6xl mb-4">🏗️</div>
        <h2>Page villa détaillée</h2>
        <p className="text-slate-600">Cette page sera développée dans la prochaine phase.</p>
      </div>
    </div>
  );
};

const ContactPage = () => {
  const { agencyId } = useParams();
  const [agency, setAgency] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAgency();
  }, [agencyId]);

  const fetchAgency = async () => {
    try {
      const response = await axios.get(`/public/agencies/${agencyId}`);
      setAgency(response.data);
    } catch (err) {
      console.error('Error fetching agency:', err);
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
    <div className="min-h-screen">
      {agency && (
        <nav className="navbar">
          <div className="container">
            <div className="navbar-content">
              <Link to={`/agency/${agency.id}`} className="navbar-brand">
                {agency.nom}
              </Link>
              
              <ul className="navbar-nav">
                <li><Link to={`/agency/${agency.id}`} className="nav-link">Accueil</Link></li>
                <li><Link to={`/agency/${agency.id}/villas`} className="nav-link">Nos Villas</Link></li>
                <li><Link to={`/agency/${agency.id}/contact`} className="nav-link active">Contact</Link></li>
              </ul>
            </div>
          </div>
        </nav>
      )}

      <div className="container py-8">
        <div className="mb-8">
          <h1>Contactez-nous</h1>
          <p className="text-slate-600">Nous sommes à votre disposition pour répondre à vos questions</p>
        </div>

        <div className="grid grid-cols-2 gap-8">
          <div className="card">
            <h3 className="card-title">Informations de contact</h3>
            {agency && (
              <div className="space-y-4">
                <div>
                  <strong>Adresse :</strong>
                  <p className="text-slate-600">{agency.adresse}</p>
                </div>
                <div>
                  <strong>Email :</strong>
                  <p className="text-slate-600">{agency.email}</p>
                </div>
                <div>
                  <strong>Téléphone :</strong>
                  <p className="text-slate-600">{agency.telephone}</p>
                </div>
              </div>
            )}
          </div>

          <div className="card">
            <h3 className="card-title">Formulaire de contact</h3>
            <form>
              <div className="form-group">
                <label className="form-label">Nom</label>
                <input type="text" className="form-input" required />
              </div>
              
              <div className="form-group">
                <label className="form-label">Email</label>
                <input type="email" className="form-input" required />
              </div>
              
              <div className="form-group">
                <label className="form-label">Message</label>
                <textarea className="form-textarea" rows="4" required></textarea>
              </div>
              
              <button type="submit" className="btn btn-primary">
                Envoyer le message
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

const BookingProcess = () => {
  // This component would handle the 3-step booking process
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="card text-center">
        <div className="text-6xl mb-4">🎯</div>
        <h2>Processus de réservation</h2>
        <p className="text-slate-600">Le processus de réservation en 3 étapes sera développé dans la prochaine phase.</p>
      </div>
    </div>
  );
};

export default PublicSite;