from django.urls import path
from django.http import JsonResponse

def test_feedback(request):
    return JsonResponse({"message": "Feedback API working 🚀"})

urlpatterns = [
    path('', test_feedback),
]