from django.utils import timezone
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated

from core.permissions import IsAdminOrInstructor, IsStudent
from .models import Quiz, Question, QuizAttempt, QuizAnswer, Choice
from .serializers import (
    QuizSerializer,
    QuestionSerializer,
    QuizAttemptSerializer,
)


class QuizViewSet(viewsets.ModelViewSet):
    queryset = Quiz.objects.all()
    serializer_class = QuizSerializer
    permission_classes = [IsAuthenticated]

    def get_permissions(self):
        if self.action in ['create', 'update', 'partial_update', 'destroy', 'add_question']:
            return [IsAdminOrInstructor()]
        return [IsAuthenticated()]

    @action(detail=True, methods=['post'], permission_classes=[IsAdminOrInstructor])
    def add_question(self, request, pk=None):
        quiz = self.get_object()
        serializer = QuestionSerializer(data={**request.data, 'quiz': quiz.id})
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'], permission_classes=[IsStudent])
    def start(self, request, pk=None):
        quiz = self.get_object()
        attempt = QuizAttempt.objects.create(
            quiz=quiz,
            student=request.user,
            max_score=sum(q.points for q in quiz.questions.all()),
        )
        return Response(QuizAttemptSerializer(attempt).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'], url_path='attempts/(?P<attempt_id>[^/.]+)/submit', permission_classes=[IsStudent])
    def submit_attempt(self, request, pk=None, attempt_id=None):
        quiz = self.get_object()
        try:
            attempt = QuizAttempt.objects.get(id=attempt_id, quiz=quiz, student=request.user)
        except QuizAttempt.DoesNotExist:
            return Response({'detail': 'Attempt not found.'}, status=status.HTTP_404_NOT_FOUND)

        if attempt.submitted_at:
            return Response({'detail': 'Attempt already submitted.'}, status=status.HTTP_400_BAD_REQUEST)

        answers = request.data.get('answers', [])
        total_score = 0

        for item in answers:
            question_id = item.get('question')
            selected_choice_id = item.get('selected_choice')
            text_answer = item.get('text_answer')

            try:
                question = Question.objects.get(id=question_id, quiz=quiz)
            except Question.DoesNotExist:
                continue

            is_correct = False
            points_earned = 0
            selected_choice = None

            if question.question_type in ['mcq', 'true_false'] and selected_choice_id:
                try:
                    selected_choice = Choice.objects.get(id=selected_choice_id, question=question)
                    is_correct = selected_choice.is_correct
                    points_earned = question.points if is_correct else 0
                except Choice.DoesNotExist:
                    pass

            QuizAnswer.objects.update_or_create(
                attempt=attempt,
                question=question,
                defaults={
                    'selected_choice': selected_choice,
                    'text_answer': text_answer,
                    'is_correct': is_correct,
                    'points_earned': points_earned,
                },
            )
            total_score += points_earned

        attempt.score = total_score
        attempt.submitted_at = timezone.now()
        attempt.save(update_fields=['score', 'submitted_at'])

        return Response(QuizAttemptSerializer(attempt).data)

    @action(detail=True, methods=['get'], permission_classes=[IsAuthenticated])
    def attempts(self, request, pk=None):
        quiz = self.get_object()
        queryset = quiz.attempts.all()
        if request.user.role == 'student':
            queryset = queryset.filter(student=request.user)
        return Response(QuizAttemptSerializer(queryset, many=True).data)
