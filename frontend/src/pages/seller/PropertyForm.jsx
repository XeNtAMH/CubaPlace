import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Building2,
  ImagePlus,
  Info,
  MessageCircle,
  Plus,
  Save,
  Star,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { api, getErrorMessage } from "../../lib/api";
import { usePageTitle, whatsappLink } from "../../lib/format";
import {
  AMENITY_SUGGESTIONS,
  CURRENCIES,
  LISTING_TYPES,
  PROPERTY_TYPES,
  PROVINCES,
} from "../../lib/constants";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { DashHeader } from "../../components/DashHeader";
import { PageLoading } from "../../components/Spinner";

const SUPPORT_WHATSAPP = import.meta.env.VITE_SUPPORT_WHATSAPP || "5356203081";
const ACTIVATION_MESSAGE =
  "Hola, quiero activar mi cuenta de vendedor en CubaPlace para publicar mis anuncios. Mi correo es: ";

const INITIAL = {
  title: "",
  description: "",
  property_type: "house",
  listing_type: "sale",
  status: "draft",
  price: "",
  currency: "USD",
  bedrooms: "0",
  bathrooms: "0",
  area_m2: "0",
  land_m2: "0",
  parking_spaces: "0",
  year_built: "",
  address: "",
  neighborhood: "",
  city: "",
  province: "La Habana",
  country: "Cuba",
  latitude: "",
  longitude: "",
  amenities: [],
  contact_name: "",
  contact_phone: "",
  contact_whatsapp: "",
};

export default function PropertyForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const fileInput = useRef(null);
  const galleryInput = useRef(null);

  usePageTitle(isEdit ? "Editar anuncio" : "Publicar inmueble");

  const [form, setForm] = useState(INITIAL);
  const [property, setProperty] = useState(null);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [coverFile, setCoverFile] = useState(null);
  const [coverPreview, setCoverPreview] = useState("");
  const [galleryFiles, setGalleryFiles] = useState([]);
  const [galleryPreviews, setGalleryPreviews] = useState([]);
  const [amenityInput, setAmenityInput] = useState("");

  useEffect(() => {
    if (isEdit) return;
    setForm((current) => ({
      ...current,
      contact_name: user?.display_name || "",
      contact_phone: user?.phone || "",
      contact_whatsapp: user?.whatsapp || user?.phone || "",
    }));
  }, [isEdit, user]);

  const loadProperty = async () => {
    const response = await api.get(`/my/properties/${id}/`);
    const data = response.data;
    setProperty(data);
    setForm({
      title: data.title || "",
      description: data.description || "",
      property_type: data.property_type || "house",
      listing_type: data.listing_type || "sale",
      status: data.status || "draft",
      price: data.price || "",
      currency: data.currency || "USD",
      bedrooms: String(data.bedrooms ?? 0),
      bathrooms: String(data.bathrooms ?? 0),
      area_m2: String(data.area_m2 ?? 0),
      land_m2: String(data.land_m2 ?? 0),
      parking_spaces: String(data.parking_spaces ?? 0),
      year_built: data.year_built ? String(data.year_built) : "",
      address: data.address || "",
      neighborhood: data.neighborhood || "",
      city: data.city || "",
      province: data.province || "La Habana",
      country: data.country || "Cuba",
      latitude: data.latitude || "",
      longitude: data.longitude || "",
      amenities: data.amenities || [],
      contact_name: data.contact_name || "",
      contact_phone: data.contact_phone || "",
      contact_whatsapp: data.contact_whatsapp || "",
    });
    setCoverPreview(data.cover_url || "");
  };

  useEffect(() => {
    if (!isEdit) return;
    let active = true;
    setLoading(true);
    loadProperty()
      .catch((err) => {
        if (active) setError(getErrorMessage(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, isEdit]);

  useEffect(() => {
    const urls = galleryFiles.map((file) => URL.createObjectURL(file));
    setGalleryPreviews(urls);
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, [galleryFiles]);

  const update = (key) => (event) => {
    setForm((current) => ({ ...current, [key]: event.target.value }));
  };

  const addAmenity = (value) => {
    const clean = value.trim();
    if (!clean) return;
    setForm((current) =>
      current.amenities.includes(clean)
        ? current
        : { ...current, amenities: [...current.amenities, clean] },
    );
    setAmenityInput("");
  };

  const removeAmenity = (amenity) => {
    setForm((current) => ({
      ...current,
      amenities: current.amenities.filter((item) => item !== amenity),
    }));
  };

  const handleCoverChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setCoverFile(file);
    setCoverPreview(URL.createObjectURL(file));
  };

  const handleGalleryChange = (event) => {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;
    setGalleryFiles((current) => [...current, ...files]);
    event.target.value = "";
  };

  const buildPayload = () => {
    const payload = new FormData();
    Object.entries(form).forEach(([key, value]) => {
      if (key === "amenities") {
        payload.append("amenities", JSON.stringify(value));
        return;
      }
      if (value === "" || value === null || value === undefined) return;
      payload.append(key, value);
    });
    if (coverFile) payload.append("cover_image", coverFile);
    return payload;
  };

  const uploadGallery = async (propertyId, files) => {
    for (const file of files) {
      const payload = new FormData();
      payload.append("image", file);
      await api.post(`/my/properties/${propertyId}/images/`, payload);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const payload = buildPayload();
      let saved;
      if (isEdit) {
        const response = await api.patch(`/my/properties/${id}/`, payload);
        saved = response.data;
      } else {
        const response = await api.post("/my/properties/", payload);
        saved = response.data;
      }

      if (galleryFiles.length) {
        try {
          await uploadGallery(saved.id, galleryFiles);
        } catch (uploadError) {
          toast.error(
            `El anuncio se guardó, pero algunas fotos no se subieron: ${getErrorMessage(
              uploadError,
            )}`,
          );
        }
      }

      toast.success(isEdit ? "Anuncio actualizado." : "Anuncio creado.");
      setGalleryFiles([]);
      if (!isEdit) {
        navigate(`/vender/propiedades/${saved.id}/editar`, { replace: true });
      } else {
        await loadProperty();
      }
    } catch (err) {
      setError(getErrorMessage(err));
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setSaving(false);
    }
  };

  const deleteImage = async (imageId) => {
    if (!window.confirm("¿Eliminar esta foto de la galería?")) return;
    try {
      await api.delete(`/my/properties/${id}/images/${imageId}/`);
      toast.success("Foto eliminada.");
      await loadProperty();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const setAsCover = async (imageId) => {
    try {
      await api.post(`/my/properties/${id}/images/${imageId}/cover/`);
      toast.success("Portada actualizada.");
      await loadProperty();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  if (loading) return <PageLoading label="Cargando anuncio..." />;

  const subscription = user?.subscription;

  return (
    <div className="dash-page">
      <DashHeader
        eyebrow={isEdit ? "Editar anuncio" : "Nuevo anuncio"}
        title={isEdit ? form.title || "Editar anuncio" : "Publica tu inmueble"}
        subtitle="Completa la información que verán los compradores."
        actions={
          <Link to="/vender/propiedades" className="btn btn-secondary">
            <ArrowLeft size={16} /> Volver
          </Link>
        }
      />

      {!subscription?.has_access && (
        <div className="banner banner-warning">
          <span className="banner-icon">
            <Info size={20} />
          </span>
          <div>
            <strong>Tu cuenta aún no está activa</strong>
            <p>
              Puedes guardar el anuncio como borrador. Cuando el administrador
              confirme tu pago por Transfermóvil, podrás publicarlo y se mostrará
              en el catálogo.
            </p>
          </div>
          <a
            href={whatsappLink(SUPPORT_WHATSAPP, ACTIVATION_MESSAGE)}
            target="_blank"
            rel="noreferrer"
            className="btn btn-whatsapp btn-sm"
          >
            <MessageCircle size={15} /> Contactar al administrador
          </a>
        </div>
      )}

      {error && <div className="alert alert-error">{error}</div>}

      <form onSubmit={handleSubmit} className="property-form">
        <section className="form-section">
          <div className="form-section-head">
            <h2>Información principal</h2>
            <p>Un título claro y una descripción honesta generan más contactos.</p>
          </div>
          <div className="form-grid">
            <label className="field span-2">
              <span>Título del anuncio *</span>
              <input
                type="text"
                required
                maxLength={160}
                placeholder="Ej. Casa moderna con piscina en Miramar"
                value={form.title}
                onChange={update("title")}
              />
            </label>

            <label className="field span-2">
              <span>Descripción *</span>
              <textarea
                rows="6"
                required
                placeholder="Describe el estado, distribución, entorno y cualquier detalle importante..."
                value={form.description}
                onChange={update("description")}
              />
            </label>

            <label className="field">
              <span>Tipo de inmueble *</span>
              <select value={form.property_type} onChange={update("property_type")}>
                {PROPERTY_TYPES.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="field">
              <span>Operación *</span>
              <select value={form.listing_type} onChange={update("listing_type")}>
                {LISTING_TYPES.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="field">
              <span>Estado del anuncio</span>
              <select value={form.status} onChange={update("status")}>
                <option value="draft">Borrador (no visible)</option>
                <option value="published">Publicado</option>
                <option value="sold">Vendido</option>
                <option value="archived">Archivado</option>
              </select>
            </label>
          </div>
        </section>

        <section className="form-section">
          <div className="form-section-head">
            <h2>Precio y medidas</h2>
            <p>Los datos exactos ayudan a filtrar mejor a los interesados.</p>
          </div>
          <div className="form-grid form-grid-3">
            <label className="field">
              <span>Precio *</span>
              <input
                type="number"
                min="0"
                step="0.01"
                required
                value={form.price}
                onChange={update("price")}
              />
            </label>
            <label className="field">
              <span>Moneda</span>
              <select value={form.currency} onChange={update("currency")}>
                {CURRENCIES.map((currency) => (
                  <option key={currency} value={currency}>
                    {currency}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Habitaciones</span>
              <input
                type="number"
                min="0"
                value={form.bedrooms}
                onChange={update("bedrooms")}
              />
            </label>
            <label className="field">
              <span>Baños</span>
              <input
                type="number"
                min="0"
                step="0.5"
                value={form.bathrooms}
                onChange={update("bathrooms")}
              />
            </label>
            <label className="field">
              <span>Superficie construida (m²)</span>
              <input
                type="number"
                min="0"
                value={form.area_m2}
                onChange={update("area_m2")}
              />
            </label>
            <label className="field">
              <span>Terreno (m²)</span>
              <input
                type="number"
                min="0"
                value={form.land_m2}
                onChange={update("land_m2")}
              />
            </label>
            <label className="field">
              <span>Parqueos</span>
              <input
                type="number"
                min="0"
                value={form.parking_spaces}
                onChange={update("parking_spaces")}
              />
            </label>
            <label className="field">
              <span>Año de construcción</span>
              <input
                type="number"
                min="1800"
                max="2100"
                placeholder="Opcional"
                value={form.year_built}
                onChange={update("year_built")}
              />
            </label>
          </div>
        </section>

        <section className="form-section">
          <div className="form-section-head">
            <h2>Ubicación</h2>
            <p>La dirección exacta solo se muestra en la ficha del anuncio.</p>
          </div>
          <div className="form-grid">
            <label className="field span-2">
              <span>Dirección *</span>
              <input
                type="text"
                required
                placeholder="Calle, número, entre calles"
                value={form.address}
                onChange={update("address")}
              />
            </label>
            <label className="field">
              <span>Reparto / barrio</span>
              <input
                type="text"
                value={form.neighborhood}
                onChange={update("neighborhood")}
              />
            </label>
            <label className="field">
              <span>Ciudad *</span>
              <input
                type="text"
                required
                value={form.city}
                onChange={update("city")}
              />
            </label>
            <label className="field">
              <span>Provincia *</span>
              <select value={form.province} onChange={update("province")}>
                {PROVINCES.map((province) => (
                  <option key={province} value={province}>
                    {province}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>País</span>
              <input
                type="text"
                value={form.country}
                onChange={update("country")}
              />
            </label>
            <label className="field">
              <span>Latitud</span>
              <input
                type="number"
                step="0.000001"
                placeholder="23.136700"
                value={form.latitude}
                onChange={update("latitude")}
              />
            </label>
            <label className="field">
              <span>Longitud</span>
              <input
                type="number"
                step="0.000001"
                placeholder="-82.383300"
                value={form.longitude}
                onChange={update("longitude")}
              />
            </label>
          </div>
        </section>

        <section className="form-section">
          <div className="form-section-head">
            <h2>Comodidades</h2>
            <p>Añade las características que diferencian tu inmueble.</p>
          </div>

          <div className="amenity-editor">
            {form.amenities.map((amenity) => (
              <span key={amenity} className="amenity-tag">
                {amenity}
                <button
                  type="button"
                  onClick={() => removeAmenity(amenity)}
                  aria-label={`Quitar ${amenity}`}
                >
                  <X size={13} />
                </button>
              </span>
            ))}
          </div>

          <div className="amenity-input-row">
            <input
              type="text"
              placeholder="Escribe una comodidad y pulsa Enter"
              value={amenityInput}
              onChange={(event) => setAmenityInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  addAmenity(amenityInput);
                }
              }}
            />
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => addAmenity(amenityInput)}
            >
              <Plus size={15} /> Añadir
            </button>
          </div>

          <div className="amenity-suggestions">
            {AMENITY_SUGGESTIONS.filter(
              (amenity) => !form.amenities.includes(amenity),
            )
              .slice(0, 8)
              .map((amenity) => (
                <button
                  key={amenity}
                  type="button"
                  className="amenity-suggestion"
                  onClick={() => addAmenity(amenity)}
                >
                  + {amenity}
                </button>
              ))}
          </div>
        </section>

        <section className="form-section">
          <div className="form-section-head">
            <h2>Datos de contacto</h2>
            <p>Así te contactarán los interesados. Usa un número con WhatsApp.</p>
          </div>
          <div className="form-grid form-grid-3">
            <label className="field">
              <span>Nombre</span>
              <input
                type="text"
                value={form.contact_name}
                onChange={update("contact_name")}
              />
            </label>
            <label className="field">
              <span>Teléfono</span>
              <input
                type="tel"
                value={form.contact_phone}
                onChange={update("contact_phone")}
              />
            </label>
            <label className="field">
              <span>WhatsApp</span>
              <input
                type="tel"
                value={form.contact_whatsapp}
                onChange={update("contact_whatsapp")}
              />
            </label>
          </div>
        </section>

        <section className="form-section">
          <div className="form-section-head">
            <h2>Fotos</h2>
            <p>
              La portada es la primera impresión. Añade una galería con las
              mejores vistas del inmueble.
            </p>
          </div>

          <div className="image-form-grid">
            <div>
              <h3 className="image-form-title">Foto de portada</h3>
              <div
                className={`cover-upload ${coverPreview ? "has-image" : ""}`}
                onClick={() => fileInput.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(event) => {
                  if (event.key === "Enter") fileInput.current?.click();
                }}
              >
                {coverPreview ? (
                  <>
                    <img src={coverPreview} alt="Portada del anuncio" />
                    <span className="cover-upload-overlay">
                      <Upload size={18} /> Cambiar portada
                    </span>
                  </>
                ) : (
                  <>
                    <ImagePlus size={30} />
                    <strong>Subir portada</strong>
                    <span>JPG, PNG o WebP · máx. 10 MB</span>
                  </>
                )}
              </div>
              <input
                ref={fileInput}
                type="file"
                accept="image/*"
                className="visually-hidden"
                onChange={handleCoverChange}
              />
            </div>

            <div>
              <h3 className="image-form-title">Galería</h3>
              <button
                type="button"
                className="gallery-upload"
                onClick={() => galleryInput.current?.click()}
              >
                <ImagePlus size={26} />
                <strong>Añadir fotos</strong>
                <span>Puedes seleccionar varias a la vez</span>
              </button>
              <input
                ref={galleryInput}
                type="file"
                accept="image/*"
                multiple
                className="visually-hidden"
                onChange={handleGalleryChange}
              />

              {galleryPreviews.length > 0 && (
                <div className="gallery-preview-grid">
                  {galleryPreviews.map((preview, index) => (
                    <div key={preview} className="gallery-preview">
                      <img src={preview} alt={`Nueva foto ${index + 1}`} />
                      <button
                        type="button"
                        onClick={() =>
                          setGalleryFiles((current) =>
                            current.filter((_, itemIndex) => itemIndex !== index),
                          )
                        }
                        aria-label="Quitar foto"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {property?.images?.length > 0 && (
                <>
                  <h3 className="image-form-title image-form-title-spaced">
                    Fotos actuales
                  </h3>
                  <div className="gallery-preview-grid">
                    {property.images.map((image) => (
                      <div key={image.id} className="gallery-preview existing">
                        <img src={image.url} alt={image.caption || "Foto"} />
                        <div className="gallery-preview-actions">
                          <button
                            type="button"
                            title="Usar como portada"
                            onClick={() => setAsCover(image.id)}
                          >
                            <Star size={14} />
                          </button>
                          <button
                            type="button"
                            title="Eliminar foto"
                            onClick={() => deleteImage(image.id)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </section>

        <div className="form-actions">
          <Link to="/vender/propiedades" className="btn btn-ghost">
            Cancelar
          </Link>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            <Save size={17} />
            {saving ? "Guardando..." : isEdit ? "Guardar cambios" : "Crear anuncio"}
          </button>
        </div>
      </form>

      <div className="form-tip">
        <Building2 size={18} />
        <p>
          Los anuncios publicados con una suscripción activa aparecen en el
          catálogo público. Si tu plan vence, se ocultan automáticamente sin
          perder la información.
        </p>
      </div>
    </div>
  );
}
