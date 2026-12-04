from django.contrib.auth import authenticate, get_user_model
from django.db.models import F
from rest_framework import serializers
from rest_framework.exceptions import APIException

from catalog.models import Product
from .models import Order, OrderItem

User = get_user_model()


class InsufficientStock(APIException):
    status_code = 409
    default_code = "insufficient_stock"


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["id", "username", "first_name", "last_name", "email"]
        read_only_fields = fields


class CredentialSerializer(serializers.Serializer):
    username = serializers.CharField()
    password = serializers.CharField(trim_whitespace=False, write_only=True, style={"input_type": "password"})

    def validate(self, attrs):
        request = self.context.get("request")
        user = authenticate(request=request, username=attrs["username"], password=attrs["password"])
        if user is None:
            raise serializers.ValidationError({"detail": "Usuario o contraseña incorrectos."})
        attrs["user"] = user
        return attrs


class OrderItemSerializer(serializers.ModelSerializer):
    product = serializers.PrimaryKeyRelatedField(queryset=Product.objects.all())
    product_name = serializers.CharField(source="product.name", read_only=True)
    unit_price = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)

    class Meta:
        model = OrderItem
        fields = ["id", "product", "product_name", "quantity", "unit_price"]
        read_only_fields = ["id", "unit_price"]

    def validate_quantity(self, value):
        if value < 1:
            raise serializers.ValidationError("La cantidad debe ser mayor que cero.")
        return value


class OrderSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)
    items = OrderItemSerializer(many=True)
    total = serializers.SerializerMethodField()

    class Meta:
        model = Order
        fields = ["id", "user", "created_at", "status", "items", "total"]
        read_only_fields = ["id", "user", "created_at", "status"]

    def validate_items(self, items):
        if not items:
            raise serializers.ValidationError("El pedido debe incluir al menos un producto.")
        if len({item["product"].pk for item in items}) != len(items):
            raise serializers.ValidationError("Envía una sola línea por producto.")
        return items

    def get_total(self, order):
        return format(sum(item.quantity * item.unit_price for item in order.items.all()), ".2f")

    def create(self, validated_data):
        items_data = validated_data.pop("items")
        lines = []
        for item in sorted(items_data, key=lambda line: line["product"].pk):
            product = item["product"]
            quantity = item["quantity"]
            updated = Product.objects.filter(pk=product.pk, stock__gte=quantity).update(
                stock=F("stock") - quantity
            )
            if not updated:
                raise InsufficientStock(f"Stock insuficiente para «{product.name}».")
            product.refresh_from_db(fields=["price"])
            lines.append(OrderItem(product=product, quantity=quantity, unit_price=product.price))

        order = Order.objects.create(user=self.context["request"].user, **validated_data)
        for line in lines:
            line.order = order
        OrderItem.objects.bulk_create(lines)
        return order
