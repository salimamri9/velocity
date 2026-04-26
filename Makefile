.PHONY: help start stop restart logs clean build migrate test shell superuser

help:
	@echo "LMS Portal - Available Commands"
	@echo "================================"
	@echo "start        - Start all services"
	@echo "stop         - Stop all services"
	@echo "restart      - Restart all services"
	@echo "logs         - View logs (all services)"
	@echo "logs-back    - View backend logs"
	@echo "logs-front   - View frontend logs"
	@echo "build        - Rebuild all containers"
	@echo "migrate      - Run database migrations"
	@echo "makemigrations - Create new migrations"
	@echo "test         - Run backend tests"
	@echo "shell        - Open Django shell"
	@echo "superuser    - Create superuser"
	@echo "clean        - Stop and remove all containers and volumes"
	@echo "install-front - Install frontend dependencies"
	@echo "format       - Format Python code (black)"

start:
	docker-compose up -d

stop:
	docker-compose down

restart:
	docker-compose restart

logs:
	docker-compose logs -f

logs-back:
	docker-compose logs -f backend

logs-front:
	docker-compose logs -f frontend

build:
	docker-compose up --build -d

migrate:
	docker-compose exec backend python manage.py migrate

makemigrations:
	docker-compose exec backend python manage.py makemigrations

test:
	docker-compose exec backend python manage.py test

shell:
	docker-compose exec backend python manage.py shell

superuser:
	docker-compose exec backend python manage.py createsuperuser

clean:
	docker-compose down -v
	@echo "All containers and volumes removed"

install-front:
	docker-compose exec frontend npm install

format:
	docker-compose exec backend black .
