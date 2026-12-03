from django.contrib import admin
from django.utils.html import format_html

from .models import Property, PropertyImage


class PropertyImageInline(admin.TabularInline):
    model = PropertyImage
    extra = 0
    readonly_fields = ("created_at",)


@admin.register(Property)
class PropertyAdmin(admin.ModelAdmin):
    list_display = (
        "title",
        "owner",
        "city",
        "price",
        "currency",
        "status",
        "is_featured",
        "admin_hidden",
        "visibility",
        "created_at",
    )
    list_filter = (
        "status",
        "property_type",
        "listing_type",
        "admin_hidden",
        "is_featured",
        "province",
    )
    search_fields = ("title", "address", "city", "owner__email", "owner__full_name")
    autocomplete_fields = ("owner",)
    prepopulated_fields = {"slug": ("title",)}
    inlines = [PropertyImageInline]
    readonly_fields = (
        "views_count",
        "published_at",
        "created_at",
        "updated_at",
        "deleted_at",
        "cover_preview",
    )
    fieldsets = (
        (
            "Información principal",
            {
                "fields": (
                    "owner",
                    "title",
                    "slug",
                    "description",
                    "property_type",
                    "listing_type",
                    "status",
                )
            },
        ),
        (
            "Precio y medidas",
            {
                "fields": (
                    "price",
                    "currency",
                    "bedrooms",
                    "bathrooms",
                    "area_m2",
                    "land_m2",
                    "parking_spaces",
                    "year_built",
                )
            },
        ),
        (
            "Ubicación",
            {
                "fields": (
                    "address",
                    "neighborhood",
                    "city",
                    "province",
                    "country",
                    "latitude",
                    "longitude",
                )
            },
        ),
        ("Contacto", {"fields": ("contact_name", "contact_phone", "contact_whatsapp")}),
        ("Multimedia", {"fields": ("cover_image", "cover_preview", "amenities")}),
        (
            "Moderación",
            {
                "fields": (
                    "is_featured",
                    "admin_hidden",
                    "admin_hidden_reason",
                    "views_count",
                )
            },
        ),
        (
            "Fechas",
            {
                "fields": (
                    "published_at",
                    "created_at",
                    "updated_at",
                    "deleted_at",
                )
            },
        ),
    )
    actions = ("make_featured", "remove_featured", "hide_listings", "show_listings")

    @admin.display(description="Visibilidad")
    def visibility(self, obj):
        return obj.visibility

    @admin.display(description="Portada")
    def cover_preview(self, obj):
        if not obj.cover_image:
            return "Sin portada"
        return format_html(
            '<img src="{}" style="max-height:160px;border-radius:8px" />',
            obj.cover_image.url,
        )

    @admin.action(description="Destacar anuncios")
    def make_featured(self, request, queryset):
        queryset.update(is_featured=True)

    @admin.action(description="Quitar destacado")
    def remove_featured(self, request, queryset):
        queryset.update(is_featured=False)

    @admin.action(description="Ocultar por moderación")
    def hide_listings(self, request, queryset):
        queryset.update(admin_hidden=True, admin_hidden_reason="Acción desde Django admin")

    @admin.action(description="Quitar ocultamiento")
    def show_listings(self, request, queryset):
        queryset.update(admin_hidden=False, admin_hidden_reason="")
