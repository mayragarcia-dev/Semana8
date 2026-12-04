from django.conf import settings
from django.db import models

from catalog.models import Product


class Order(models.Model):
    class Status(models.TextChoices):
        PENDING = "pending", "Pendiente"
        PAID = "paid", "Pagado"
        SHIPPED = "shipped", "Enviado"
        DELIVERED = "delivered", "Entregado"
        CANCELLED = "cancelled", "Cancelado"

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="orders", verbose_name="usuario")
    created_at = models.DateTimeField("fecha", auto_now_add=True)
    status = models.CharField("estado", max_length=20, choices=Status.choices, default=Status.PENDING)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "pedido"
        verbose_name_plural = "pedidos"

    def __str__(self):
        return f"Pedido #{self.pk} — {self.user}"


class OrderItem(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="items", verbose_name="pedido")
    product = models.ForeignKey(Product, on_delete=models.PROTECT, related_name="order_items", verbose_name="producto")
    quantity = models.PositiveIntegerField("cantidad")
    unit_price = models.DecimalField("precio al comprar", max_digits=10, decimal_places=2)

    class Meta:
        ordering = ["id"]
        verbose_name = "línea de pedido"
        verbose_name_plural = "líneas de pedido"
        constraints = [models.CheckConstraint(check=models.Q(quantity__gt=0), name="order_item_quantity_gt_zero")]

    def save(self, *args, **kwargs):
        if self._state.adding and self.product_id and self.unit_price is None:
            self.unit_price = self.product.price
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.quantity} × {self.product}"
