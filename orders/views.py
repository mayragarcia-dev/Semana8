from django.db import transaction
from rest_framework import generics, permissions, status, viewsets
from rest_framework.authentication import TokenAuthentication
from rest_framework.authtoken.models import Token
from rest_framework.response import Response

from .models import Order
from .serializers import CredentialSerializer, OrderSerializer, UserSerializer

class LoginView(generics.GenericAPIView):
    serializer_class = CredentialSerializer
    permission_classes = [permissions.AllowAny]
    authentication_classes = []

    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        if not serializer.is_valid():
            detail = serializer.errors.get("detail")
            response_status = status.HTTP_401_UNAUTHORIZED if detail else status.HTTP_400_BAD_REQUEST
            return Response(serializer.errors, status=response_status)
        user = serializer.validated_data["user"]
        token, _ = Token.objects.get_or_create(user=user)
        return Response({"user": UserSerializer(user).data, "token": token.key}, status=status.HTTP_200_OK)


class LogoutView(generics.GenericAPIView):
    permission_classes = [permissions.IsAuthenticated]
    authentication_classes = [TokenAuthentication]

    def post(self, request, *args, **kwargs):
        request.auth.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class OrderViewSet(viewsets.ModelViewSet):
    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAuthenticated]
    authentication_classes = [TokenAuthentication]
    http_method_names = ["get", "post", "head", "options"]

    def get_queryset(self):
        queryset = Order.objects.select_related("user").prefetch_related("items__product")
        if self.request.user.is_staff:
            return queryset.all()
        return queryset.filter(user=self.request.user)

    @transaction.atomic
    def perform_create(self, serializer):
        serializer.save()
