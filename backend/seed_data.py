#!/usr/bin/env python
"""
Database seed script for LMS Portal
Creates realistic sample data for testing and demonstration
"""
import os
import sys
import django
import random
from datetime import datetime, timedelta

# Setup Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
django.setup()

from django.contrib.auth import get_user_model
from courses.models import Category, Course, CourseMaterial, Enrollment
from assignments.models import Assignment, Submission
from quizzes.models import Quiz, Question, Choice, QuizAttempt
from announcements.models import Announcement
from grades.models import Grade

User = get_user_model()

def clear_data():
    """Clear existing data"""
    print("Clearing existing data...")
    Grade.objects.all().delete()
    QuizAttempt.objects.all().delete()
    Choice.objects.all().delete()
    Question.objects.all().delete()
    Quiz.objects.all().delete()
    Submission.objects.all().delete()
    Assignment.objects.all().delete()
    Announcement.objects.all().delete()
    CourseMaterial.objects.all().delete()
    Enrollment.objects.all().delete()
    Course.objects.all().delete()
    Category.objects.all().delete()
    User.objects.filter(is_superuser=False).delete()
    print("Data cleared.")

def create_users():
    """Create sample users"""
    print("Creating users...")
    
    # Create admin
    admin = User.objects.create_superuser(
        username='admin',
        email='admin@lms.edu',
        password='admin123',
        first_name='System',
        last_name='Administrator',
        role='admin'
    )
    
    # Instructors
    instructors_data = [
        {'username': 'prof.johnson', 'email': 'johnson@lms.edu', 'first_name': 'Sarah', 'last_name': 'Johnson', 'bio': 'PhD in Computer Science from MIT. 15 years of teaching experience.'},
        {'username': 'dr.chen', 'email': 'chen@lms.edu', 'first_name': 'Michael', 'last_name': 'Chen', 'bio': 'Data Science researcher and industry consultant. Author of "Modern ML Practices".'},
        {'username': 'prof.williams', 'email': 'williams@lms.edu', 'first_name': 'Emily', 'last_name': 'Williams', 'bio': 'Expert in web development and cloud architecture. Former Google engineer.'},
        {'username': 'dr.martinez', 'email': 'martinez@lms.edu', 'first_name': 'Carlos', 'last_name': 'Martinez', 'bio': 'Cybersecurity specialist with 10+ years in enterprise security.'},
        {'username': 'prof.kim', 'email': 'kim@lms.edu', 'first_name': 'Jessica', 'last_name': 'Kim', 'bio': 'Mobile development expert. Created apps with 10M+ downloads.'},
    ]
    
    instructors = []
    for data in instructors_data:
        instructor = User.objects.create_user(
            username=data['username'],
            email=data['email'],
            password='instructor123',
            first_name=data['first_name'],
            last_name=data['last_name'],
            role='instructor',
            bio=data['bio']
        )
        instructors.append(instructor)
    
    # Students
    students_data = [
        {'username': 'alex.smith', 'email': 'alex.smith@student.lms.edu', 'first_name': 'Alex', 'last_name': 'Smith'},
        {'username': 'emma.davis', 'email': 'emma.davis@student.lms.edu', 'first_name': 'Emma', 'last_name': 'Davis'},
        {'username': 'james.wilson', 'email': 'james.wilson@student.lms.edu', 'first_name': 'James', 'last_name': 'Wilson'},
        {'username': 'olivia.brown', 'email': 'olivia.brown@student.lms.edu', 'first_name': 'Olivia', 'last_name': 'Brown'},
        {'username': 'noah.taylor', 'email': 'noah.taylor@student.lms.edu', 'first_name': 'Noah', 'last_name': 'Taylor'},
        {'username': 'sophia.anderson', 'email': 'sophia.anderson@student.lms.edu', 'first_name': 'Sophia', 'last_name': 'Anderson'},
        {'username': 'liam.thomas', 'email': 'liam.thomas@student.lms.edu', 'first_name': 'Liam', 'last_name': 'Thomas'},
        {'username': 'ava.jackson', 'email': 'ava.jackson@student.lms.edu', 'first_name': 'Ava', 'last_name': 'Jackson'},
        {'username': 'william.white', 'email': 'william.white@student.lms.edu', 'first_name': 'William', 'last_name': 'White'},
        {'username': 'isabella.harris', 'email': 'isabella.harris@student.lms.edu', 'first_name': 'Isabella', 'last_name': 'Harris'},
        {'username': 'mason.martin', 'email': 'mason.martin@student.lms.edu', 'first_name': 'Mason', 'last_name': 'Martin'},
        {'username': 'mia.garcia', 'email': 'mia.garcia@student.lms.edu', 'first_name': 'Mia', 'last_name': 'Garcia'},
    ]
    
    students = []
    for data in students_data:
        student = User.objects.create_user(
            username=data['username'],
            email=data['email'],
            password='student123',
            first_name=data['first_name'],
            last_name=data['last_name'],
            role='student'
        )
        students.append(student)
    
    print(f"Created {len(instructors)} instructors and {len(students)} students")
    return admin, instructors, students

def create_categories():
    """Create course categories"""
    print("Creating categories...")
    
    categories_data = [
        {'name': 'Programming', 'description': 'Learn various programming languages and paradigms'},
        {'name': 'Data Science', 'description': 'Analytics, machine learning, and data visualization'},
        {'name': 'Web Development', 'description': 'Frontend, backend, and full-stack web development'},
        {'name': 'Cybersecurity', 'description': 'Security practices, ethical hacking, and defense'},
        {'name': 'Mobile Development', 'description': 'iOS, Android, and cross-platform development'},
        {'name': 'Cloud Computing', 'description': 'AWS, Azure, GCP, and cloud architecture'},
        {'name': 'DevOps', 'description': 'CI/CD, containers, and infrastructure automation'},
    ]
    
    categories = []
    for data in categories_data:
        cat = Category.objects.create(**data)
        categories.append(cat)
    
    print(f"Created {len(categories)} categories")
    return categories

def create_courses(instructors, categories):
    """Create sample courses"""
    print("Creating courses...")
    
    courses_data = [
        # Programming
        {'title': 'Python Fundamentals', 'description': 'Master Python from basics to advanced concepts. Learn data structures, OOP, file handling, and more. Perfect for beginners.', 'instructor': instructors[0], 'category': categories[0], 'max_students': 50},
        {'title': 'Advanced JavaScript', 'description': 'Deep dive into modern JavaScript including ES6+, async programming, closures, and design patterns.', 'instructor': instructors[2], 'category': categories[0], 'max_students': 40},
        {'title': 'Go for Backend Development', 'description': 'Build high-performance backend services with Go. Covers concurrency, APIs, and microservices.', 'instructor': instructors[0], 'category': categories[0], 'max_students': 35},
        
        # Data Science
        {'title': 'Machine Learning Essentials', 'description': 'Introduction to ML algorithms, model training, evaluation, and deployment using Python and scikit-learn.', 'instructor': instructors[1], 'category': categories[1], 'max_students': 45},
        {'title': 'Data Visualization with Python', 'description': 'Create stunning visualizations with Matplotlib, Seaborn, and Plotly. Tell stories with data.', 'instructor': instructors[1], 'category': categories[1], 'max_students': 40},
        {'title': 'Deep Learning with PyTorch', 'description': 'Build neural networks from scratch. CNNs, RNNs, transformers, and practical applications.', 'instructor': instructors[1], 'category': categories[1], 'max_students': 30},
        
        # Web Development
        {'title': 'React.js Complete Guide', 'description': 'Build modern web applications with React. Hooks, state management, routing, and best practices.', 'instructor': instructors[2], 'category': categories[2], 'max_students': 60},
        {'title': 'Node.js Backend Development', 'description': 'Create scalable REST APIs with Node.js, Express, and MongoDB. Authentication, testing, and deployment.', 'instructor': instructors[2], 'category': categories[2], 'max_students': 45},
        {'title': 'Full Stack Development Bootcamp', 'description': 'Complete web development course covering HTML, CSS, JavaScript, React, Node.js, and databases.', 'instructor': instructors[2], 'category': categories[2], 'max_students': 50},
        
        # Cybersecurity
        {'title': 'Ethical Hacking Fundamentals', 'description': 'Learn penetration testing, vulnerability assessment, and security tools. Hands-on labs included.', 'instructor': instructors[3], 'category': categories[3], 'max_students': 35},
        {'title': 'Network Security', 'description': 'Protect networks from threats. Firewalls, IDS/IPS, VPNs, and security protocols.', 'instructor': instructors[3], 'category': categories[3], 'max_students': 30},
        
        # Mobile Development
        {'title': 'iOS Development with Swift', 'description': 'Build beautiful iOS apps from scratch. UIKit, SwiftUI, Core Data, and App Store deployment.', 'instructor': instructors[4], 'category': categories[4], 'max_students': 40},
        {'title': 'React Native Mobile Apps', 'description': 'Create cross-platform mobile apps with React Native. One codebase for iOS and Android.', 'instructor': instructors[4], 'category': categories[4], 'max_students': 45},
        
        # Cloud & DevOps
        {'title': 'AWS Cloud Practitioner', 'description': 'Introduction to AWS services. EC2, S3, Lambda, RDS, and cloud architecture fundamentals.', 'instructor': instructors[2], 'category': categories[5], 'max_students': 50},
        {'title': 'Docker & Kubernetes', 'description': 'Containerization and orchestration. Build, ship, and run applications anywhere.', 'instructor': instructors[0], 'category': categories[6], 'max_students': 40},
    ]
    
    courses = []
    for data in courses_data:
        course = Course.objects.create(**data)
        courses.append(course)
    
    print(f"Created {len(courses)} courses")
    return courses

def create_materials(courses):
    """Create course materials"""
    print("Creating course materials...")
    
    material_types = ['document', 'video', 'link']
    material_count = 0
    
    for course in courses:
        num_materials = random.randint(5, 12)
        for i in range(num_materials):
            CourseMaterial.objects.create(
                course=course,
                title=f"Module {i+1}: {'Introduction' if i == 0 else f'Lesson {i}'}",
                description=f"Learning materials for {course.title}",
                material_type=random.choice(material_types),
                order=i
            )
            material_count += 1
    
    print(f"Created {material_count} materials")

def create_enrollments(students, courses):
    """Enroll students in courses"""
    print("Creating enrollments...")
    
    enrollments = []
    for student in students:
        # Each student enrolls in 3-6 random courses
        num_courses = random.randint(3, 6)
        selected_courses = random.sample(courses, num_courses)
        for course in selected_courses:
            enrollment = Enrollment.objects.create(
                student=student,
                course=course
            )
            enrollments.append(enrollment)
    
    print(f"Created {len(enrollments)} enrollments")
    return enrollments

def create_assignments(courses):
    """Create assignments for courses"""
    print("Creating assignments...")
    
    assignments = []
    now = datetime.now()
    
    assignment_templates = [
        ('Hands-on Lab', 'Complete the practical exercises and submit your code.', 100),
        ('Project Milestone', 'Submit your project progress report and code.', 150),
        ('Quiz Assignment', 'Complete the online quiz covering recent topics.', 50),
        ('Final Project', 'Comprehensive project demonstrating course concepts.', 200),
        ('Code Review', 'Review and improve the provided code sample.', 75),
    ]
    
    for course in courses:
        num_assignments = random.randint(3, 5)
        for i in range(num_assignments):
            template = assignment_templates[i % len(assignment_templates)]
            due_date = now + timedelta(days=random.randint(-10, 30))
            assignment = Assignment.objects.create(
                course=course,
                title=f"{template[0]} {i+1}",
                description=template[1],
                due_date=due_date,
                max_points=template[2]
            )
            assignments.append(assignment)
    
    print(f"Created {len(assignments)} assignments")
    return assignments

def create_submissions(assignments, students):
    """Create assignment submissions"""
    print("Creating submissions...")
    
    submissions = []
    for assignment in assignments:
        enrolled_students = [e.student for e in assignment.course.enrollments.all()]
        # 60-90% of enrolled students submit
        submitting_students = random.sample(enrolled_students, int(len(enrolled_students) * random.uniform(0.6, 0.9))) if enrolled_students else []
        
        for student in submitting_students:
            score = random.randint(int(assignment.max_points * 0.6), assignment.max_points) if random.random() > 0.2 else None
            submission = Submission.objects.create(
                assignment=assignment,
                student=student,
                content=f"Submission by {student.full_name} for {assignment.title}",
                score=score,
                graded=score is not None
            )
            submissions.append(submission)
    
    print(f"Created {len(submissions)} submissions")
    return submissions

def create_quizzes(courses):
    """Create quizzes with questions"""
    print("Creating quizzes...")
    
    quizzes = []
    now = datetime.now()
    
    for course in courses:
        num_quizzes = random.randint(2, 4)
        for i in range(num_quizzes):
            quiz = Quiz.objects.create(
                course=course,
                title=f"Quiz {i+1}: {course.title.split()[0]} Concepts",
                description=f"Test your knowledge of topics covered in {course.title}",
                time_limit=random.choice([15, 20, 30, 45]),
                passing_score=70,
                due_date=now + timedelta(days=random.randint(-5, 25))
            )
            quizzes.append(quiz)
            
            # Add questions
            num_questions = random.randint(5, 10)
            for q in range(num_questions):
                question = Question.objects.create(
                    quiz=quiz,
                    text=f"Question {q+1}: What is the correct answer regarding {course.title.split()[0].lower()} concepts?",
                    points=10,
                    order=q
                )
                
                # Add choices
                correct_idx = random.randint(0, 3)
                for c in range(4):
                    Choice.objects.create(
                        question=question,
                        text=f"Option {chr(65+c)}",
                        is_correct=(c == correct_idx)
                    )
    
    print(f"Created {len(quizzes)} quizzes")
    return quizzes

def create_quiz_attempts(quizzes, students):
    """Create quiz attempts"""
    print("Creating quiz attempts...")
    
    attempts = []
    for quiz in quizzes:
        enrolled_students = [e.student for e in quiz.course.enrollments.all()]
        attempting_students = random.sample(enrolled_students, int(len(enrolled_students) * random.uniform(0.5, 0.8))) if enrolled_students else []
        
        for student in attempting_students:
            score = random.randint(50, 100)
            attempt = QuizAttempt.objects.create(
                quiz=quiz,
                student=student,
                score=score,
                completed=True,
                time_taken=random.randint(quiz.time_limit // 2, quiz.time_limit)
            )
            attempts.append(attempt)
    
    print(f"Created {len(attempts)} quiz attempts")
    return attempts

def create_announcements(courses, instructors):
    """Create course announcements"""
    print("Creating announcements...")
    
    announcements = []
    announcement_templates = [
        ("Welcome to the Course!", "Welcome everyone! I'm excited to have you in this course. Please review the syllabus and introduce yourself in the discussion forum."),
        ("Assignment Reminder", "Don't forget that the assignment is due this week. Please submit your work before the deadline."),
        ("Office Hours Update", "I'll be holding extra office hours this week to help with the upcoming exam. Feel free to drop by."),
        ("New Resources Available", "I've uploaded additional study materials to help with the current module. Check the course resources."),
        ("Exam Information", "The midterm exam will cover all topics discussed so far. A study guide has been posted."),
    ]
    
    for course in courses:
        num_announcements = random.randint(2, 4)
        for i in range(num_announcements):
            template = announcement_templates[i % len(announcement_templates)]
            announcement = Announcement.objects.create(
                course=course,
                author=course.instructor,
                title=template[0],
                content=template[1],
                is_pinned=(i == 0)
            )
            announcements.append(announcement)
    
    print(f"Created {len(announcements)} announcements")
    return announcements

def create_grades(submissions, quizzes, students):
    """Create grade records"""
    print("Creating grades...")
    
    grades = []
    for submission in submissions:
        if submission.graded and submission.score:
            grade = Grade.objects.create(
                student=submission.student,
                course=submission.assignment.course,
                grade_type='assignment',
                points_earned=submission.score,
                points_possible=submission.assignment.max_points,
                comments=f"Grade for {submission.assignment.title}"
            )
            grades.append(grade)
    
    print(f"Created {len(grades)} grades")
    return grades

def main():
    """Main seeding function"""
    print("=" * 50)
    print("LMS Portal Database Seeder")
    print("=" * 50)
    
    clear_data()
    
    admin, instructors, students = create_users()
    categories = create_categories()
    courses = create_courses(instructors, categories)
    create_materials(courses)
    enrollments = create_enrollments(students, courses)
    assignments = create_assignments(courses)
    submissions = create_submissions(assignments, students)
    quizzes = create_quizzes(courses)
    quiz_attempts = create_quiz_attempts(quizzes, students)
    announcements = create_announcements(courses, instructors)
    grades = create_grades(submissions, quizzes, students)
    
    print("=" * 50)
    print("Seeding complete!")
    print("=" * 50)
    print("\nLogin credentials:")
    print("  Admin: admin@lms.edu / admin123")
    print("  Instructor: johnson@lms.edu / instructor123")
    print("  Student: alex.smith@student.lms.edu / student123")
    print("=" * 50)

if __name__ == '__main__':
    main()
