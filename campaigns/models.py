import secrets
from django.core.validators import MinValueValidator, MaxValueValidator
from django.db import models
from accounts.models import Student


def generate_pickup_code(campaign_id=None):
    """تولید کد تحویل ۶ رقمی یکتا در سطح هر باکس."""
    for _ in range(30):
        code = f"{secrets.randbelow(900000) + 100000}"
        if not campaign_id:
            return code
        if not Participation.objects.filter(campaign_id=campaign_id, pickup_code=code).exists():
            return code
    return f"{secrets.randbelow(900000) + 100000}"


class Campaign(models.Model):
    CATEGORY_CHOICES = [
        ('food', 'خوراکی و آشامیدنی'),
        ('cleaning', 'شوینده و بهداشتی'),
        ('stationery', 'لوازم‌التحریر'),
        ('other', 'متفرقه'),
    ]
    STATUS_CHOICES = [
        ('open', 'در حال عضوگیری'),
        ('completed', 'تکمیل ظرفیت'),
        ('ready_for_pickup', 'خریداری‌شده و آماده تحویل'),
        ('delivered', 'تحویل‌شده و تسویه نهایی'),
        ('expired', 'منقضی‌شده و بازگشت وجه'),
    ]

    leader = models.ForeignKey(Student, on_delete=models.CASCADE, verbose_name="سرگروه")
    product_name = models.CharField(max_length=255, verbose_name="نام محصول")
    category = models.CharField(max_length=20, choices=CATEGORY_CHOICES, default='other', verbose_name="دسته‌بندی")
    product_link = models.URLField(blank=True, null=True, verbose_name="لینک کالا")
    product_image_link = models.URLField(blank=True, null=True, verbose_name="لینک تصویر")
    product_image = models.ImageField(upload_to='campaigns/%Y/%m/', blank=True, null=True, verbose_name="تصویر آپلودی کالا")
    total_capacity = models.PositiveIntegerField(verbose_name="ظرفیت کل")
    gross_price = models.PositiveIntegerField(verbose_name="قیمت کل")
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='open', verbose_name="وضعیت")
    deadline = models.DateTimeField(blank=True, null=True, verbose_name="مهلت تکمیل باکس")
    is_settled = models.BooleanField(default=False, verbose_name="تسویه با سرگروه انجام شده")
    settled_at = models.DateTimeField(blank=True, null=True, verbose_name="زمان تسویه")
    settled_amount = models.PositiveIntegerField(default=0, verbose_name="مبلغ تسویه‌شده (تومان)")
    created_at = models.DateTimeField(auto_now_add=True)

    @property
    def unit_price(self):
        return int(self.gross_price / self.total_capacity) if self.total_capacity else 0

    @property
    def remaining_capacity(self):
        reserved = sum(p.reserved_shares for p in self.participation_set.all() if not p.is_refunded)
        return max(0, self.total_capacity - reserved)

    def __str__(self):
        return f"{self.product_name} ({self.get_status_display()})"


class Participation(models.Model):
    user = models.ForeignKey(Student, on_delete=models.CASCADE)
    campaign = models.ForeignKey(Campaign, on_delete=models.CASCADE)
    reserved_shares = models.PositiveIntegerField()
    pickup_code = models.CharField(max_length=6, blank=True, default='', verbose_name="کد تحویل ۶ رقمی")
    pickup_verified_at = models.DateTimeField(blank=True, null=True, verbose_name="زمان تایید کد تحویل")
    is_received = models.BooleanField(default=False, verbose_name="تایید دریافت کالا")
    received_at = models.DateTimeField(blank=True, null=True, verbose_name="زمان تایید دریافت")
    is_refunded = models.BooleanField(default=False, verbose_name="بازگشت وجه انجام شده")
    joined_at = models.DateTimeField(auto_now_add=True)

    def save(self, *args, **kwargs):
        if not self.pickup_code:
            self.pickup_code = generate_pickup_code(self.campaign_id)
        super().save(*args, **kwargs)

    @property
    def total_cost(self):
        return self.reserved_shares * self.campaign.unit_price


class EscrowDispute(models.Model):
    STATUS_CHOICES = [
        ('OPEN', 'باز و در انتظار بررسی'),
        ('REFUNDED_BUYER', 'بازگشت وجه به خریدار'),
        ('RELEASED_LEADER', 'آزادسازی به نفع سرگروه'),
    ]

    campaign = models.ForeignKey(
        Campaign,
        on_delete=models.CASCADE,
        related_name='disputes',
        verbose_name='کمپین',
    )
    participation = models.ForeignKey(
        Participation,
        on_delete=models.CASCADE,
        related_name='disputes',
        verbose_name='مشارکت',
    )
    opened_by = models.ForeignKey(
        Student,
        on_delete=models.CASCADE,
        related_name='opened_disputes',
        verbose_name='ثبت‌کننده اختلاف',
    )
    reason = models.TextField(verbose_name='شرح اختلاف')
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='OPEN',
        verbose_name='وضعیت اختلاف',
    )
    admin_note = models.TextField(blank=True, default='', verbose_name='توضیح مدیر')
    resolved_by = models.ForeignKey(
        Student,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='resolved_disputes',
        verbose_name='مدیر رسیدگی‌کننده',
    )
    created_at = models.DateTimeField(auto_now_add=True, verbose_name='تاریخ ثبت')
    resolved_at = models.DateTimeField(null=True, blank=True, verbose_name='تاریخ صدور حکم')

    class Meta:
        ordering = ['-created_at', '-id']
        verbose_name = 'اختلاف مالی امانی'
        verbose_name_plural = 'اختلاف‌های مالی امانی'

    def __str__(self):
        return f"Dispute #{self.id} | {self.campaign.product_name} ({self.get_status_display()})"


class Comment(models.Model):
    CHANNEL_CHOICES = [
        ('PUBLIC_QA', 'پرسش و پاسخ عمومی'),
        ('DELIVERY_COORD', 'هماهنگی تحویل اعضا'),
    ]

    campaign = models.ForeignKey(Campaign, on_delete=models.CASCADE, related_name='comments')
    user = models.ForeignKey(Student, on_delete=models.CASCADE)
    channel = models.CharField(
        max_length=20,
        choices=CHANNEL_CHOICES,
        default='DELIVERY_COORD',
        verbose_name='کانال پیام',
    )
    text = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)


class Notification(models.Model):
    user = models.ForeignKey(Student, on_delete=models.CASCADE, related_name='notifications')
    title = models.CharField(max_length=100)
    message = models.TextField()
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)


class Bookmark(models.Model):
    user = models.ForeignKey(Student, on_delete=models.CASCADE, related_name='bookmarks', verbose_name="دانشجو")
    campaign = models.ForeignKey(Campaign, on_delete=models.CASCADE, related_name='bookmarks', verbose_name="کمپین")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=['user', 'campaign'], name='unique_user_campaign_bookmark'),
        ]
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.user.phone_number} -> {self.campaign.product_name}"


class LeaderRating(models.Model):
    campaign = models.ForeignKey(Campaign, on_delete=models.CASCADE, related_name='ratings', verbose_name="کمپین")
    rater = models.ForeignKey(Student, on_delete=models.CASCADE, related_name='given_ratings', verbose_name="امتیازدهنده")
    leader = models.ForeignKey(Student, on_delete=models.CASCADE, related_name='received_ratings', verbose_name="سرگروه")
    score = models.PositiveSmallIntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(5)],
        verbose_name="امتیاز (۱ تا ۵)",
    )
    comment = models.CharField(max_length=300, blank=True, default='', verbose_name="نظر کوتاه")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=['campaign', 'rater'], name='unique_rating_per_campaign_member'),
        ]
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.rater.phone_number} -> {self.leader.phone_number}: {self.score}/5"


class ProductRequest(models.Model):
    STATUS_CHOICES = [
        ('OPEN', 'در حال رای‌گیری'),
        ('LAUNCHED', 'باکس ساخته شده'),
    ]

    title = models.CharField(max_length=255, verbose_name='عنوان کالای پیشنهادی')
    category = models.CharField(
        max_length=20,
        choices=Campaign.CATEGORY_CHOICES,
        default='other',
        verbose_name='دسته‌بندی',
    )
    dormitory = models.CharField(max_length=100, verbose_name='نام خوابگاه')
    estimated_unit_price = models.PositiveIntegerField(
        null=True,
        blank=True,
        verbose_name='قیمت تقریبی هر سهم (تومان)',
    )
    description = models.TextField(blank=True, default='', verbose_name='توضیحات تکمیلی')
    created_by = models.ForeignKey(
        Student,
        on_delete=models.CASCADE,
        related_name='product_requests',
        verbose_name='پیشنهاددهنده',
    )
    voters = models.ManyToManyField(
        Student,
        related_name='voted_product_requests',
        blank=True,
        verbose_name='رای‌دهندگان',
    )
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='OPEN',
        verbose_name='وضعیت پیشنهاد',
    )
    created_at = models.DateTimeField(auto_now_add=True, verbose_name='تاریخ ثبت')

    class Meta:
        ordering = ['-created_at', '-id']
        verbose_name = 'پیشنهاد کالای خوابگاهی'
        verbose_name_plural = 'پیشنهادهای کالای خوابگاهی'

    def __str__(self):
        return f"{self.title} ({self.dormitory})"