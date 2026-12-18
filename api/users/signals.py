import random
import string


def generate_random_password(length=12):
    chars = string.ascii_letters + string.digits + "!@#$%^&*()_+-="
    return "".join(random.choice(chars) for _ in range(length))


from django.contrib.auth import get_user_model
from django.db.models.signals import post_delete, post_save
from django.dispatch import receiver
from school.models import Professor
from students.models import Guardian, Student

User = get_user_model()

# Utility function to create a related user


def create_related_user(instance, role):
    if not getattr(instance, "user", None):
        password = generate_random_password()
        user = User.objects.create(
            email=instance.email,
            name=instance.full_name,
            role=role,
        )
        user.set_password(password)
        user.save()
        instance.user = user
        instance.save(update_fields=["user"])


# Utility function to delete a related user


def delete_related_user(instance):
    # Avoid error if the user has already been deleted
    user = getattr(instance, "user", None)
    if user and user.pk:
        # Do not attempt to save the instance after delete (post_delete)
        user.delete()


# Student
@receiver(post_save, sender=Student)
def create_user_for_student(sender, instance, created, **kwargs):
    if created:
        create_related_user(instance, User.Role.STUDENT)


@receiver(post_delete, sender=Student)
def delete_user_for_student(sender, instance, **kwargs):
    delete_related_user(instance)


# Guardian
@receiver(post_save, sender=Guardian)
def create_user_for_guardian(sender, instance, created, **kwargs):
    if created:
        create_related_user(instance, User.Role.GUARDIAN)


@receiver(post_delete, sender=Guardian)
def delete_user_for_guardian(sender, instance, **kwargs):
    delete_related_user(instance)


# Professor
@receiver(post_save, sender=Professor)
def create_user_for_professor(sender, instance, created, **kwargs):
    if created:
        create_related_user(instance, User.Role.PROFESSOR)


@receiver(post_delete, sender=Professor)
def delete_user_for_professor(sender, instance, **kwargs):
    delete_related_user(instance)


# If the User is deleted, delete the related profile
@receiver(post_delete, sender=User)
def delete_profile_for_user(sender, instance, **kwargs):
    for model in [Student, Guardian, Professor]:
        try:
            profile = model.objects.get(user=instance)
            # Only delete if the profile still exists and user_id is populated
            if profile and getattr(profile, "user_id", None):
                # Remove link before deleting
                profile.user = None
                profile.save(update_fields=["user"])
                profile.delete()
        except model.DoesNotExist:
            pass
