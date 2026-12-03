import django_filters

from .models import Property


class PropertyFilter(django_filters.FilterSet):
    city = django_filters.CharFilter(lookup_expr="iexact")
    province = django_filters.CharFilter(lookup_expr="iexact")
    property_type = django_filters.CharFilter(lookup_expr="exact")
    listing_type = django_filters.CharFilter(lookup_expr="exact")
    status = django_filters.CharFilter(lookup_expr="exact")
    currency = django_filters.CharFilter(lookup_expr="iexact")
    min_price = django_filters.NumberFilter(field_name="price", lookup_expr="gte")
    max_price = django_filters.NumberFilter(field_name="price", lookup_expr="lte")
    bedrooms = django_filters.NumberFilter(field_name="bedrooms", lookup_expr="gte")
    bathrooms = django_filters.NumberFilter(field_name="bathrooms", lookup_expr="gte")
    min_area = django_filters.NumberFilter(field_name="area_m2", lookup_expr="gte")
    is_featured = django_filters.BooleanFilter(field_name="is_featured")
    admin_hidden = django_filters.BooleanFilter(field_name="admin_hidden")

    class Meta:
        model = Property
        fields = (
            "city",
            "province",
            "property_type",
            "listing_type",
            "status",
            "currency",
            "min_price",
            "max_price",
            "bedrooms",
            "bathrooms",
            "min_area",
            "is_featured",
            "admin_hidden",
        )
