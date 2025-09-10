from fastapi import FastAPI, APIRouter, HTTPException, Depends, BackgroundTasks, UploadFile, File, Form
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.staticfiles import StaticFiles
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
from passlib.context import CryptContext
from jose import JWTError, jwt
import secrets
import shutil

# SendGrid imports
from sendgrid import SendGridAPIClient
from sendgrid.helpers.mail import Mail

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# Create uploads directory
UPLOAD_DIR = ROOT_DIR / "uploads"
UPLOAD_DIR.mkdir(exist_ok=True)

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Security setup
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
SECRET_KEY = os.environ.get("SECRET_KEY", secrets.token_urlsafe(32))
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 480  # 8 hours for better testing

security = HTTPBearer()

# Create the main app
app = FastAPI(title="Villa Rental Platform API")

# Create router
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# --- Models ---

class UserRole(str):
    PLATFORM_ADMIN = "platform_admin"
    AGENCY_ADMIN = "agency_admin"

class PlatformAdmin(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: str
    password_hash: str
    role: str = UserRole.PLATFORM_ADMIN
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class PlatformAdminCreate(BaseModel):
    email: EmailStr
    password: str

class Agency(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    nom: str
    admin_nom: str
    admin_prenom: str
    adresse: str
    email: EmailStr
    telephone: str
    password_hash: Optional[str] = None
    is_active: bool = False
    activation_token: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    
    # Vitrine customization
    logo_url: Optional[str] = None
    slider_images: List[str] = []
    custom_message: Optional[str] = None
    custom_message_images: List[str] = []
    
    # Client testimonials
    testimonials: List[Dict[str, Any]] = []
    
    # Footer customization
    footer_info: Optional[Dict[str, Any]] = None
    
    # Contact page customization
    contact_info: Optional[Dict[str, Any]] = None
    
    # Featured villas (order for homepage)
    featured_villa_order: List[str] = []
    
    # Publication status
    is_vitrine_published: bool = False
    vitrine_last_updated: Optional[datetime] = None

class AgencyCreate(BaseModel):
    nom: str
    admin_nom: str
    admin_prenom: str
    adresse: str
    email: EmailStr
    telephone: str

class AgencyUpdate(BaseModel):
    nom: Optional[str] = None
    admin_nom: Optional[str] = None
    admin_prenom: Optional[str] = None
    adresse: Optional[str] = None
    telephone: Optional[str] = None

class VitrineCustomization(BaseModel):
    logo_url: Optional[str] = None
    slider_images: List[str] = []
    custom_message: Optional[str] = None
    custom_message_images: List[str] = []
    testimonials: List[Dict[str, Any]] = []
    footer_info: Optional[Dict[str, Any]] = None
    contact_info: Optional[Dict[str, Any]] = None
    featured_villa_order: List[str] = []

class TestimonialCreate(BaseModel):
    client_name: str
    client_location: Optional[str] = None
    rating: int = Field(ge=1, le=5)
    comment: str
    date: Optional[str] = None

class Villa(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    agency_id: str
    nom: str
    description: str
    localisation: str
    capacite: int
    equipements: List[str] = []
    tarif_jour: float
    photos: List[str] = []
    is_featured: bool = False
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class VillaCreate(BaseModel):
    nom: str
    description: str
    localisation: str
    capacite: int
    equipements: List[str] = []
    tarif_jour: float
    is_featured: bool = False

class Service(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    agency_id: str
    nom: str
    prix: float
    description: str
    prix_type: str = "par_prestation"  # "par_jour" ou "par_prestation"
    category: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ServiceCreate(BaseModel):
    nom: str
    prix: float
    description: str
    prix_type: str = "par_prestation"
    category: str

class Menu(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    agency_id: str
    nom: str
    prix: float
    description: str
    type_repas: str  # "menu", "diner", "collation", "repas_anniversaire", "buffet"
    image_url: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class MenuCreate(BaseModel):
    nom: str
    prix: float
    description: str
    type_repas: str
    image_url: Optional[str] = None

class Reservation(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    villa_id: str
    client_email: EmailStr
    client_nom: str
    client_telephone: str
    date_debut: datetime
    date_fin: datetime
    nb_personnes: int
    type_evenement: str
    services_choisis: List[str] = []
    menus_choisis: List[str] = []
    statut: str = "en_attente"  # "en_attente", "confirmee", "annulee"
    total: float
    mode_paiement: str = "virement"  # "virement", "especes"
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ReservationCreate(BaseModel):
    villa_id: str
    client_email: EmailStr
    client_nom: str
    client_telephone: str
    date_debut: datetime
    date_fin: datetime
    nb_personnes: int
    type_evenement: str
    services_choisis: List[str] = []
    menus_choisis: List[str] = []
    mode_paiement: str = "virement"

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str
    user_id: str
    role: str
    agency_id: Optional[str] = None

class PasswordSetRequest(BaseModel):
    token: str
    password: str

# --- Utility Functions ---

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password: str) -> str:
    return pwd_context.hash(password)

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(minutes=15)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    credentials_exception = HTTPException(
        status_code=401,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        # Add debug logging
        logger.info(f"Validating token: {credentials.credentials[:20]}...")
        
        payload = jwt.decode(credentials.credentials, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: str = payload.get("sub")
        role: str = payload.get("role")
        
        logger.info(f"Token decoded successfully - User: {user_id}, Role: {role}")
        
        if user_id is None or role is None:
            logger.error("Token missing user_id or role")
            raise credentials_exception
    except JWTError as e:
        logger.error(f"JWT Error: {str(e)}")
        raise credentials_exception
    except Exception as e:
        logger.error(f"Token validation error: {str(e)}")
        raise credentials_exception
    
    return {"user_id": user_id, "role": role, "agency_id": payload.get("agency_id")}

def send_email(to_email: str, subject: str, html_content: str):
    """Send email using SendGrid or simulate in development"""
    sendgrid_key = os.environ.get('SENDGRID_API_KEY')
    
    # If no valid SendGrid key, simulate email sending
    if not sendgrid_key or sendgrid_key == 'your_sendgrid_api_key_here':
        logger.info(f"📧 SIMULATION MODE - Email would be sent to: {to_email}")
        logger.info(f"📧 Subject: {subject}")
        logger.info(f"📧 Content: {html_content[:200]}...")
        return True
    
    try:
        message = Mail(
            from_email=os.environ.get('SENDER_EMAIL', 'noreply@villarental.com'),
            to_emails=to_email,
            subject=subject,
            html_content=html_content
        )
        
        sg = SendGridAPIClient(sendgrid_key)
        response = sg.send(message)
        return response.status_code == 202
    except Exception as e:
        logger.error(f"Failed to send email: {str(e)}")
        return False

def generate_activation_email(agency_name: str, admin_name: str, activation_token: str, email: str):
    """Generate activation email HTML content"""
    frontend_url = os.environ.get('FRONTEND_URL', 'https://event-villas-1.preview.emergentagent.com')
    activation_url = f"{frontend_url}/activate?token={activation_token}&email={email}"
    
    return f"""
    <html>
        <body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #2563eb;">Bienvenue sur la plateforme Villa Rental!</h2>
            <p>Bonjour {admin_name},</p>
            <p>Votre agence "{agency_name}" a été ajoutée à notre plateforme de location de villas.</p>
            <p>Pour activer votre compte, veuillez cliquer sur le lien ci-dessous et définir votre mot de passe:</p>
            <p style="text-align: center; margin: 30px 0;">
                <a href="{activation_url}" style="background-color: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px;">
                    Activer mon compte
                </a>
            </p>
            <p>Ce lien est valide pendant 48 heures.</p>
            <p>Cordialement,<br>L'équipe Villa Rental</p>
        </body>
    </html>
    """

# --- Platform Admin Routes ---

@api_router.post("/platform/login", response_model=TokenResponse)
async def platform_admin_login(login_data: LoginRequest):
    """Platform admin login"""
    admin = await db.platform_admins.find_one({"email": login_data.email})
    if not admin or not verify_password(login_data.password, admin["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": admin["id"], "role": UserRole.PLATFORM_ADMIN},
        expires_delta=access_token_expires
    )
    
    return TokenResponse(
        access_token=access_token,
        token_type="bearer",
        user_id=admin["id"],
        role=UserRole.PLATFORM_ADMIN
    )

@api_router.get("/platform/agencies", response_model=List[Agency])
async def get_agencies(current_user = Depends(get_current_user)):
    """Get all agencies (platform admin only)"""
    if current_user["role"] != UserRole.PLATFORM_ADMIN:
        raise HTTPException(status_code=403, detail="Access denied")
    
    agencies = await db.agencies.find().to_list(1000)
    return [Agency(**agency) for agency in agencies]

class AgencyCreateResponse(BaseModel):
    agency: Agency
    activation_link: Optional[str] = None
    is_simulation: bool = False

@api_router.post("/platform/agencies", response_model=AgencyCreateResponse)
async def create_agency(
    agency_data: AgencyCreate,
    background_tasks: BackgroundTasks,
    current_user = Depends(get_current_user)
):
    """Create new agency and send activation email"""
    if current_user["role"] != UserRole.PLATFORM_ADMIN:
        raise HTTPException(status_code=403, detail="Access denied")
    
    # Check if email already exists
    existing = await db.agencies.find_one({"email": agency_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Generate activation token
    activation_token = secrets.token_urlsafe(32)
    
    # Create agency
    agency_dict = agency_data.dict()
    agency_dict.update({
        "id": str(uuid.uuid4()),
        "is_active": False,
        "activation_token": activation_token,
        "created_at": datetime.now(timezone.utc).isoformat()
    })
    
    await db.agencies.insert_one(agency_dict)
    
    # Send activation email
    background_tasks.add_task(
        send_email,
        agency_data.email,
        "Activation de votre compte - Villa Rental",
        generate_activation_email(agency_data.nom, f"{agency_data.admin_prenom} {agency_data.admin_nom}", activation_token, agency_data.email)
    )
    
    # Check if we're in simulation mode
    sendgrid_key = os.environ.get('SENDGRID_API_KEY')
    is_simulation = not sendgrid_key or sendgrid_key == 'your_sendgrid_api_key_here'
    
    activation_link = None
    if is_simulation:
        # Use the actual frontend URL instead of localhost
        frontend_url = os.environ.get('FRONTEND_URL', 'https://event-villas-1.preview.emergentagent.com')
        activation_link = f"{frontend_url}/activate?token={activation_token}&email={agency_data.email}"
    
    return AgencyCreateResponse(
        agency=Agency(**agency_dict),
        activation_link=activation_link,
        is_simulation=is_simulation
    )

@api_router.put("/platform/agencies/{agency_id}", response_model=Agency)
async def update_agency(
    agency_id: str,
    agency_data: AgencyUpdate,
    current_user = Depends(get_current_user)
):
    """Update agency"""
    if current_user["role"] != UserRole.PLATFORM_ADMIN:
        raise HTTPException(status_code=403, detail="Access denied")
    
    update_data = {k: v for k, v in agency_data.dict().items() if v is not None}
    
    result = await db.agencies.update_one(
        {"id": agency_id},
        {"$set": update_data}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Agency not found")
    
    updated_agency = await db.agencies.find_one({"id": agency_id})
    return Agency(**updated_agency)

@api_router.delete("/platform/agencies/{agency_id}")
async def delete_agency(agency_id: str, current_user = Depends(get_current_user)):
    """Delete agency"""
    if current_user["role"] != UserRole.PLATFORM_ADMIN:
        raise HTTPException(status_code=403, detail="Access denied")
    
    result = await db.agencies.delete_one({"id": agency_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Agency not found")
    
    return {"message": "Agency deleted successfully"}

# --- Agency Admin Routes ---

@api_router.post("/agency/activate")
async def activate_agency_account(activation_data: PasswordSetRequest):
    """Activate agency account with password"""
    logger.info(f"Activation attempt with token: {activation_data.token[:20]}...")
    
    agency = await db.agencies.find_one({"activation_token": activation_data.token})
    if not agency:
        logger.error(f"No agency found with token: {activation_data.token[:20]}...")
        # Check if already activated
        activated_agency = await db.agencies.find_one({
            "activation_token": {"$exists": False},
            "is_active": True
        })
        if activated_agency:
            logger.info("Agency might already be activated")
        raise HTTPException(status_code=400, detail="Invalid or expired token")
    
    logger.info(f"Found agency: {agency['nom']} - {agency['email']}")
    password_hash = get_password_hash(activation_data.password)
    
    await db.agencies.update_one(
        {"id": agency["id"]},
        {
            "$set": {
                "password_hash": password_hash,
                "is_active": True
            },
            "$unset": {"activation_token": ""}
        }
    )
    
    logger.info(f"Agency {agency['nom']} activated successfully")
    return {"message": "Account activated successfully"}

@api_router.post("/agency/login", response_model=TokenResponse)
async def agency_admin_login(login_data: LoginRequest):
    """Agency admin login"""
    agency = await db.agencies.find_one({"email": login_data.email, "is_active": True})
    if not agency or not agency.get("password_hash") or not verify_password(login_data.password, agency["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": agency["id"], "role": UserRole.AGENCY_ADMIN, "agency_id": agency["id"]},
        expires_delta=access_token_expires
    )
    
    return TokenResponse(
        access_token=access_token,
        token_type="bearer",
        user_id=agency["id"],
        role=UserRole.AGENCY_ADMIN,
        agency_id=agency["id"]
    )

@api_router.get("/agency/profile", response_model=Agency)
async def get_agency_profile(current_user = Depends(get_current_user)):
    """Get agency profile"""
    if current_user["role"] != UserRole.AGENCY_ADMIN:
        raise HTTPException(status_code=403, detail="Access denied")
    
    agency = await db.agencies.find_one({"id": current_user["agency_id"]})
    if not agency:
        raise HTTPException(status_code=404, detail="Agency not found")
    
    return Agency(**agency)

@api_router.put("/agency/vitrine", response_model=Agency)
async def update_vitrine_customization(
    vitrine_data: VitrineCustomization,
    current_user = Depends(get_current_user)
):
    """Update agency vitrine customization"""
    if current_user["role"] != UserRole.AGENCY_ADMIN:
        raise HTTPException(status_code=403, detail="Access denied")
    
    # Update vitrine customization
    update_data = vitrine_data.dict()
    update_data["vitrine_last_updated"] = datetime.now(timezone.utc).isoformat()
    
    await db.agencies.update_one(
        {"id": current_user["agency_id"]},
        {"$set": update_data}
    )
    
    # Return updated agency
    updated_agency = await db.agencies.find_one({"id": current_user["agency_id"]})
    return Agency(**updated_agency)

@api_router.post("/agency/vitrine/publish")
async def publish_vitrine(current_user = Depends(get_current_user)):
    """Publish agency vitrine"""
    if current_user["role"] != UserRole.AGENCY_ADMIN:
        raise HTTPException(status_code=403, detail="Access denied")
    
    await db.agencies.update_one(
        {"id": current_user["agency_id"]},
        {"$set": {
            "is_vitrine_published": True,
            "vitrine_last_updated": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    return {"message": "Vitrine published successfully"}

@api_router.post("/agency/vitrine/unpublish")
async def unpublish_vitrine(current_user = Depends(get_current_user)):
    """Unpublish agency vitrine"""
    if current_user["role"] != UserRole.AGENCY_ADMIN:
        raise HTTPException(status_code=403, detail="Access denied")
    
    await db.agencies.update_one(
        {"id": current_user["agency_id"]},
        {"$set": {
            "is_vitrine_published": False,
            "vitrine_last_updated": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    return {"message": "Vitrine unpublished successfully"}

@api_router.get("/agency/vitrine/link")
async def get_vitrine_link(current_user = Depends(get_current_user)):
    """Get agency vitrine public link"""
    if current_user["role"] != UserRole.AGENCY_ADMIN:
        raise HTTPException(status_code=403, detail="Access denied")
    
    frontend_url = os.environ.get('FRONTEND_URL', 'https://event-villas-1.preview.emergentagent.com')
    vitrine_url = f"{frontend_url}/agency/{current_user['agency_id']}"
    
    return {
        "vitrine_url": vitrine_url,
        "preview_url": f"{vitrine_url}?preview=true"
    }

@api_router.post("/agency/testimonials")
async def add_testimonial(
    testimonial_data: TestimonialCreate,
    current_user = Depends(get_current_user)
):
    """Add a client testimonial"""
    if current_user["role"] != UserRole.AGENCY_ADMIN:
        raise HTTPException(status_code=403, detail="Access denied")
    
    # Create testimonial with ID and timestamp
    testimonial = {
        "id": str(uuid.uuid4()),
        "client_name": testimonial_data.client_name,
        "client_location": testimonial_data.client_location,
        "rating": testimonial_data.rating,
        "comment": testimonial_data.comment,
        "date": testimonial_data.date or datetime.now(timezone.utc).strftime("%Y-%m-%d"),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    # Add to agency testimonials
    await db.agencies.update_one(
        {"id": current_user["agency_id"]},
        {"$push": {"testimonials": testimonial}}
    )
    
    return {"message": "Testimonial added successfully", "testimonial": testimonial}

@api_router.delete("/agency/testimonials/{testimonial_id}")
async def delete_testimonial(
    testimonial_id: str,
    current_user = Depends(get_current_user)
):
    """Delete a testimonial"""
    if current_user["role"] != UserRole.AGENCY_ADMIN:
        raise HTTPException(status_code=403, detail="Access denied")
    
    await db.agencies.update_one(
        {"id": current_user["agency_id"]},
        {"$pull": {"testimonials": {"id": testimonial_id}}}
    )
    
    return {"message": "Testimonial deleted successfully"}

# --- Villa Management Routes ---

@api_router.get("/agency/villas", response_model=List[Villa])
async def get_agency_villas(current_user = Depends(get_current_user)):
    """Get villas for current agency"""
    if current_user["role"] != UserRole.AGENCY_ADMIN:
        raise HTTPException(status_code=403, detail="Access denied")
    
    villas = await db.villas.find({"agency_id": current_user["agency_id"]}).to_list(1000)
    return [Villa(**villa) for villa in villas]

@api_router.post("/agency/villas", response_model=Villa)
async def create_villa(villa_data: VillaCreate, current_user = Depends(get_current_user)):
    """Create new villa"""
    if current_user["role"] != UserRole.AGENCY_ADMIN:
        raise HTTPException(status_code=403, detail="Access denied")
    
    villa_dict = villa_data.dict()
    villa_dict.update({
        "id": str(uuid.uuid4()),
        "agency_id": current_user["agency_id"],
        "created_at": datetime.now(timezone.utc).isoformat()
    })
    
    await db.villas.insert_one(villa_dict)
    return Villa(**villa_dict)

@api_router.get("/agency/villas/{villa_id}", response_model=Villa)
async def get_villa(villa_id: str, current_user = Depends(get_current_user)):
    """Get villa by ID for current agency"""
    if current_user["role"] != UserRole.AGENCY_ADMIN:
        raise HTTPException(status_code=403, detail="Access denied")
    
    villa = await db.villas.find_one({"id": villa_id, "agency_id": current_user["agency_id"]})
    if not villa:
        raise HTTPException(status_code=404, detail="Villa not found")
    
    return Villa(**villa)

@api_router.put("/agency/villas/{villa_id}", response_model=Villa)
async def update_villa(villa_id: str, villa_data: VillaCreate, current_user = Depends(get_current_user)):
    """Update villa"""
    if current_user["role"] != UserRole.AGENCY_ADMIN:
        raise HTTPException(status_code=403, detail="Access denied")
    
    # Check if villa exists and belongs to current agency
    existing_villa = await db.villas.find_one({"id": villa_id, "agency_id": current_user["agency_id"]})
    if not existing_villa:
        raise HTTPException(status_code=404, detail="Villa not found")
    
    # Update villa data
    update_data = villa_data.dict()
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    await db.villas.update_one(
        {"id": villa_id, "agency_id": current_user["agency_id"]},
        {"$set": update_data}
    )
    
    # Return updated villa
    updated_villa = await db.villas.find_one({"id": villa_id})
    return Villa(**updated_villa)

@api_router.delete("/agency/villas/{villa_id}")
async def delete_villa(villa_id: str, current_user = Depends(get_current_user)):
    """Delete villa"""
    if current_user["role"] != UserRole.AGENCY_ADMIN:
        raise HTTPException(status_code=403, detail="Access denied")
    
    # Check if villa exists and belongs to current agency
    existing_villa = await db.villas.find_one({"id": villa_id, "agency_id": current_user["agency_id"]})
    if not existing_villa:
        raise HTTPException(status_code=404, detail="Villa not found")
    
    # Delete villa
    result = await db.villas.delete_one({"id": villa_id, "agency_id": current_user["agency_id"]})
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Villa not found")
    
    return {"message": "Villa deleted successfully"}

@api_router.post("/agency/upload-image")
async def upload_image(file: UploadFile = File(...), current_user = Depends(get_current_user)):
    """Upload image file"""
    if current_user["role"] != UserRole.AGENCY_ADMIN:
        raise HTTPException(status_code=403, detail="Access denied")
    
    # Validate file type
    if not file.content_type.startswith('image/'):
        raise HTTPException(status_code=400, detail="File must be an image")
    
    # Generate unique filename
    file_extension = file.filename.split('.')[-1]
    filename = f"{uuid.uuid4()}.{file_extension}"
    file_path = UPLOAD_DIR / filename
    
    # Save file
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    
    return {"filename": filename, "url": f"/api/uploads/{filename}"}

# --- Public Routes (for client site) ---

@api_router.get("/public/agencies/{agency_id}", response_model=Agency)
async def get_public_agency(agency_id: str, preview: bool = False):
    """Get agency public information"""
    agency = await db.agencies.find_one({"id": agency_id, "is_active": True})
    if not agency:
        raise HTTPException(status_code=404, detail="Agency not found")
    
    # Check if vitrine is published (unless it's a preview)
    if not preview and not agency.get("is_vitrine_published", False):
        raise HTTPException(status_code=404, detail="Vitrine not published")
    
    # Remove sensitive information
    agency.pop("password_hash", None)
    agency.pop("activation_token", None)
    
    return Agency(**agency)

@api_router.get("/public/agencies/{agency_id}/villas", response_model=List[Villa])
async def get_public_villas(agency_id: str):
    """Get public villa listings for agency"""
    villas = await db.villas.find({"agency_id": agency_id}).to_list(1000)
    return [Villa(**villa) for villa in villas]

@api_router.post("/public/reservations", response_model=Reservation)
async def create_reservation(
    reservation_data: ReservationCreate,
    background_tasks: BackgroundTasks
):
    """Create new reservation"""
    # Check if villa exists
    villa = await db.villas.find_one({"id": reservation_data.villa_id})
    if not villa:
        raise HTTPException(status_code=404, detail="Villa not found")
    
    # Calculate total (basic calculation - can be enhanced)
    days = (reservation_data.date_fin - reservation_data.date_debut).days
    total = villa["tarif_jour"] * days
    
    # Add services and menus costs (simplified)
    services = await db.services.find({"id": {"$in": reservation_data.services_choisis}}).to_list(1000)
    menus = await db.menus.find({"id": {"$in": reservation_data.menus_choisis}}).to_list(1000)
    
    for service in services:
        total += service["prix"]
    for menu in menus:
        total += menu["prix"] * reservation_data.nb_personnes
    
    reservation_dict = reservation_data.dict()
    reservation_dict.update({
        "id": str(uuid.uuid4()),
        "total": total,
        "statut": "en_attente",
        "created_at": datetime.now(timezone.utc).isoformat(),
        "date_debut": reservation_data.date_debut.isoformat(),
        "date_fin": reservation_data.date_fin.isoformat()
    })
    
    await db.reservations.insert_one(reservation_dict)
    
    # Send confirmation email
    background_tasks.add_task(
        send_email,
        reservation_data.client_email,
        "Confirmation de réservation - Villa Rental",
        f"""
        <h2>Confirmation de votre réservation</h2>
        <p>Bonjour {reservation_data.client_nom},</p>
        <p>Votre réservation a été enregistrée avec succès.</p>
        <p><strong>Villa:</strong> {villa['nom']}</p>
        <p><strong>Dates:</strong> {reservation_data.date_debut.strftime('%d/%m/%Y')} au {reservation_data.date_fin.strftime('%d/%m/%Y')}</p>
        <p><strong>Total:</strong> {total}€</p>
        <p>Nous vous contacterons bientôt pour finaliser votre réservation.</p>
        """
    )
    
    return Reservation(**reservation_dict)

# --- Default Services and Menus ---

@api_router.get("/public/services", response_model=List[Service])
async def get_services():
    """Get available services"""
    services = await db.services.find().to_list(1000)
    return [Service(**service) for service in services]

@api_router.get("/public/menus", response_model=List[Menu])
async def get_menus():
    """Get available menus"""
    menus = await db.menus.find().to_list(1000)
    return [Menu(**menu) for menu in menus]

# --- Agency Menus & Services Management ---

@api_router.get("/agency/menus", response_model=List[Menu])
async def get_agency_menus(current_user = Depends(get_current_user)):
    """Get menus for current agency"""
    if current_user["role"] != UserRole.AGENCY_ADMIN:
        raise HTTPException(status_code=403, detail="Access denied")
    
    menus = await db.menus.find({"agency_id": current_user["agency_id"]}).to_list(1000)
    return [Menu(**menu) for menu in menus]

@api_router.post("/agency/menus", response_model=Menu)
async def create_agency_menu(menu_data: MenuCreate, current_user = Depends(get_current_user)):
    """Create new menu for agency"""
    if current_user["role"] != UserRole.AGENCY_ADMIN:
        raise HTTPException(status_code=403, detail="Access denied")
    
    menu_dict = menu_data.dict()
    menu_dict.update({
        "id": str(uuid.uuid4()),
        "agency_id": current_user["agency_id"],
        "created_at": datetime.now(timezone.utc).isoformat()
    })
    
    await db.menus.insert_one(menu_dict)
    return Menu(**menu_dict)

@api_router.put("/agency/menus/{menu_id}", response_model=Menu)
async def update_agency_menu(menu_id: str, menu_data: MenuCreate, current_user = Depends(get_current_user)):
    """Update agency menu"""
    if current_user["role"] != UserRole.AGENCY_ADMIN:
        raise HTTPException(status_code=403, detail="Access denied")
    
    existing_menu = await db.menus.find_one({"id": menu_id, "agency_id": current_user["agency_id"]})
    if not existing_menu:
        raise HTTPException(status_code=404, detail="Menu not found")
    
    update_data = menu_data.dict()
    await db.menus.update_one(
        {"id": menu_id, "agency_id": current_user["agency_id"]},
        {"$set": update_data}
    )
    
    updated_menu = await db.menus.find_one({"id": menu_id})
    return Menu(**updated_menu)

@api_router.delete("/agency/menus/{menu_id}")
async def delete_agency_menu(menu_id: str, current_user = Depends(get_current_user)):
    """Delete agency menu"""
    if current_user["role"] != UserRole.AGENCY_ADMIN:
        raise HTTPException(status_code=403, detail="Access denied")
    
    result = await db.menus.delete_one({"id": menu_id, "agency_id": current_user["agency_id"]})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Menu not found")
    
    return {"message": "Menu deleted successfully"}

@api_router.get("/agency/services", response_model=List[Service])
async def get_agency_services(current_user = Depends(get_current_user)):
    """Get services for current agency"""
    if current_user["role"] != UserRole.AGENCY_ADMIN:
        raise HTTPException(status_code=403, detail="Access denied")
    
    services = await db.services.find({"agency_id": current_user["agency_id"]}).to_list(1000)
    return [Service(**service) for service in services]

@api_router.post("/agency/services", response_model=Service)
async def create_agency_service(service_data: ServiceCreate, current_user = Depends(get_current_user)):
    """Create new service for agency"""
    if current_user["role"] != UserRole.AGENCY_ADMIN:
        raise HTTPException(status_code=403, detail="Access denied")
    
    service_dict = service_data.dict()
    service_dict.update({
        "id": str(uuid.uuid4()),
        "agency_id": current_user["agency_id"],
        "created_at": datetime.now(timezone.utc).isoformat()
    })
    
    await db.services.insert_one(service_dict)
    return Service(**service_dict)

@api_router.put("/agency/services/{service_id}", response_model=Service)
async def update_agency_service(service_id: str, service_data: ServiceCreate, current_user = Depends(get_current_user)):
    """Update agency service"""
    if current_user["role"] != UserRole.AGENCY_ADMIN:
        raise HTTPException(status_code=403, detail="Access denied")
    
    existing_service = await db.services.find_one({"id": service_id, "agency_id": current_user["agency_id"]})
    if not existing_service:
        raise HTTPException(status_code=404, detail="Service not found")
    
    update_data = service_data.dict()
    await db.services.update_one(
        {"id": service_id, "agency_id": current_user["agency_id"]},
        {"$set": update_data}
    )
    
    updated_service = await db.services.find_one({"id": service_id})
    return Service(**updated_service)

@api_router.delete("/agency/services/{service_id}")
async def delete_agency_service(service_id: str, current_user = Depends(get_current_user)):
    """Delete agency service"""
    if current_user["role"] != UserRole.AGENCY_ADMIN:
        raise HTTPException(status_code=403, detail="Access denied")
    
    result = await db.services.delete_one({"id": service_id, "agency_id": current_user["agency_id"]})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Service not found")
    
    return {"message": "Service deleted successfully"}

# Include the router in the main app
app.include_router(api_router)

# Serve static files under /api prefix so ingress routes to backend
app.mount("/api/uploads", StaticFiles(directory=str(UPLOAD_DIR)), name="uploads")

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
async def startup_event():
    """Initialize database with default data"""
    # Create default platform admin if not exists
    existing_admin = await db.platform_admins.find_one({"email": "admin@villarental.com"})
    if not existing_admin:
        admin_data = {
            "id": str(uuid.uuid4()),
            "email": "admin@villarental.com",
            "password_hash": get_password_hash("admin123"),
            "role": UserRole.PLATFORM_ADMIN,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.platform_admins.insert_one(admin_data)
        logger.info("Default platform admin created: admin@villarental.com / admin123")
    
    # Create default services
    services_count = await db.services.count_documents({})
    if services_count == 0:
        default_services = [
            {"id": str(uuid.uuid4()), "nom": "Femme de ménage", "prix": 50, "description": "Service de nettoyage", "category": "personnel"},
            {"id": str(uuid.uuid4()), "nom": "Barman", "prix": 100, "description": "Service de bar professionnel", "category": "personnel"},
            {"id": str(uuid.uuid4()), "nom": "Chef à disposition", "prix": 150, "description": "Chef cuisinier privé", "category": "personnel"},
            {"id": str(uuid.uuid4()), "nom": "Animateur", "prix": 80, "description": "Animation pour événement", "category": "personnel"},
            {"id": str(uuid.uuid4()), "nom": "Chauffeur privé", "prix": 120, "description": "Service de chauffeur", "category": "personnel"},
        ]
        await db.services.insert_many(default_services)
    
    # Create default menus
    menus_count = await db.menus.count_documents({})
    if menus_count == 0:
        default_menus = [
            {"id": str(uuid.uuid4()), "nom": "Petit déjeuner continental", "prix": 15, "description": "Viennoiseries, fruits, café", "type_repas": "petit_dejeuner"},
            {"id": str(uuid.uuid4()), "nom": "Déjeuner méditerranéen", "prix": 35, "description": "Entrée, plat, dessert", "type_repas": "dejeuner"},
            {"id": str(uuid.uuid4()), "nom": "Dîner gastronomique", "prix": 50, "description": "Menu 4 services", "type_repas": "diner"},
            {"id": str(uuid.uuid4()), "nom": "Buffet cocktail", "prix": 25, "description": "Assortiment de canapés et boissons", "type_repas": "buffet"},
        ]
        await db.menus.insert_many(default_menus)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()