from django.contrib import admin
from django.conf import settings
from django.conf.urls.static import static
from django.urls import include, path
from rest_framework.routers import DefaultRouter

from catalog.views import CategoryViewSet, ProductViewSet
from orders.views import OrderViewSet, LoginView, LogoutView
from quiz.views import ExamViewSet, OptionViewSet, QuestionViewSet

api_router = DefaultRouter()
api_router.register("exams", ExamViewSet, basename="exam")
api_router.register("questions", QuestionViewSet, basename="question")
api_router.register("options", OptionViewSet, basename="option")
api_router.register("categories", CategoryViewSet, basename="category")
api_router.register("products", ProductViewSet, basename="product")
api_router.register("orders", OrderViewSet, basename="order")

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/", include(api_router.urls)),
    path("api/auth/login/", LoginView.as_view(), name="api-login"),
    path("api/auth/logout/", LogoutView.as_view(), name="api-logout"),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
