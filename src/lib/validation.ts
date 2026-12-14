// Shared validation rules used identically across Registration, Login, Password Reset, and Settings › Security.

export function normalizeNigerianPhone(raw: string): string | null {
  let digits = String(raw || '').replace(/\D/g, '')
  if (digits.length === 13 && digits.startsWith('234')) {
    digits = digits.slice(3)
  } else if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1)
  }
  return /^[789][01]\d{8}$/.test(digits) ? digits : null
}

export function formatNigerianPhone(digits: string): string {
  return digits.replace(/(\d{3})(\d{3})(\d{4})/, '$1 $2 $3')
}

export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(value).trim())
}

export function validatePasswordRule(pw: string): string {
  if (!pw || pw.length < 8 || !/\d/.test(pw) || !/[A-Za-z]/.test(pw)) {
    return 'Use at least 8 characters, including at least one letter and one number.'
  }
  return ''
}

export function getPasswordScore(pw: string): number {
  if (!pw) return 0
  return (
    (pw.length >= 8 ? 1 : 0) +
    (/\d/.test(pw) ? 1 : 0) +
    (/[^A-Za-z0-9]/.test(pw) ? 1 : 0) +
    (pw.length >= 12 || /[A-Z]/.test(pw) ? 1 : 0)
  )
}

export function getPasswordStrengthLabel(score: number): string {
  return ['Too weak', 'Weak', 'Fair', 'Strong', 'Very strong'][score] ?? 'Too weak'
}

export function getPasswordMeterColor(score: number): string {
  if (score <= 1) return '#B42318'
  if (score === 2) return '#C98500'
  return '#1E6B43'
}

export function formatNgn(amount: number, decimals: 0 | 2 = 2): string {
  const neg = amount < 0
  const abs = Math.abs(amount)
  const str = (decimals === 0 ? Math.round(abs).toString() : abs.toFixed(2)).replace(
    /\B(?=(\d{3})+(?!\d))/g,
    ','
  )
  return `${neg ? '−' : ''}₦${str}`
}

export function ordinal(n: number): string {
  if (n % 100 >= 11 && n % 100 <= 13) return `${n}th`
  const suffix = ({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[n % 10] || 'th'
  return `${n}${suffix}`
}

export function purchaseLabel(n: number): string {
  return n >= 5 ? `${ordinal(n)} purchase · subsequent` : `${ordinal(n)} purchase`
}
