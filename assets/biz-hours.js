/* =========================================================
   JNTS 업무시간 판정 (#047, 2027-01-01)
   - 업무시간: 한국 시간(Asia/Seoul) 기준 평일 09:00~18:00
   - 토요일·일요일·공휴일·09:00 전·18:00 이후는 업무시간 외
   - 보는 기기의 시간대와 상관없이 Intl.DateTimeFormat 의 timeZone 'Asia/Seoul' 로 계산
   - <html> 에 is-after-hours 클래스를 붙이고 window.JNTS_BIZ_HOURS 를 남긴다
   - 공휴일 출처(2027-01-01 확인): 우주항공청 「2027년 월력요항」(2026-06-29 발표),
     한국천문연구원 천문우주지식정보 2027년 달력자료, 「관공서의 공휴일에 관한 규정」
     → 대체공휴일 7일(2/9·5/3·7/19/8/16·10/4·10/11·12/27) 포함. 2027년 임시공휴일·선거일 없음.
     (임시공휴일이 지정되거나 다음 해가 되면 HOLIDAYS 에 날짜를 더한다)
   - 외부 요청·쿠키·저장소 사용 없음. 사이트 로컬 정적 파일.
   ========================================================= */
(function () {
  'use strict';

  var HOLIDAYS = {
    '2027-01-01': '신정',
    '2027-02-06': '설날 연휴',
    '2027-02-07': '설날',
    '2027-02-08': '설날 연휴',
    '2027-02-09': '대체공휴일(설날)',
    '2027-03-01': '삼일절',
    '2027-05-01': '노동절',
    '2027-05-03': '대체공휴일(노동절)',
    '2027-05-05': '어린이날',
    '2027-05-13': '부처님오신날',
    '2027-06-06': '현충일',
    '2027-07-17': '제헌절',
    '2027-07-19': '대체공휴일(제헌절)',
    '2027-08-15': '광복절',
    '2027-08-16': '대체공휴일(광복절)',
    '2027-09-14': '추석 연휴',
    '2027-09-15': '추석',
    '2027-09-16': '추석 연휴',
    '2027-10-03': '개천절',
    '2027-10-04': '대체공휴일(개천절)',
    '2027-10-09': '한글날',
    '2027-10-11': '대체공휴일(한글날)',
    '2027-12-25': '기독탄신일',
    '2027-12-27': '대체공휴일(기독탄신일)'
  };
  var OPEN_MIN = 9 * 60;   /* 09:00 */
  var CLOSE_MIN = 18 * 60; /* 18:00 */

  function seoulParts(date) {
    try {
      var parts = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Seoul',
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', weekday: 'short',
        hourCycle: 'h23'
      }).formatToParts(date);
      var o = {};
      for (var i = 0; i < parts.length; i++) o[parts[i].type] = parts[i].value;
      return o;
    } catch (e) {
      return null;
    }
  }

  function isBusinessTime(date) {
    var p = seoulParts(date);
    if (!p) return true; /* 계산할 수 없으면 업무시간처럼(전화 큰 버튼) 둔다 */
    var ymd = p.year + '-' + p.month + '-' + p.day;
    var wd = p.weekday;
    var mins = parseInt(p.hour, 10) * 60 + parseInt(p.minute, 10);
    if (wd === 'Sat' || wd === 'Sun') return false;
    if (Object.prototype.hasOwnProperty.call(HOLIDAYS, ymd)) return false;
    if (mins < OPEN_MIN || mins >= CLOSE_MIN) return false;
    return true;
  }

  var after = !isBusinessTime(new Date());
  window.JNTS_BIZ_HOURS = {
    holidays: HOLIDAYS,
    isBusinessTime: isBusinessTime,
    isAfterHours: after,
    note: '한국 시간(Asia/Seoul) 평일 09:00~18:00만 업무시간. 공휴일 목록은 2027-01-01 확인.'
  };
  if (document.documentElement) {
    document.documentElement.classList.toggle('is-after-hours', after);
  }
})();
