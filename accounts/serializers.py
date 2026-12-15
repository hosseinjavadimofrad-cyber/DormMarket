from rest_framework import serializers
from .models import Student


class StudentProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = Student
        fields = [
            'id', 'phone_number', 'first_name', 'last_name',
            'dormitory_name', 'room_number', 'wallet_balance', 'is_superuser'
        ]
        read_only_fields = ['id', 'phone_number', 'wallet_balance', 'is_superuser']


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(
        write_only=True,
        min_length=6,
        style={'input_type': 'password'},
        label='رمز عبور'
    )
    password_confirm = serializers.CharField(
        write_only=True,
        min_length=6,
        style={'input_type': 'password'},
        label='تکرار رمز عبور'
    )

    class Meta:
        model = Student
        fields = [
            'phone_number', 'first_name', 'last_name',
            'dormitory_name', 'room_number', 'password', 'password_confirm'
        ]
        extra_kwargs = {
            'first_name': {'required': True, 'allow_blank': False},
            'last_name': {'required': True, 'allow_blank': False},
        }

    def validate_phone_number(self, value):
        if not value.isdigit() or len(value) != 11 or not value.startswith('09'):
            raise serializers.ValidationError('شماره موبایل باید ۱۱ رقم باشد و با 09 شروع شود.')
        return value

    def validate(self, attrs):
        if attrs['password'] != attrs['password_confirm']:
            raise serializers.ValidationError({'password_confirm': 'رمز عبور و تکرار آن یکسان نیستند.'})
        return attrs

    def create(self, validated_data):
        validated_data.pop('password_confirm')
        password = validated_data.pop('password')
        return Student.objects.create_user(password=password, **validated_data)