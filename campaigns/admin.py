from django.contrib import admin
from .models import Campaign, Participation, EscrowDispute, Comment, Notification, Bookmark, LeaderRating, ProductRequest


@admin.register(Campaign)
class CampaignAdmin(admin.ModelAdmin):
    list_display = (
        'product_name', 'category', 'leader', 'total_capacity',
        'gross_price', 'status', 'deadline', 'is_settled', 'settled_amount', 'created_at',
    )
    list_filter = ('status', 'category', 'is_settled', 'created_at')
    search_fields = ('product_name', 'leader__phone_number')


@admin.register(Participation)
class ParticipationAdmin(admin.ModelAdmin):
    list_display = ('user', 'campaign', 'reserved_shares', 'pickup_code', 'is_received', 'is_refunded', 'joined_at')
    list_filter = ('is_received', 'is_refunded', 'joined_at', 'campaign')
    search_fields = ('user__phone_number', 'campaign__product_name', 'pickup_code')


@admin.register(EscrowDispute)
class EscrowDisputeAdmin(admin.ModelAdmin):
    list_display = ('id', 'campaign', 'opened_by', 'status', 'resolved_by', 'created_at', 'resolved_at')
    list_filter = ('status', 'created_at')
    search_fields = ('campaign__product_name', 'opened_by__phone_number', 'reason', 'admin_note')


@admin.register(Comment)
class CommentAdmin(admin.ModelAdmin):
    list_display = ('id', 'campaign', 'user', 'channel', 'short_text', 'created_at')
    list_filter = ('channel', 'created_at', 'campaign')
    search_fields = ('user__phone_number', 'campaign__product_name', 'text')

    def short_text(self, obj):
        return obj.text[:50] + ('...' if len(obj.text) > 50 else '')
    short_text.short_description = 'متن پیام'


@admin.register(Notification)
class NotificationAdmin(admin.ModelAdmin):
    list_display = ('id', 'user', 'title', 'is_read', 'created_at')
    list_filter = ('is_read', 'created_at')
    search_fields = ('user__phone_number', 'title', 'message')


@admin.register(Bookmark)
class BookmarkAdmin(admin.ModelAdmin):
    list_display = ('id', 'user', 'campaign', 'created_at')
    list_filter = ('created_at',)
    search_fields = ('user__phone_number', 'campaign__product_name')


@admin.register(LeaderRating)
class LeaderRatingAdmin(admin.ModelAdmin):
    list_display = ('id', 'campaign', 'rater', 'leader', 'score', 'created_at')
    list_filter = ('score', 'created_at')
    search_fields = ('rater__phone_number', 'leader__phone_number', 'campaign__product_name', 'comment')


@admin.register(ProductRequest)
class ProductRequestAdmin(admin.ModelAdmin):
    list_display = ('id', 'title', 'category', 'dormitory', 'status', 'created_by', 'created_at')
    list_filter = ('status', 'category', 'created_at')
    search_fields = ('title', 'dormitory', 'created_by__phone_number')