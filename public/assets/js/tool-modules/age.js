/**
 * tool-modules/age.js — 年齢計算ツール
 */

'use strict';

const ERAS = [
  { name: '令和', start: new Date(2019, 4, 1),  offset: 2019 },
  { name: '平成', start: new Date(1989, 0, 8),  offset: 1989 },
  { name: '昭和', start: new Date(1926, 11, 25), offset: 1926 },
  { name: '大正', start: new Date(1912, 6, 30),  offset: 1912 },
  { name: '明治', start: new Date(1868, 0, 25),  offset: 1868 },
];
const ZODIAC_JP = ['子','丑','寅','卯','辰','巳','午','未','申','酉','戌','亥'];
const ZODIAC_BASE = 2020; // 子年
const STAR_SIGNS = [
  { name: '山羊座', end: [1,19] }, { name: '水瓶座', end: [2,18] },
  { name: '魚座',   end: [3,20] }, { name: '牡羊座', end: [4,19] },
  { name: '牡牛座', end: [5,20] }, { name: '双子座', end: [6,20] },
  { name: '蟹座',   end: [7,22] }, { name: '獅子座', end: [8,22] },
  { name: '乙女座', end: [9,22] }, { name: '天秤座', end:[10,23] },
  { name: '蠍座',   end:[11,22] }, { name: '射手座', end:[12,21] },
  { name: '山羊座', end:[12,31] },
];

function getStarSign(month, day) {
  for (const s of STAR_SIGNS) {
    if (month < s.end[0] || (month === s.end[0] && day <= s.end[1])) return s.name;
  }
  return '山羊座';
}

function getEra(date) {
  for (const era of ERAS) {
    if (date >= era.start) {
      const y = date.getFullYear() - era.offset + 1;
      return `${era.name}${y}年`;
    }
  }
  return '';
}

function getSchoolYear(birthDate, today) {
  // 日本の学年: 4月2日以降生まれが基準
  const cutoff = new Date(birthDate.getFullYear(), 3, 2); // 4/2
  const cohortYear = birthDate >= cutoff ? birthDate.getFullYear() : birthDate.getFullYear() - 1;
  const schoolStart = 2024; // 小1の基準年 (適宜調整)
  const grade = today.getFullYear() - cohortYear - 6 + 1;
  if (grade >= 1 && grade <= 6)  return `小学${grade}年生`;
  if (grade >= 7 && grade <= 9)  return `中学${grade - 6}年生`;
  if (grade >= 10 && grade <= 12) return `高校${grade - 9}年生`;
  if (grade >= 13 && grade <= 16) return `大学${grade - 12}年生`;
  if (grade <= 0) return '就学前';
  return '学校卒業後';
}

function calcAge() {
  const input  = document.getElementById('birthDate').value;
  const panel  = document.getElementById('ageResult');
  const errEl  = document.getElementById('ageError');
  errEl.textContent = '';

  if (!input) { errEl.textContent = '生年月日を入力してください'; return; }

  const birth = new Date(input);
  const today = new Date();

  if (birth > today) { errEl.textContent = '未来の日付は入力できません'; return; }
  if (birth.getFullYear() < 1868) { errEl.textContent = '1868年以降の日付を入力してください'; return; }

  // Age calculation
  let age = today.getFullYear() - birth.getFullYear();
  const hadBirthday = today.getMonth() > birth.getMonth() ||
    (today.getMonth() === birth.getMonth() && today.getDate() >= birth.getDate());
  if (!hadBirthday) age--;

  // Days lived
  const daysLived = Math.floor((today - birth) / 86400000);

  // Next birthday
  const nextBirth = new Date(today.getFullYear(), birth.getMonth(), birth.getDate());
  if (nextBirth <= today) nextBirth.setFullYear(nextBirth.getFullYear() + 1);
  const daysToNext = Math.ceil((nextBirth - today) / 86400000);

  // Zodiac
  const zodiacIdx = ((birth.getFullYear() - ZODIAC_BASE) % 12 + 12) % 12;

  document.getElementById('age-main').textContent    = `${age}歳`;
  document.getElementById('age-era').textContent     = getEra(birth);
  document.getElementById('age-days').textContent    = `${daysLived.toLocaleString()}日`;
  document.getElementById('age-next').textContent    = `${daysToNext}日後`;
  document.getElementById('age-zodiac').textContent  = ZODIAC_JP[zodiacIdx];
  document.getElementById('age-star').textContent    = getStarSign(birth.getMonth() + 1, birth.getDate());
  document.getElementById('age-school').textContent  = getSchoolYear(birth, today);

  panel.classList.remove('is-hidden');

  if (window.Analytics) Analytics.trackToolSubmit('age-calculator', 'life', 1);
}

function resetAge() {
  document.getElementById('birthDate').value = '';
  document.getElementById('ageResult').classList.add('is-hidden');
  document.getElementById('ageError').textContent = '';
}

window.AgeTool = { calcAge, resetAge };
