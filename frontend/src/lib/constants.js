export const PROPERTY_TYPES = [
  { value: "house", label: "Casa" },
  { value: "apartment", label: "Apartamento" },
  { value: "land", label: "Terreno" },
  { value: "commercial", label: "Local comercial" },
  { value: "other", label: "Otro" },
];

export const LISTING_TYPES = [
  { value: "sale", label: "Venta" },
  { value: "rent", label: "Alquiler" },
];

export const CURRENCIES = ["USD", "EUR", "CUP", "MLC"];

export const PROPERTY_STATUS = [
  { value: "draft", label: "Borrador" },
  { value: "published", label: "Publicado" },
  { value: "sold", label: "Vendido" },
  { value: "archived", label: "Archivado" },
];

export const VISIBILITY = {
  public: { label: "Visible al público", tone: "success" },
  hidden_subscription: { label: "Oculto por suscripción", tone: "danger" },
  hidden_moderation: { label: "Oculto por moderación", tone: "warning" },
  hidden_account: { label: "Cuenta desactivada", tone: "danger" },
  draft: { label: "Borrador", tone: "neutral" },
  sold: { label: "Vendido", tone: "neutral" },
  archived: { label: "Archivado", tone: "neutral" },
  deleted: { label: "Eliminado", tone: "neutral" },
};

export const LEAD_STATUS = [
  { value: "new", label: "Nuevo", tone: "warning" },
  { value: "contacted", label: "Contactado", tone: "info" },
  { value: "closed", label: "Cerrado", tone: "success" },
  { value: "spam", label: "Spam", tone: "danger" },
];

export const AMENITY_SUGGESTIONS = [
  "Piscina",
  "Garaje",
  "Terraza",
  "Balcón",
  "Jardín",
  "Aire acondicionado",
  "Amueblado",
  "Vista al mar",
  "Patio",
  "Ascensor",
  "Seguridad",
  "Internet",
];

export const PROVINCES = [
  "Pinar del Río",
  "Artemisa",
  "La Habana",
  "Mayabeque",
  "Matanzas",
  "Cienfuegos",
  "Villa Clara",
  "Sancti Spíritus",
  "Ciego de Ávila",
  "Camagüey",
  "Las Tunas",
  "Holguín",
  "Granma",
  "Santiago de Cuba",
  "Guantánamo",
  "Isla de la Juventud",
];
