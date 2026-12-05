from decimal import Decimal
from datetime import timedelta
import secrets

from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import RefreshToken

from catalog.models import Category, Product
from .models import Order


class CheckoutTests(TestCase):
    def setUp(self):
        users = get_user_model()
        self.customer = users.objects.create_user(username="customer")
        self.staff = users.objects.create_user(username="staff", is_staff=True)
        category = Category.objects.create(name="Checkout test")
        self.product = Product.objects.create(
            category=category, name="Product", price=Decimal("19.90"), stock=1
        )
        self.other = Product.objects.create(
            category=category, name="Unavailable", price=Decimal("5.00"), stock=0
        )
        self.client = APIClient()

    def sign_in(self, user):
        token = RefreshToken.for_user(user).access_token
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")

    def test_jwt_obtain_and_refresh(self):
        password = secrets.token_urlsafe(20)
        self.customer.set_password(password)
        self.customer.save(update_fields=["password"])

        response = self.client.post(
            "/api/token/",
            {"username": self.customer.username, "password": password},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["user"]["username"], self.customer.username)
        self.assertIn("access", response.data)
        self.assertIn("refresh", response.data)

        refreshed = self.client.post(
            "/api/token/refresh/", {"refresh": response.data["refresh"]}, format="json"
        )
        self.assertEqual(refreshed.status_code, 200)
        self.assertIn("access", refreshed.data)

        failed = self.client.post(
            "/api/token/",
            {"username": self.customer.username, "password": "incorrecta"},
            format="json",
        )
        self.assertEqual(failed.status_code, 401)
        self.assertEqual(failed.data["detail"], "No active account found with the given credentials")

    def test_catalog_read_is_public_and_writes_require_staff(self):
        self.assertEqual(self.client.get("/api/products/").status_code, 200)
        self.assertEqual(self.client.get("/api/categories/").status_code, 200)

        category_payload = {"name": "Client category", "description": "No staff"}
        self.sign_in(self.customer)
        self.assertEqual(self.client.post("/api/categories/", category_payload, format="json").status_code, 403)
        self.assertEqual(self.client.post("/api/products/", {}, format="json").status_code, 403)

        self.sign_in(self.staff)
        created = self.client.post("/api/categories/", category_payload, format="json")
        self.assertEqual(created.status_code, 201)
        self.assertEqual(self.client.post("/api/products/", {}, format="json").status_code, 400)

    def test_last_unit_and_order_ownership(self):
        url = "/api/orders/"
        payload = {"items": [{"product": self.product.pk, "quantity": 1, "unit_price": "0.01"}]}
        self.assertEqual(self.client.get(url).status_code, 401)
        self.assertEqual(self.client.post(url, payload, format="json").status_code, 401)

        self.sign_in(self.customer)
        first = self.client.post(url, payload, format="json")
        second = self.client.post(url, payload, format="json")
        self.assertEqual(first.status_code, 201)
        self.assertEqual(first.data["status"], "pending")
        self.assertEqual(first.data["total"], "19.90")
        self.assertEqual(first.data["items"][0]["unit_price"], "19.90")
        self.assertEqual(second.status_code, 409)
        self.assertIn("Stock insuficiente", second.data["detail"])
        self.assertEqual(Order.objects.count(), 1)
        self.assertEqual(self.client.get(url).data["count"], 1)
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock, 0)

        self.sign_in(self.staff)
        self.assertEqual(self.client.get(url).data["count"], 0)
        self.assertEqual(self.client.get(f"{url}{first.data['id']}/").status_code, 404)

    def test_total_and_unit_price_are_calculated_from_stored_price(self):
        self.sign_in(self.customer)
        response = self.client.post("/api/orders/", {
            "total": "0.01",
            "items": [{"product": self.product.pk, "quantity": 1, "unit_price": "0.01"}],
        }, format="json")
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["total"], "19.90")
        order = Order.objects.get(pk=response.data["id"])
        self.assertEqual(order.items.get().unit_price, Decimal("19.90"))
        self.assertEqual(self.client.get(f"/api/orders/{order.pk}/").data["total"], "19.90")

    def test_expired_access_can_be_replaced_but_expired_refresh_is_rejected(self):
        refresh = RefreshToken.for_user(self.customer)
        expired_access = refresh.access_token
        expired_access.set_exp(lifetime=timedelta(seconds=-10))
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {expired_access}")
        self.assertEqual(self.client.get("/api/orders/").status_code, 401)
        self.client.credentials()
        renewed = self.client.post("/api/token/refresh/", {"refresh": str(refresh)}, format="json")
        self.assertEqual(renewed.status_code, 200)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {renewed.data['access']}")
        self.assertEqual(self.client.get("/api/orders/").status_code, 200)

        refresh.set_exp(lifetime=timedelta(seconds=-10))
        self.client.credentials()
        expired = self.client.post("/api/token/refresh/", {"refresh": str(refresh)}, format="json")
        self.assertEqual(expired.status_code, 401)

    def test_failed_line_rolls_back_previous_stock_update(self):
        self.sign_in(self.customer)
        payload = {"items": [
            {"product": self.product.pk, "quantity": 1},
            {"product": self.other.pk, "quantity": 1},
        ]}
        response = self.client.post("/api/orders/", payload, format="json")
        self.assertEqual(response.status_code, 409)
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock, 1)
        self.assertFalse(Order.objects.exists())
