from django.urls import path

from . import auth_views, launch_views, views, workflow_views as wf

urlpatterns = [
    path("health/", views.health),
    path("categories/", views.categories),
    # Reports
    path("reports/", views.create_report_view),
    path("reports/<str:public_id>/track/", views.track_report),
    path("reports/<str:public_id>/media/", views.upload_media),
    path("public/reports/", views.public_report_list),
    path("public/reports/<str:public_id>/", views.public_report_detail),
    path("me/reports/", views.my_reports),
    path("media/<uuid:media_id>/download/", views.media_download),
    # Staff (scoped moderator / agency officer / admin)
    path("staff/reports/", views.staff_report_list),
    path("staff/reports/<str:public_id>/", views.staff_report_detail),
    path("staff/reports/<str:public_id>/transition/", views.staff_transition),
    # Moderation (slice 3)
    path("staff/moderation/queue/", wf.moderation_queue),
    path("staff/moderation/reports/<str:public_id>/", wf.moderation_detail),
    path("staff/moderation/reports/<str:public_id>/redact/", wf.moderation_redact),
    path("staff/moderation/reports/<str:public_id>/media/<uuid:media_id>/", wf.moderation_media),
    path("staff/moderation/reports/<str:public_id>/approve/", wf.moderation_approve),
    path("staff/moderation/reports/<str:public_id>/reject/", wf.moderation_reject),
    path("staff/moderation/reports/<str:public_id>/merge/", wf.moderation_merge),
    path("staff/moderation/reports/<str:public_id>/assign/", wf.moderation_assign),
    path("staff/moderation/reports/<str:public_id>/duplicate-hints/", wf.duplicate_hints),
    path("staff/moderation/flags/", wf.moderation_flags),
    path("staff/moderation/flags/<int:flag_id>/review/", wf.moderation_flag_review),
    path("staff/organizations/", wf.organizations),
    path("staff/follow-ups/", wf.staff_follow_ups),
    path("staff/follow-ups/<int:follow_up_id>/handle/", wf.follow_up_handle),
    # Agency dashboard (slice 4)
    path("agency/reports/", wf.agency_queue),
    path("agency/reports/<str:public_id>/", wf.agency_detail),
    path("agency/reports/<str:public_id>/transition/", wf.agency_transition),
    path("agency/follow-ups/", wf.agency_follow_ups),
    # Tracking follow-up + notifications (slice 5)
    path("reports/<str:public_id>/follow-up/", wf.request_follow_up),
    path("me/notifications/", wf.my_notifications),
    path("me/notifications/<int:notification_id>/read/", wf.notification_read),
    path("me/notifications/read-all/", wf.notifications_read_all),
    # Abuse prevention (slice 6)
    path("public/reports/<str:public_id>/flag/", wf.flag_report),
    path("admin/audit/", wf.audit_log_list),
    # NIPOST seam (slice 7)
    path("postcodes/lookup/", wf.postcode_lookup),
    # Pilot + contact intake (slice 8)
    path("pilots/requests/", wf.pilot_request_create),
    path("contact/", wf.contact_create),
    path("admin/inbox/", wf.admin_inbox),
    path("admin/inbox/<str:kind>/<int:item_id>/", wf.admin_inbox_update),
    # Analytics (slice 9)
    path("public/stats/", wf.public_stats),
    path("admin/analytics/", wf.admin_analytics),
    # Role administration
    path("admin/role-assignments/", views.role_assignments),
    path("admin/role-assignments/<int:assignment_id>/", views.role_assignment_revoke),
    # Auth
    path("auth/register/", auth_views.register),
    path("auth/login/", auth_views.login),
    path("auth/logout/", auth_views.logout),
    path("auth/logout-all/", auth_views.logout_all),
    path("auth/me/", auth_views.me),
    path("auth/otp/request/", auth_views.otp_request),
    path("auth/otp/verify/", auth_views.otp_verify),
    path("auth/totp/enroll/", auth_views.totp_enroll),
    path("auth/totp/verify/", auth_views.totp_verify),
    path("auth/totp/disable/", auth_views.totp_disable),
    # Launch checklist: client-error intake + marketing unsubscribe
    path("client-errors/", launch_views.client_errors),
    path("unsubscribe/<str:token>/", launch_views.unsubscribe),
]
