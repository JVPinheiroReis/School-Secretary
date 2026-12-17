from django.utils import timezone


def get_day_name(index):
    days = {
        0: "sunday",
        1: "monday",
        2: "tuesday",
        3: "wednesday",
        4: "thursday",
        5: "friday",
        6: "saturday",
    }
    return days.get(index, "Invalid index")


def get_current_year():
    return timezone.now().year


def get_today():
    return timezone.now().date()
