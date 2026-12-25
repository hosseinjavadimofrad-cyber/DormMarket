import { useState } from 'react';
import { motion } from 'framer-motion';
import useAnimatedClose, {
  MODAL_BACKDROP_TRANSITION,
  MODAL_PANEL_TRANSITION,
} from '../hooks/useAnimatedClose';
import { X, User, Building2, DoorOpen, Phone, Save } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  extractDrfErrors,
  normalizeStrictDigits,
  isPureDigitsInput,
  parseNumericInput,
  validateLettersOnlyField,
} from '../utils/helpers';

export default function ProfileModal({ onClose }) {
  const { user, fetchProfile } = useAuth();
  const [loading, setLoading] = useState(false);
  const { isClosing, handleClose } = useAnimatedClose(onClose, { disabled: loading });
  const [errors, setErrors] = useState({});
  const [form, setForm] = useState({
    first_name: user?.first_name || '',
    last_name: user?.last_name || '',
    dormitory_name: user?.dormitory_name || '',
    room_number: user?.room_number || '',
  });

  const handleTextChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    const labelMap = {
      first_name: 'نام',
      last_name: 'نام خانوادگی',
      dormitory_name: 'نام خوابگاه',
    };
    const liveErr = value
      ? validateLettersOnlyField(value, { fieldLabel: labelMap[name], required: false, minLength: 1 })
      : '';
    setErrors((prev) => ({ ...prev, [name]: liveErr || null }));
  };

  const handleRoomChange = (e) => {
    const check = normalizeStrictDigits(e.target.value, { allowCommas: false, maxDigits: 6 });
    if (!check.isValidType) {
      setForm((prev) => ({ ...prev, room_number: check.rawDisplay }));
      setErrors((prev) => ({
        ...prev,
        room_number: 'شماره اتاق فقط باید شامل عدد باشد (حروف و علائم مجاز نیست).',
      }));
      return;
    }
    setForm((prev) => ({ ...prev, room_number: check.cleanDigits }));
    setErrors((prev) => ({ ...prev, room_number: null }));
  };

  const validate = () => {
    const nextErrors = {};
    const fnErr = validateLettersOnlyField(form.first_name, { fieldLabel: 'نام', required: true, minLength: 2 });
    if (fnErr) nextErrors.first_name = fnErr;

    const lnErr = validateLettersOnlyField(form.last_name, { fieldLabel: 'نام خانوادگی', required: true, minLength: 2 });
    if (lnErr) nextErrors.last_name = lnErr;

    const dormErr = validateLettersOnlyField(form.dormitory_name, {
      fieldLabel: 'نام خوابگاه',
      required: true,
      minLength: 2,
    });
    if (dormErr) nextErrors.dormitory_name = dormErr;

    if (!String(form.room_number || '').trim()) {
      nextErrors.room_number = 'وارد کردن شماره اتاق الزامی است.';
    } else if (
      !isPureDigitsInput(form.room_number, { allowCommas: false }) ||
      Number(parseNumericInput(form.room_number)) <= 0
    ) {
      nextErrors.room_number = 'شماره اتاق فقط باید شامل عدد معتبر باشد.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) {
      toast.error('لطفاً خطاهای فرم پروفایل را برطرف کنید.');
      return;
    }

    setLoading(true);
    try {
      await api.patch('/accounts/me/', {
        first_name: form.first_name.trim(),
        last_name: form.last_name.trim(),
        dormitory_name: form.dormitory_name.trim(),
        room_number: parseNumericInput(form.room_number),
      });
      await fetchProfile();
      toast.success('اطلاعات پروفایل با موفقیت به‌روزرسانی شد!');
      onClose();
    } catch (err) {
      const { fieldErrors, message } = extractDrfErrors(err, 'خطا در ذخیره تغییرات پروفایل.');
      if (Object.keys(fieldErrors).length > 0) {
        setErrors((prev) => ({ ...prev, ...fieldErrors }));
      }
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const inputClass = (hasErr) =>
    `w-full py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 transition-all ${
      hasErr
        ? 'border-rose-500 bg-rose-50/70 dark:bg-rose-950/25 focus:ring-rose-500/30'
        : 'bg-slate-50 dark:bg-slate-800 border-slate-200/80 dark:border-slate-700 focus:ring-indigo-500'
    }`;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: isClosing ? 0 : 1 }}
      exit={{ opacity: 0 }}
      transition={MODAL_BACKDROP_TRANSITION}
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm overflow-y-auto ${
        isClosing ? 'pointer-events-none' : ''
      }`}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 12 }}
        animate={isClosing ? { opacity: 0, scale: 0.95, y: 12 } : { opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 12 }}
        transition={MODAL_PANEL_TRANSITION}
        className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xl max-h-[90vh] overflow-y-auto my-auto tracking-normal"
      >
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">ویرایش پروفایل دانشجو</h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              اطلاعات خوابگاه و اتاق برای هماهنگی تحویل سفارش
            </p>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={handleClose}
            aria-label="بستن پروفایل"
            className="btn-close-modal w-9 h-9 rounded-xl shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4" noValidate>
          <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700 text-xs">
            <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-indigo-500" /> شماره موبایل (غیرقابل تغییر)
            </span>
            <span className="font-bold text-slate-800 dark:text-slate-100 tabular-nums" dir="ltr">
              {user?.phone_number}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                نام
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-indigo-500 absolute right-3 top-3" />
                <input
                  name="first_name"
                  value={form.first_name}
                  onChange={handleTextChange}
                  placeholder="فقط حروف فارسی/انگلیسی"
                  className={`${inputClass(errors.first_name)} pr-9 pl-3`}
                />
              </div>
              {errors.first_name && (
                <p className="text-[11px] text-rose-500 font-bold mt-1">{errors.first_name}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                نام خانوادگی
              </label>
              <input
                name="last_name"
                value={form.last_name}
                onChange={handleTextChange}
                placeholder="فقط حروف فارسی/انگلیسی"
                className={`${inputClass(errors.last_name)} px-3`}
              />
              {errors.last_name && (
                <p className="text-[11px] text-rose-500 font-bold mt-1">{errors.last_name}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                نام خوابگاه
              </label>
              <div className="relative">
                <Building2 className="w-4 h-4 text-violet-500 absolute right-3 top-3" />
                <input
                  name="dormitory_name"
                  value={form.dormitory_name}
                  onChange={handleTextChange}
                  placeholder="مثلاً: خوابگاه شهید بهشتی"
                  className={`${inputClass(errors.dormitory_name)} pr-9 pl-3`}
                />
              </div>
              {errors.dormitory_name && (
                <p className="text-[11px] text-rose-500 font-bold mt-1">{errors.dormitory_name}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                شماره اتاق
              </label>
              <div className="relative">
                <DoorOpen className="w-4 h-4 text-sky-500 absolute right-2.5 top-3" />
                <input
                  dir="ltr"
                  inputMode="numeric"
                  name="room_number"
                  value={form.room_number}
                  onChange={handleRoomChange}
                  placeholder="۲۰۴"
                  className={`${inputClass(errors.room_number)} pr-8 pl-2 text-right tabular-nums`}
                />
              </div>
              {errors.room_number && (
                <p className="text-[11px] text-rose-500 font-bold mt-1">{errors.room_number}</p>
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-brand w-full py-3 rounded-xl text-sm"
          >
            <Save className="w-4 h-4" />
            <span>{loading ? 'در حال ذخیره...' : 'ذخیره تغییرات پروفایل'}</span>
          </button>
        </form>
      </motion.div>
    </motion.div>
  );
}
