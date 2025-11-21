import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * JST（日本標準時）の今日の0時0分0秒を返す
 * @returns JSTの今日の0時0分0秒のDateオブジェクト
 */
export function getJSTTodayStart(): Date {
  const now = new Date();
  // JSTの今日の日付文字列を取得（YYYY-MM-DD形式）
  const jstDateStr = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Tokyo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(now);
  
  // JSTの今日の0時0分0秒を作成
  const jstTodayStart = new Date(`${jstDateStr}T00:00:00+09:00`);
  return jstTodayStart;
}

/**
 * JST（日本標準時）のN日前の0時0分0秒を返す
 * @param daysAgo 何日前か（デフォルト: 7）
 * @returns JSTのN日前の0時0分0秒のDateオブジェクト
 */
export function getJSTDaysAgoStart(daysAgo: number = 7): Date {
  const now = new Date();
  // JSTの今日の日付を取得
  const jstTodayStr = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Tokyo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(now);
  
  // JSTの今日の0時0分0秒のDateオブジェクトを作成
  const jstToday = new Date(`${jstTodayStr}T00:00:00+09:00`);
  
  // N日前の日付を計算（ミリ秒単位）
  const jstDaysAgo = new Date(jstToday.getTime() - daysAgo * 24 * 60 * 60 * 1000);
  
  // JSTのN日前の日付文字列を取得
  const jstDaysAgoStr = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Tokyo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(jstDaysAgo);
  
  // JSTのN日前の0時0分0秒を作成
  const jstDaysAgoStart = new Date(`${jstDaysAgoStr}T00:00:00+09:00`);
  return jstDaysAgoStart;
}
