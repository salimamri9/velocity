"""
Django management command to seed the database with sample data
"""
import random
from datetime import datetime, timedelta
from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from apps.courses.models import Category, Course, CourseMaterial, Enrollment
from apps.assignments.models import Assignment, AssignmentSubmission
from apps.quizzes.models import Quiz
from apps.announcements.models import Announcement
from apps.grades.models import Grade

User = get_user_model()


class Command(BaseCommand):
    help = 'Seed the database with sample data'

    def handle(self, *args, **options):
        self.stdout.write("=" * 50)
        self.stdout.write("LMS Portal Database Seeder")
        self.stdout.write("=" * 50)
        
        self.clear_data()
        admin, instructors, students = self.create_users()
        categories = self.create_categories()
        courses = self.create_courses(instructors, categories)
        self.create_materials(courses)
        self.create_enrollments(students, courses)
        assignments = self.create_assignments(courses)
        self.create_submissions(assignments)
        self.create_quizzes(courses)
        self.create_announcements(courses)
        self.create_grades(students, courses)
        
        self.stdout.write("=" * 50)
        self.stdout.write(self.style.SUCCESS("Seeding complete!"))
        self.stdout.write("=" * 50)
        self.stdout.write("\nLogin credentials:")
        self.stdout.write("  Admin: admin@lms.edu / admin123")
        self.stdout.write("  Instructor: johnson@lms.edu / instructor123")
        self.stdout.write("  Student: alex.smith@student.lms.edu / student123")
        self.stdout.write("=" * 50)

    def clear_data(self):
        self.stdout.write("Clearing existing data...")
        Grade.objects.all().delete()
        Quiz.objects.all().delete()
        AssignmentSubmission.objects.all().delete()
        Assignment.objects.all().delete()
        Announcement.objects.all().delete()
        CourseMaterial.objects.all().delete()
        Enrollment.objects.all().delete()
        Course.objects.all().delete()
        Category.objects.all().delete()
        User.objects.filter(is_superuser=False).delete()
        # Also delete admin if exists
        User.objects.filter(username='admin').delete()
        self.stdout.write("Data cleared.")

    def create_users(self):
        self.stdout.write("Creating users...")
        
        admin = User.objects.create_superuser(
            username='admin',
            email='admin@lms.edu',
            password='admin123',
            first_name='System',
            last_name='Administrator',
            role='admin'
        )
        
        instructors_data = [
            {'username': 'prof.johnson', 'email': 'johnson@lms.edu', 'first_name': 'Sarah', 'last_name': 'Johnson', 'bio': 'PhD in Computer Science from MIT. 15 years of teaching experience.'},
            {'username': 'dr.chen', 'email': 'chen@lms.edu', 'first_name': 'Michael', 'last_name': 'Chen', 'bio': 'Data Science researcher and industry consultant.'},
            {'username': 'prof.williams', 'email': 'williams@lms.edu', 'first_name': 'Emily', 'last_name': 'Williams', 'bio': 'Expert in web development and cloud architecture.'},
            {'username': 'dr.martinez', 'email': 'martinez@lms.edu', 'first_name': 'Carlos', 'last_name': 'Martinez', 'bio': 'Cybersecurity specialist with 10+ years in enterprise security.'},
            {'username': 'prof.kim', 'email': 'kim@lms.edu', 'first_name': 'Jessica', 'last_name': 'Kim', 'bio': 'Mobile development expert.'},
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
        
        self.stdout.write(f"Created {len(instructors)} instructors and {len(students)} students")
        return admin, instructors, students

    def create_categories(self):
        self.stdout.write("Creating categories...")
        
        categories_data = [
            {'name': 'Programming', 'slug': 'programming', 'description': 'Learn various programming languages'},
            {'name': 'Data Science', 'slug': 'data-science', 'description': 'Analytics and machine learning'},
            {'name': 'Web Development', 'slug': 'web-development', 'description': 'Frontend and backend development'},
            {'name': 'Cybersecurity', 'slug': 'cybersecurity', 'description': 'Security practices and ethical hacking'},
            {'name': 'Mobile Development', 'slug': 'mobile-development', 'description': 'iOS and Android development'},
            {'name': 'Cloud Computing', 'slug': 'cloud-computing', 'description': 'AWS, Azure, and cloud architecture'},
            {'name': 'DevOps', 'slug': 'devops', 'description': 'CI/CD and infrastructure automation'},
        ]
        
        categories = []
        for data in categories_data:
            cat = Category.objects.create(**data)
            categories.append(cat)
        
        self.stdout.write(f"Created {len(categories)} categories")
        return categories

    def create_courses(self, instructors, categories):
        self.stdout.write("Creating courses...")
        
        courses_data = [
            {'title': 'Python Fundamentals', 'description': 'Master Python from basics to advanced concepts. Learn data structures, OOP, and more.', 'instructor': instructors[0], 'category': categories[0], 'max_students': 50},
            {'title': 'Advanced JavaScript', 'description': 'Deep dive into modern JavaScript including ES6+, async programming, and design patterns.', 'instructor': instructors[2], 'category': categories[0], 'max_students': 40},
            {'title': 'Go for Backend Development', 'description': 'Build high-performance backend services with Go. Covers concurrency and microservices.', 'instructor': instructors[0], 'category': categories[0], 'max_students': 35},
            {'title': 'Machine Learning Essentials', 'description': 'Introduction to ML algorithms, model training, and deployment using Python.', 'instructor': instructors[1], 'category': categories[1], 'max_students': 45},
            {'title': 'Data Visualization with Python', 'description': 'Create stunning visualizations with Matplotlib, Seaborn, and Plotly.', 'instructor': instructors[1], 'category': categories[1], 'max_students': 40},
            {'title': 'Deep Learning with PyTorch', 'description': 'Build neural networks from scratch. CNNs, RNNs, and practical applications.', 'instructor': instructors[1], 'category': categories[1], 'max_students': 30},
            {'title': 'React.js Complete Guide', 'description': 'Build modern web apps with React. Hooks, state management, and best practices.', 'instructor': instructors[2], 'category': categories[2], 'max_students': 60},
            {'title': 'Node.js Backend Development', 'description': 'Create scalable REST APIs with Node.js, Express, and MongoDB.', 'instructor': instructors[2], 'category': categories[2], 'max_students': 45},
            {'title': 'Full Stack Development Bootcamp', 'description': 'Complete web development covering HTML, CSS, JavaScript, React, and Node.js.', 'instructor': instructors[2], 'category': categories[2], 'max_students': 50},
            {'title': 'Ethical Hacking Fundamentals', 'description': 'Learn penetration testing, vulnerability assessment, and security tools.', 'instructor': instructors[3], 'category': categories[3], 'max_students': 35},
            {'title': 'Network Security', 'description': 'Protect networks from threats. Firewalls, IDS/IPS, and security protocols.', 'instructor': instructors[3], 'category': categories[3], 'max_students': 30},
            {'title': 'iOS Development with Swift', 'description': 'Build beautiful iOS apps from scratch. UIKit, SwiftUI, and Core Data.', 'instructor': instructors[4], 'category': categories[4], 'max_students': 40},
            {'title': 'React Native Mobile Apps', 'description': 'Create cross-platform mobile apps. One codebase for iOS and Android.', 'instructor': instructors[4], 'category': categories[4], 'max_students': 45},
            {'title': 'AWS Cloud Practitioner', 'description': 'Introduction to AWS services. EC2, S3, Lambda, and cloud fundamentals.', 'instructor': instructors[2], 'category': categories[5], 'max_students': 50},
            {'title': 'Docker & Kubernetes', 'description': 'Containerization and orchestration. Build, ship, and run applications anywhere.', 'instructor': instructors[0], 'category': categories[6], 'max_students': 40},
        ]
        
        courses = []
        for data in courses_data:
            course = Course.objects.create(**data, is_published=True)
            courses.append(course)
        
        self.stdout.write(f"Created {len(courses)} courses")
        return courses

    def create_materials(self, courses):
        self.stdout.write("Creating course materials...")
        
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
        
        self.stdout.write(f"Created {material_count} materials")

    def create_enrollments(self, students, courses):
        self.stdout.write("Creating enrollments...")
        
        enrollments = []
        for student in students:
            num_courses = random.randint(3, 6)
            selected_courses = random.sample(courses, num_courses)
            for course in selected_courses:
                enrollment = Enrollment.objects.create(
                    student=student,
                    course=course
                )
                enrollments.append(enrollment)
        
        self.stdout.write(f"Created {len(enrollments)} enrollments")
        return enrollments

    def create_assignments(self, courses):
        self.stdout.write("Creating assignments...")
        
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
        
        self.stdout.write(f"Created {len(assignments)} assignments")
        return assignments

    def create_submissions(self, assignments):
        self.stdout.write("Creating submissions...")
        
        submissions = []
        for assignment in assignments:
            enrolled_students = [e.student for e in assignment.course.enrollments.all()]
            if not enrolled_students:
                continue
            num_submitting = max(1, int(len(enrolled_students) * random.uniform(0.6, 0.9)))
            submitting_students = random.sample(enrolled_students, num_submitting)
            
            for student in submitting_students:
                grade = random.randint(int(assignment.max_points * 0.6), assignment.max_points) if random.random() > 0.2 else None
                submission = AssignmentSubmission.objects.create(
                    assignment=assignment,
                    student=student,
                    text_content=f"Submission by {student.full_name}",
                    grade=grade,
                    feedback="Good work!" if grade else None
                )
                submissions.append(submission)
        
        self.stdout.write(f"Created {len(submissions)} submissions")
        return submissions

    def create_quizzes(self, courses):
        self.stdout.write("Creating quizzes...")
        
        quizzes = []
        
        for course in courses:
            num_quizzes = random.randint(2, 4)
            for i in range(num_quizzes):
                quiz = Quiz.objects.create(
                    course=course,
                    title=f"Quiz {i+1}: {course.title.split()[0]} Concepts",
                    description=f"Test your knowledge of {course.title}",
                    duration_minutes=random.choice([15, 30, 45, 60]),
                    total_points=100
                )
                quizzes.append(quiz)
        
        self.stdout.write(f"Created {len(quizzes)} quizzes")
        return quizzes

    def create_grades(self, students, courses):
        self.stdout.write("Creating grades...")
        
        grades = []
        letter_grades = ['A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D', 'F']
        
        for student in students:
            student_courses = [e.course for e in student.enrollments.all()]
            for course in student_courses:
                grade_value = random.uniform(60, 100)
                if grade_value >= 90:
                    letter = 'A' if grade_value >= 93 else 'A-'
                elif grade_value >= 80:
                    letter = 'B+' if grade_value >= 87 else ('B' if grade_value >= 83 else 'B-')
                elif grade_value >= 70:
                    letter = 'C+' if grade_value >= 77 else ('C' if grade_value >= 73 else 'C-')
                elif grade_value >= 60:
                    letter = 'D'
                else:
                    letter = 'F'
                
                grade = Grade.objects.create(
                    course=course,
                    student=student,
                    grade=round(grade_value, 2),
                    letter_grade=letter
                )
                grades.append(grade)
        
        self.stdout.write(f"Created {len(grades)} grades")
        return grades

    def create_announcements(self, courses):
        self.stdout.write("Creating announcements...")
        
        announcements = []
        templates = [
            ("Welcome to the Course!", "Welcome everyone! Please review the syllabus and introduce yourself."),
            ("Assignment Reminder", "Don't forget the assignment is due this week."),
            ("Office Hours Update", "Extra office hours this week for exam prep."),
            ("New Resources Available", "Additional study materials have been uploaded."),
        ]
        
        for course in courses:
            num_announcements = random.randint(2, 4)
            for i in range(num_announcements):
                template = templates[i % len(templates)]
                announcement = Announcement.objects.create(
                    course=course,
                    author=course.instructor,
                    title=template[0],
                    content=template[1]
                )
                announcements.append(announcement)
        
        self.stdout.write(f"Created {len(announcements)} announcements")
        return announcements
