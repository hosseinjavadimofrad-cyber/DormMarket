from django.contrib import admin
from .models import Campaign, Participation, Comment, Notification


@admin.register(Campaign)
class CampaignAdmin(admin.ModelAdmin):
    list_display = ('product_name', 'category', 'leader', 'total_capacity', 'gross_price', 'status', 'created_at')
    list_filter = ('status', 'category', 'created_at')
    search_fields = ('product_name', 'leader__phone_number')


@admin.register(Participation)
class ParticipationAdmin(admin.ModelAdmin):
    list_display = ('user', 'campaign', 'reserved_shares', 'joined_at')
    list_filter = ('joined_at', 'campaign')
    search_fields = ('user__phone_number', 'campaign__product_name')


@admin.register(Comment)
class CommentAdmin(admin.ModelAdmin):
    list_display = ('id', 'campaign', 'user', 'short_text', 'created_at')
    list_filter = ('created_at', 'campaign')
    search_fields = ('user__phone_number', 'campaign__product_name', 'text')

    def short_text(self, obj):
        return obj.text[:50] + ('...' if len(obj.text) > 50 else '')
    short_text.short_description = 'متن پیام'


@admin.register(Notification)
class NotificationAdmin(admin.ModelAdmin):
    list_display = ('id', 'user', 'title', 'is_read', 'created_at')
    list_filter = ('is_read', 'created_at')
    search_fields = ('user__phone_number', 'title', 'message')