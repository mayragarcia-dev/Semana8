from django.db import transaction
from rest_framework import permissions, viewsets
from rest_framework_simplejwt.authentication import JWTAuthentication

from .models import Order
from .serializers import OrderSerializer


class OrderViewSet(viewsets.ModelViewSet):
    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAuthenticated]
    authentication_classes = [JWTAuthentication]
    http_method_names = ["get", "post", "head", "options"]

    def get_queryset(self):
        queryset = Order.objects.select_related("user").prefetch_related("items__product")
        return queryset.filter(user=self.request.user)

    @transaction.atomic
    def perform_create(self, serializer):
        serializer.save()
