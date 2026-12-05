from django.contrib import admin
from django.conf import settings
from django.conf.urls.static import static
from django.urls import include, path
from rest_framework.routers import DefaultRouter

from catalog.views import CategoryViewSet, ProductViewSet
from orders.serializers import CatalogTokenObtainPairSerializer
from orders.views import OrderViewSet
from quiz.views import ExamViewSet, OptionViewSet, QuestionViewSet
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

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
    path("api/token/", TokenObtainPairView.as_view(serializer_class=CatalogTokenObtainPairSerializer), name="token_obtain_pair"),
    path("api/token/refresh/", TokenRefreshView.as_view(), name="token_refresh"),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
