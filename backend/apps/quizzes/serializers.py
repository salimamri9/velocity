from rest_framework import serializers
from .models import Quiz, Question, Choice, QuizAttempt, QuizAnswer


class ChoiceSerializer(serializers.ModelSerializer):
    class Meta:
        model = Choice
        fields = ['id', 'text', 'order', 'is_correct']
        extra_kwargs = {'is_correct': {'write_only': True}}


class QuestionSerializer(serializers.ModelSerializer):
    choices = ChoiceSerializer(many=True, required=False)

    class Meta:
        model = Question
        fields = ['id', 'quiz', 'text', 'question_type', 'points', 'order', 'choices']

    def create(self, validated_data):
        choices_data = validated_data.pop('choices', [])
        question = Question.objects.create(**validated_data)
        for index, choice_data in enumerate(choices_data):
            payload = dict(choice_data)
            payload.setdefault('order', index)
            Choice.objects.create(question=question, **payload)
        return question

    def update(self, instance, validated_data):
        choices_data = validated_data.pop('choices', None)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        if choices_data is not None:
            instance.choices.all().delete()
            for index, choice_data in enumerate(choices_data):
                payload = dict(choice_data)
                payload.setdefault('order', index)
                Choice.objects.create(question=instance, **payload)
        return instance


class QuizAnswerSerializer(serializers.ModelSerializer):
    class Meta:
        model = QuizAnswer
        fields = ['id', 'question', 'selected_choice', 'text_answer', 'is_correct', 'points_earned']
        read_only_fields = ['is_correct', 'points_earned']


class QuizAttemptSerializer(serializers.ModelSerializer):
    answers = QuizAnswerSerializer(many=True, read_only=True)

    class Meta:
        model = QuizAttempt
        fields = ['id', 'quiz', 'student', 'started_at', 'submitted_at', 'score', 'max_score', 'answers']
        read_only_fields = ['student', 'started_at', 'submitted_at', 'score', 'max_score']


class QuizSerializer(serializers.ModelSerializer):
    questions = QuestionSerializer(many=True, read_only=True)

    class Meta:
        model = Quiz
        fields = '__all__'
