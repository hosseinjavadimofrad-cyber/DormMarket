from django.contrib import admin
from .models import Campaign, Participation

@admin.register(Campaign)
class CampaignAdmin(admin.ModelAdmin):
    # نام فیلدها دقیقاً با مدل جدید هماهنگ شد
    list_display = ('product_name', 'leader', 'total_capacity', 'gross_price', 'status', 'created_at')
    list_filter = ('status', 'created_at')
    search_fields = ('product_name', 'leader__mobile_number') # جستجو بر اساس شماره موبایل سرگروه

@admin.register(Participation)
class ParticipationAdmin(admin.ModelAdmin):
    list_display = ('user', 'campaign', 'reserved_shares', 'joined_at')
    list_filter = ('joined_at', 'campaign')
    search_fields = ('user__mobile_number', 'campaign__product_name')