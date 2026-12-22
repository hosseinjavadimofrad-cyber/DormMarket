import { Component } from 'react';
import { AlertTriangle, RotateCcw, Home } from 'lucide-react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || '',
    };
  }

  componentDidCatch(error, errorInfo) {
    if (import.meta.env.DEV) {
      console.error('DormMarket ErrorBoundary caught:', error, errorInfo);
    }
  }

  handleReload = () => {
    window.location.reload();
  };

  handleGoHome = () => {
    this.setState({ hasError: false, errorMessage: '' });
    window.location.href = '/market';
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div
        dir="rtl"
        className="min-h-screen flex items-center justify-center p-4 sm:p-6 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans tracking-normal"
      >
        <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 sm:p-8 shadow-lg text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200/80 dark:border-rose-800/70 text-rose-600 dark:text-rose-400 mx-auto flex items-center justify-center">
            <AlertTriangle className="w-7 h-7" />
          </div>

          <div className="space-y-2">
            <h1 className="text-xl font-black text-slate-900 dark:text-white">
              خطای غیرمنتظره‌ای در نمایش صفحه رخ داد
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
              نگران نباشید؛ اطلاعات حساب و کیف پول شما کاملاً ایمن است. با بارگذاری مجدد سامانه می‌توانید کار خود را ادامه دهید.
            </p>
          </div>

          {this.state.errorMessage && (
            <div
              dir="ltr"
              className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 font-mono truncate"
            >
              {this.state.errorMessage}
            </div>
          )}

          <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={this.handleReload}
              className="btn-brand w-full sm:w-auto px-5 py-2.5 rounded-xl text-sm font-bold"
            >
              <RotateCcw className="w-4 h-4" />
              <span>بارگذاری مجدد سامانه</span>
            </button>
            <button
              type="button"
              onClick={this.handleGoHome}
              className="btn-secondary w-full sm:w-auto px-4 py-2.5 rounded-xl text-sm font-bold"
            >
              <Home className="w-4 h-4" />
              <span>بازگشت به ویترین</span>
            </button>
          </div>
        </div>
      </div>
    );
  }
}
