import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

// ── Indian Currency Words Helper ───────────────────────────────────────────
export function numberToWordsIndian(num) {
  if (num === undefined || num === null || num === '' || isNaN(num)) return '';
  let n = Math.floor(Number(num));
  if (n <= 0) return '';

  const units = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
    'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  function convertChunk(val) {
    let str = '';
    if (val >= 100) {
      str += units[Math.floor(val / 100)] + ' Hundred ';
      val %= 100;
    }
    if (val >= 20) {
      str += tens[Math.floor(val / 10)] + (val % 10 !== 0 ? ' ' + units[val % 10] : '') + ' ';
    } else if (val > 0) {
      str += units[val] + ' ';
    }
    return str;
  }

  let words = '';
  if (n >= 10000000) {
    words += convertChunk(Math.floor(n / 10000000)) + 'Crore ';
    n %= 10000000;
  }
  if (n >= 100000) {
    words += convertChunk(Math.floor(n / 100000)) + 'Lakh ';
    n %= 100000;
  }
  if (n >= 1000) {
    words += convertChunk(Math.floor(n / 1000)) + 'Thousand ';
    n %= 1000;
  }
  if (n > 0) {
    words += convertChunk(n);
  }
  return words.trim() + ' Rupees';
}

export function formatIndianCurrency(num) {
  if (num === undefined || num === null || num === '' || isNaN(num)) return '₹0';
  const n = Number(num);
  return '₹' + n.toLocaleString('en-IN', { maximumFractionDigits: 0 });
}
