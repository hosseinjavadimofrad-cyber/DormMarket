from django.db import models
from accounts.models import Student

class Campaign(models.Model):
    CATEGORY_CHOICES = [
        ('food', 'خوراکی و آشامیدنی'),
        ('cleaning', 'شوینده و بهداشتی'),
        ('stationery', 'لوازم‌التحریر'),
        ('other', 'متفرقه'),
    ]
    leader = models.ForeignKey(Student, on_delete=models.CASCADE, verbose_name="سرگروه")
    product_name = models.CharField(max_length=255, verbose_name="نام محصول")
    category = models.CharField(max_length=20, choices=CATEGORY_CHOICES, default='other', verbose_name="دسته‌بندی")
    product_link = models.URLField(blank=True, null=True, verbose_name="لینک کالا")
    product_image_link = models.URLField(blank=True, null=True, verbose_name="لینک تصویر")
    total_capacity = models.PositiveIntegerField(verbose_name="ظرفیت کل")
    gross_price = models.PositiveIntegerField(verbose_name="قیمت کل")
    status = models.CharField(max_length=20, default='active', verbose_name="وضعیت")
    created_at = models.DateTimeField(auto_now_add=True)

    @property
    def unit_price(self):
        return int(self.gross_price / self.total_capacity) if self.total_capacity else 0

    @property
    def remaining_capacity(self):
        reserved = sum(p.reserved_shares for p in self.participation_set.all())
        return self.total_capacity - reserved

class Participation(models.Model):
    user = models.ForeignKey(Student, on_delete=models.CASCADE)
    campaign = models.ForeignKey(Campaign, on_delete=models.CASCADE)
    reserved_shares = models.PositiveIntegerField()
    joined_at = models.DateTimeField(auto_now_add=True)
    
    @property
    def total_cost(self):
        return self.reserved_shares * self.campaign.unit_price

class Comment(models.Model):
    campaign = models.ForeignKey(Campaign, on_delete=models.CASCADE, related_name='comments')
    user = models.ForeignKey(Student, on_delete=models.CASCADE)
    text = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

class Notification(models.Model):
    user = models.ForeignKey(Student, on_delete=models.CASCADE, related_name='notifications')
    title = models.CharField(max_length=100)
    message = models.TextField()
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)