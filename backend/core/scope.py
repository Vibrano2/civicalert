"""Role/scope authorization. Every staff read or action is checked against
the caller's active RoleAssignments (state/LGA + category scope)."""
from .models import STAFF_ROLES, Role


def active_assignments(user):
    if user is None:
        return []
    return list(user.role_assignments.filter(is_active=True).prefetch_related("categories"))


def is_staff(user):
    return any(a.role in STAFF_ROLES for a in active_assignments(user))


def is_nationwide_admin(user):
    return any(a.role == Role.ADMIN and not a.scope_state and not a.scope_lga
               and not a.categories.exists() for a in active_assignments(user))


def staff_can_access(user, report, roles=STAFF_ROLES):
    """True if any assignment with an allowed role covers this report."""
    return any(a.role in roles and a.covers(report.state, report.lga, report.category_id)
               for a in active_assignments(user))


def scoped_reports_queryset(user, queryset):
    """Filter a Report queryset to the union of the caller's staff scopes."""
    from django.db.models import Q

    assignments = [a for a in active_assignments(user) if a.role in STAFF_ROLES]
    if not assignments:
        return queryset.none()
    if any(not a.scope_state and not a.scope_lga and not a.categories.exists()
           for a in assignments):
        return queryset  # nationwide staff assignment covers everything
    combined = Q(pk__in=[])  # empty union start
    for a in assignments:
        q = Q()
        if a.scope_state:
            q &= Q(state__iexact=a.scope_state)
        if a.scope_lga:
            q &= Q(lga__iexact=a.scope_lga)
        cat_ids = list(a.categories.values_list("id", flat=True))
        if cat_ids:
            q &= Q(category_id__in=cat_ids)
        combined |= q
    return queryset.filter(combined)


def assignment_within_granter_scope(granter, role, scope_state, scope_lga, category_ids):
    """A scoped admin may only grant roles inside their own scope, and only
    a nationwide admin may grant admin. Nobody grants to themselves (checked
    by the caller)."""
    if is_nationwide_admin(granter):
        return True
    if role == Role.ADMIN:
        return False
    for a in active_assignments(granter):
        if a.role != Role.ADMIN:
            continue
        if a.scope_state and a.scope_state.lower() != (scope_state or "").lower():
            continue
        if a.scope_lga and a.scope_lga.lower() != (scope_lga or "").lower():
            continue
        own_cats = set(a.categories.values_list("id", flat=True))
        if own_cats and not set(category_ids or []).issubset(own_cats):
            continue
        if own_cats and not category_ids:
            continue  # granting all-categories exceeds a category-scoped admin
        return True
    return False
