// 5차 확정 시안: 게임 채널 홈 · 패치 정리 노트 렌더링
// app.js의 전역 함수/상수(escapeHTML, newsItemsForGame, homeUpcomingDeadlines 등)를 호출 시점에 사용합니다.

const TP_ICONS = {
  plus: '<path d="M12 5v14M5 12h14"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  ticket: '<path d="M4 7h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4z"/><path d="M14 7v10" stroke-dasharray="2 2"/>',
  cal: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  check: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="m8.5 12 2.5 2.5 4.5-5"/>',
  history: '<path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4"/><path d="M12 8v4l3 2"/>',
  class: '<path d="M14.5 17.5 4 7V4h3l10.5 10.5M13 19l6-6M16 16l4 4"/>',
  ask: '<path d="M5 5h14v10H10l-5 4z"/><path d="M10 9.5a2 2 0 1 1 2.5 1.9V12M12 14v.2"/>',
  abyss: '<path d="M12 3 4 7v5c0 4.5 3.4 8 8 9 4.6-1 8-4.5 8-9V7z"/>',
  door: '<path d="M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16M4 21h16M14 12v.5"/>',
  coin: '<circle cx="12" cy="12" r="8"/><path d="M9.5 9.5h4a1.5 1.5 0 0 1 0 3h-3a1.5 1.5 0 0 0 0 3h4M12 8v1.5M12 15.5V17"/>',
  bag: '<path d="M5 8h14l-1 12.5H6zM9 8V6a3 3 0 0 1 6 0v2"/>',
  tool: '<path d="M14.7 6.3a4 4 0 0 0 5 5L21 13l-8 8-3-3 8-8zM3 21l6-6"/>',
  ok: '<circle cx="12" cy="12" r="8.5"/><path d="m8.5 12 2.5 2.5 4.5-5"/>',
  star: '<path d="M6.5 4.75A1.75 1.75 0 0 1 8.25 3h7.5a1.75 1.75 0 0 1 1.75 1.75V21l-5.5-3.8L6.5 21z"/>',
  out: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  search: '<circle cx="10.8" cy="10.8" r="6.5"/><path d="m16 16 4 4"/>',
  chat: '<path d="M5 5h14v10H10l-5 4z"/>',
};

function tpIcon(name, cls = "tp-i") {
  return `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${TP_ICONS[name] || TP_ICONS.ok}</svg>`;
}

// ---------- 섹션 분류 ----------
const TP_AREA_RULES = [
  { re: /어비스|점령전|나흐마/u, label: "어비스", icon: "abyss" },
  { re: /클래스|스킬/u, label: "클래스", icon: "class" },
  { re: /키나|거래소|서버\s?이전|신뢰도|경제/u, label: "경제·거래", icon: "coin" },
  { re: /프로모션|상점|판매|패스|패키지/u, label: "상점", icon: "bag" },
  { re: /이벤트|출석/u, label: "이벤트", icon: "ticket" },
  { re: /모드|던전|원정|레이드|콘텐츠|전장/u, label: "콘텐츠", icon: "door" },
  { re: /오류|수정|개선|UI|편의/u, label: "편의·수정", icon: "tool" },
  { re: /시스템|규칙/u, label: "시스템", icon: "tool" },
];

function tpAreas(sections) {
  const used = new Set();
  return sections.map((section) => {
    const area = tpArea(section);
    if (used.has(area.label)) area.label = area.heading.split(/\s*및\s*/u)[0].slice(0, 6);
    used.add(area.label);
    return area;
  });
}

function tpCleanHeading(heading) {
  return String(heading || "").replace(/^\s*\d+\.\s*/, "").trim() || "기타";
}

function tpArea(section) {
  const heading = tpCleanHeading(section.heading);
  const rule = TP_AREA_RULES.find((entry) => entry.re.test(heading))
    || TP_AREA_RULES.find((entry) => entry.re.test(`${section.summary || ""}`));
  const label = heading.length <= 5 ? heading : (rule?.label || heading.slice(0, 6));
  return { heading, label, icon: rule?.icon || "ok" };
}

// ---------- 수치 변화: 이전 → 이후 (증감) ----------
const TP_UNIT = "초|칸|%|분|시간|회|개|단계|중첩|키나|원";
const TP_CHANGE_RE = new RegExp(`(\\d[\\d,.]*)\\s*(${TP_UNIT})(?:\\s*(?:증가|감소|상향|하향))?\\s*(?:→|->|에서)\\s*(\\d[\\d,.]*)\\s*(${TP_UNIT})`, "gu");
const TP_LOWER_IS_BETTER = /재시전|쿨|소모|비용|가격|대기/u;

function tpParseNumber(value) {
  return Number(String(value).replace(/,/g, ""));
}

function tpChangeInfo(match, context) {
  const [, beforeRaw, beforeUnit, afterRaw, afterUnit] = match;
  const before = tpParseNumber(beforeRaw);
  const after = tpParseNumber(afterRaw);
  let delta = "";
  let tone = "chg";
  if (beforeUnit === afterUnit && Number.isFinite(before) && Number.isFinite(after) && before !== after) {
    const diff = Math.round((after - before) * 100) / 100;
    const unit = beforeUnit === "%" ? "%p" : beforeUnit;
    delta = `${diff > 0 ? "+" : "−"}${Math.abs(diff).toLocaleString("ko-KR")}${unit}`;
    const better = TP_LOWER_IS_BETTER.test(context) ? diff < 0 : diff > 0;
    tone = better ? "up" : "down";
  }
  return { was: `${beforeRaw}${beforeUnit}`, now: `${afterRaw}${afterUnit}`, delta, tone };
}

function tpChangeHTML(info) {
  return `<span class="tp-num"><span class="tp-was">${escapeHTML(info.was)}</span> → ${escapeHTML(info.now)}${info.delta ? ` <span class="tp-d ${info.tone}">${escapeHTML(info.delta)}</span>` : ""}</span>`;
}

// 한 줄을 HTML로: 수치 변화는 "이전 → 이후 (증감)", 나머지 숫자는 굵게
function tpLine(text) {
  const value = String(text || "");
  let html = "";
  let cursor = 0;
  TP_CHANGE_RE.lastIndex = 0;
  let match;
  const boldNumbers = (segment) => escapeHTML(segment)
    .replace(/(\d[\d,.]*\s*(?:%p?|원|키나|칸|초|분|시간|회|개|단계|중첩|만|레벨))/gu, "<b>$1</b>");
  while ((match = TP_CHANGE_RE.exec(value))) {
    html += boldNumbers(value.slice(cursor, match.index));
    html += tpChangeHTML(tpChangeInfo(match, value.slice(Math.max(0, match.index - 24), match.index)));
    cursor = match.index + match[0].length;
  }
  html += boldNumbers(value.slice(cursor));
  return html;
}

// ---------- 제한 / 해결 분류 ----------
const TP_RESTRICT_RE = /불가(?:능|합|하|$|\s|[,.])|제한(?!\s*없)|만료|금지|할 수 없/u;
const TP_REMEDY_RE = /회복|환급|소급|해제|복구/u;

// ---------- 긴 목록 압축: "그룹 N 서버/서버 ... 요일 오후 H시 M분" ----------
function tpParseGroupLookup(details) {
  const groups = [];
  for (const line of details) {
    const head = String(line).match(/^그룹\s*(\d+)\s+(\S+)\s+(.+)$/u);
    if (!head) continue;
    const servers = head[2].split("/").map((name) => name.trim()).filter(Boolean);
    const schedule = [];
    let corrected = false;
    for (const rawPart of head[3].split(/,\s*/)) {
      let part = rawPart;
      if (/아닌/u.test(part)) {
        corrected = true;
        const name = part.split(/[월화수목금토일](?:\/[월화수목금토일])*\s*오[전후]/u)[0];
        part = `${name}${part.split("아닌").pop().trim()}`;
      }
      const slot = part.match(/^(.*?)\s*([월화수목금토일](?:\/[월화수목금토일])*)\s*(오전|오후)\s*(\d{1,2})시(?:\s*(\d{1,2})분)?/u);
      if (!slot) continue;
      schedule.push({
        name: slot[1].trim(),
        days: slot[2].replace(/\//g, "·"),
        time: `${slot[3]} ${slot[4]}:${String(slot[5] || "00").padStart(2, "0")}`,
      });
    }
    if (schedule.length) groups.push({ group: Number(head[1]), servers, schedule, corrected, line });
  }
  return groups.length >= 6 ? groups : null;
}

const tpLookups = new Map();

function tpRenderLookup(item, sectionIndex, groups) {
  const key = `${item.id}:${sectionIndex}`;
  tpLookups.set(key, groups);
  const servers = groups.flatMap((entry) => entry.servers.map((server) => ({ server, group: entry.group })))
    .sort((left, right) => left.server.localeCompare(right.server, "ko-KR"));
  const slotOrder = [...new Set(groups.map((entry) => entry.schedule[0]?.time).filter(Boolean))]
    .sort((left, right) => tpTimeValue(left) - tpTimeValue(right));
  const scheduleHead = groups[0].schedule.map((slot) => `${slot.name} ${slot.days}`).join(" · ");
  const corrected = groups.filter((entry) => entry.corrected);
  return `
    <div class="tp-finder" data-lookup-key="${escapeHTML(key)}">
      <label for="tp-lookup-${sectionIndex}">내 서버</label>
      <select id="tp-lookup-${sectionIndex}" data-tp-lookup="${escapeHTML(key)}">
        <option value="">서버를 선택하세요</option>
        ${servers.map((entry) => `<option value="${entry.group}:${escapeHTML(entry.server)}">${escapeHTML(entry.server)}</option>`).join("")}
      </select>
      <div class="tp-finder-out" aria-live="polite">서버를 고르면 바뀐 시간을 바로 보여드려요.</div>
    </div>
    <div class="tp-slots">
      ${slotOrder.map((time) => {
        const inSlot = groups.filter((entry) => entry.schedule[0]?.time === time);
        return `<div class="tp-slot" data-slot="${escapeHTML(time)}"><div class="tp-slot-time">${escapeHTML(time)}</div><div class="tp-slot-srv">${inSlot.map((entry) => escapeHTML(entry.servers.join("/"))).join("<br />")}</div></div>`;
      }).join("")}
    </div>
    <p class="tp-note-s">${escapeHTML(scheduleHead)} — 같은 그룹은 두 일정 모두 같은 시간이에요.${corrected.length ? ` 그룹 ${corrected.map((entry) => entry.group).join(", ")}은 원문 정정 내용을 반영했어요.` : ""}</p>
    <details class="tp-raw"><summary>원문 목록 ${groups.length}줄 보기</summary><ul>${groups.map((entry) => `<li>${escapeHTML(entry.line)}</li>`).join("")}</ul></details>`;
}

function tpTimeValue(label) {
  const match = String(label).match(/(오전|오후)\s*(\d+):(\d+)/u);
  if (!match) return 0;
  const hour = Number(match[2]) % 12 + (match[1] === "오후" ? 12 : 0);
  return hour * 60 + Number(match[3]);
}

function tpUpdateLookup(select) {
  const groups = tpLookups.get(select.dataset.tpLookup);
  const finder = select.closest(".tp-finder");
  if (!groups || !finder) return;
  const out = finder.querySelector(".tp-finder-out");
  const slots = finder.parentElement.querySelectorAll(".tp-slot");
  const entry = groups.find((candidate) => String(candidate.group) === select.value.split(":")[0]);
  slots.forEach((slot) => slot.classList.toggle("on", Boolean(entry) && slot.dataset.slot === entry.schedule[0]?.time));
  if (!entry) {
    out.textContent = "서버를 고르면 바뀐 시간을 바로 보여드려요.";
    return;
  }
  const server = select.options[select.selectedIndex].textContent;
  out.innerHTML = `<b>${escapeHTML(server)}</b> 서버는 그룹 ${entry.group} (${escapeHTML(entry.servers.join("/"))}) · ${entry.schedule.map((slot) => `${escapeHTML(slot.name)} <b>${escapeHTML(slot.days)} ${escapeHTML(slot.time)}</b>`).join(", ")}${entry.corrected ? ' <span class="tp-tag chg">원문 정정 반영</span>' : ""}`;
}

document.addEventListener("change", (event) => {
  const select = event.target.closest?.("[data-tp-lookup]");
  if (select) tpUpdateLookup(select);
});

// ---------- 기간 / 상태 (오늘 기준) ----------
function tpShortDate(value) {
  const key = typeof eventDateKey === "function" ? eventDateKey(value) : String(value || "").slice(0, 10);
  if (!key) return "";
  const [, month, day] = key.split("-").map(Number);
  return `${month}/${day}`;
}

function tpItemPeriods(item) {
  const events = Array.isArray(item.events) ? item.events : [];
  return events.map((event, index) => {
    const normalized = normalizeArticleEvent(event, item, index);
    if (!normalized) return null;
    const endDays = normalized.endAt ? calendarDaysUntil(normalized.endAt) : null;
    const deadlineDays = normalized.deadlineAt ? calendarDaysUntil(normalized.deadlineAt) : null;
    const startDays = normalized.startAt ? calendarDaysUntil(normalized.startAt) : null;
    let status = { label: "일정 확인", tone: "", days: null, kind: "" };
    if (startDays !== null && startDays > 0) status = { label: `D-${startDays} 시작`, tone: "accent", days: startDays, kind: "시작" };
    else if (endDays !== null && endDays >= 0) status = { label: endDays === 0 ? "오늘 종료" : `D-${endDays}`, tone: endDays <= 3 ? "down" : "accent", days: endDays, kind: "종료" };
    else if (deadlineDays !== null && deadlineDays >= 0) status = { label: deadlineDays === 0 ? "오늘 마감" : `보상 D-${deadlineDays}`, tone: deadlineDays <= 3 ? "down" : "gold", days: deadlineDays, kind: "보상 마감" };
    else if (endDays !== null || deadlineDays !== null) status = { label: "종료", tone: "", days: null, kind: "종료" };
    const range = [
      normalized.endAt ? `~${tpShortDate(normalized.endAt)}` : normalized.startAt ? `${tpShortDate(normalized.startAt)}~` : "",
      normalized.deadlineAt && normalized.deadlineAt !== normalized.endAt ? `보상 ~${tpShortDate(normalized.deadlineAt)}` : "",
    ].filter(Boolean).join(" · ");
    return { title: normalized.title, conditions: event.conditions || [], reward: event.reward, range, status };
  }).filter(Boolean).sort((left, right) => (left.status.days === null) - (right.status.days === null) || (left.status.days ?? 0) - (right.status.days ?? 0));
}

function tpChecks(item, sections, lookupIndex) {
  const checks = [];
  tpItemPeriods(item)
    .filter((period) => period.status.days !== null)
    .sort((left, right) => left.status.days - right.status.days)
    .slice(0, 2)
    .forEach((period) => checks.push({ text: `${period.title} ${period.status.kind}`, when: period.status.label, soon: period.status.days <= 3 }));
  if (lookupIndex >= 0) checks.push({ text: "내 서버의 바뀐 어비스 시간 확인", when: "서버별 조회", href: `${newsDetailHref(item)}?section=${lookupIndex}` });
  const restriction = sections.flatMap((section) => section.importantDetails || []).find((line) => TP_RESTRICT_RE.test(line));
  if (restriction && checks.length < 3) checks.push({ text: restriction, when: "제한" });
  if (!checks.length) (item.keyPoints || []).slice(0, 3).forEach((point) => checks.push({ text: point, when: "" }));
  return checks.slice(0, 3);
}

function tpRenderChecks(checks) {
  if (!checks.length) return "";
  return `<div class="tp-checks"><div class="tp-checks-h">지금 확인할 것</div><ul>${checks.map((check) => `<li>${check.href ? `<a href="${escapeHTML(check.href)}">${tpLine(check.text)}</a>` : `<span>${tpLine(check.text)}</span>`}${check.when ? `<span class="tp-when${check.soon ? " soon" : ""}">${escapeHTML(check.when)}</span>` : ""}</li>`).join("")}</ul></div>`;
}

function tpLookupSectionIndex(sections) {
  return sections.findIndex((section) => tpParseGroupLookup(section.importantDetails || []));
}

function tpCoverage(sections) {
  return sections.reduce((sum, section) => sum + Math.max(1, (section.importantDetails || []).length), 0);
}

function tpIsImportant(item) {
  return item.sourceKey === "update" || /업데이트|점검/u.test(item.title || "");
}

function tpTitle(item) {
  return String(item.title || "").replace(/^\s*\[[^\]]+\]\s*/u, "").trim();
}

// ---------- 홈: 패치 정리 카드 ----------
function renderPatchNoteCard(item) {
  if (!item) return `<section class="tp-box tp-note-card"><div class="tp-note"><p class="tp-lead">수집된 업데이트 노트가 아직 없어요. 다음 수집 후 이곳에 정리돼요.</p></div></section>`;
  const sections = Array.isArray(item.sections) ? item.sections : [];
  const href = newsDetailHref(item);
  const lead = splitSentences(item.summary || item.excerpt)[0] || "";
  const lookupIndex = tpLookupSectionIndex(sections);
  const areas = tpAreas(sections);
  const rows = sections.slice(0, 6).map((section, sectionIndex) => {
    const area = areas[sectionIndex];
    const sentences = splitSentences(section.summary);
    const details = section.importantDetails || [];
    const rule = TP_AREA_RULES.find((entry) => entry.label === area.label);
    const withChange = [...sentences, ...details].find((line) => { TP_CHANGE_RE.lastIndex = 0; return TP_CHANGE_RE.test(line); });
    const pick = withChange
      || (rule && area.label !== area.heading ? sentences.find((line) => rule.re.test(line)) : "")
      || sentences[0] || details[0] || "";
    return `<li><span class="tp-k">${escapeHTML(area.label)}</span><span class="tp-v">${tpLine(pick)}</span></li>`;
  }).join("");
  const posts = window.todaypatchCommunity?.getPostsForNotice?.(item.id) || [];
  const typeCount = (type) => posts.filter((post) => post.type === type).length;
  return `
    <section class="tp-box tp-note-card" aria-label="최신 패치 정리">
      <div class="tp-note">
        <div class="tp-note-meta">${tpIsImportant(item) ? '<span class="tp-tag gold">중요 업데이트</span>' : ""}<span class="tp-tag accent">AI 정리 · 원문 ${sections.length}개 파트 반영</span><span class="tp-when-r">${escapeHTML(item.date || "")}</span></div>
        <h2><a href="${escapeHTML(href)}" data-action="record-article-view" data-id="${escapeHTML(item.id)}">${escapeHTML(tpTitle(item))}</a></h2>
        ${lead ? `<p class="tp-lead">${escapeHTML(lead)}</p>` : ""}
        ${rows ? `<ul class="tp-keys">${rows}</ul>` : ""}
        ${tpRenderChecks(tpChecks(item, sections, lookupIndex))}
        <div class="tp-talk">
          <span>${posts.length ? `후기 <b>${typeCount("discussion") + typeCount("free")}</b> · 질문 <b>${typeCount("question")}</b> · 공략 <b>${typeCount("guide")}</b>` : "이 패치에 대한 첫 후기를 남겨보세요"}</span>
          <a class="tp-go" href="${escapeHTML(href)}" data-action="record-article-view" data-id="${escapeHTML(item.id)}">정리 노트 보기 ${tpIcon("arrow")}</a>
        </div>
      </div>
    </section>`;
}

// ---------- 게시판 행 ----------
function renderBoardRow(item) {
  const bookmarked = isSaved(item.id);
  const read = isRead(item.id);
  const matched = matchingWatchKeywordsForItem(item);
  const official = item.sourceKey === "update" || item.sourceKey === "notice";
  const peek = splitSentences(item.summary)[0] || item.excerpt || "";
  const dateKey = String(item.date || "").match(/(\d{4})\.\s*(\d{1,2})\.\s*(\d{1,2})/);
  const shortDate = dateKey ? `${Number(dateKey[2])}.${Number(dateKey[3])}` : item.date || "";
  return `
    <article class="tp-row ${official ? "official" : ""} ${read ? "is-read" : ""}">
      <span class="tp-cat">${escapeHTML(displayNewsCategory(item))}</span>
      <a class="tp-t" href="${escapeHTML(newsDetailHref(item))}" data-action="record-article-view" data-id="${escapeHTML(item.id)}">${matched.length ? `<span class="tp-tag accent">${escapeHTML(matched[0])}</span> ` : ""}${escapeHTML(item.title)}${read ? '<span class="tp-read">읽음</span>' : ""}</a>
      <span class="tp-who">${escapeHTML(displayNewsSource(item))}</span>
      <span class="tp-time">${escapeHTML(shortDate)}</span>
      <span class="tp-acts">
        <a class="tp-icon-btn" href="${escapeHTML(item.url)}" target="_blank" rel="noopener noreferrer" aria-label="${escapeHTML(item.title)} 공식 원문 열기" title="공식 원문">${tpIcon("out")}</a>
        <button class="tp-icon-btn ${bookmarked ? "saved" : ""}" type="button" data-action="bookmark" data-id="${escapeHTML(item.id)}" aria-label="${bookmarked ? "북마크 해제" : "북마크 저장"}" aria-pressed="${bookmarked}">${tpIcon("star")}</button>
      </span>
      ${official && peek ? `<p class="tp-peek"><span class="tp-tag accent">AI 정리</span>${escapeHTML(peek)}</p>` : ""}
    </article>`;
}

// ---------- 채널 헤더 (게임별) ----------
function tpChannelTabs(portalGame, kind) {
  const gid = encodeURIComponent(portalGame.id);
  const params = new URLSearchParams(currentRoute().split("?")[1] || "");
  const commType = kind.startsWith("community") ? params.get("type") || "" : null;
  const community = [
    { label: "정보·공략", href: `#/community?gameId=${gid}&type=guide`, active: commType === "guide" || commType === "info" },
    { label: "질문", href: `#/community?gameId=${gid}&type=question`, active: commType === "question" },
    { label: "자유", href: `#/community?gameId=${gid}&type=free`, active: commType === "free" },
    { label: "토론", href: `#/community?gameId=${gid}&type=discussion`, active: commType === "discussion" },
    { label: "전체 글", href: `#/community?gameId=${gid}`, active: commType === "" },
  ];
  if (portalGame.id === "aion2") {
    const detail = kind === "detail" ? newsItems.find((item) => item.id === detailId()) : null;
    return [
      { label: "홈", href: "#/aion2", active: kind === "game-home" || kind === "news" },
      { label: "패치 정리", href: "#/aion2/updates", active: kind === "updates" || detail?.sourceKey === "update" },
      { label: "공지", href: "#/aion2/notices", active: kind === "notices" || detail?.sourceKey === "notice" },
      { label: "CM 아지트", href: "#/aion2/cm-stories", active: kind === "cm-stories" || (detail && isAionCmStory(detail)) },
      ...community,
      { label: "히스토리", href: "#/aion2/history", active: kind === "history" },
      { label: "할 일", href: "#/aion2/tasks", active: kind === "tasks" },
      { label: "북마크", href: "#/aion2/bookmarks", active: kind === "bookmarks" },
    ];
  }
  if (portalGame.id === "dokkaebi-world") {
    const seg = routeParts()[2] || "";
    const detail = kind === "dokkaebi-detail" ? dokkaebiNewsItems.find((item) => item.id === detailId()) : null;
    const hub = kind === "dokkaebi-hub";
    return [
      { label: "홈", href: "#/game/dokkaebi-world", active: hub && (!seg || seg === "news") },
      { label: "패치 정리", href: "#/game/dokkaebi-world/updates", active: (hub && seg === "updates") || detail?.sourceKey === "update" },
      { label: "공지", href: "#/game/dokkaebi-world/notices", active: (hub && seg === "notices") || detail?.sourceKey === "notice" },
      { label: "이벤트", href: "#/game/dokkaebi-world/events", active: (hub && seg === "events") || detail?.sourceKey === "event" },
      ...community,
      { label: "히스토리", href: "#/game/dokkaebi-world/history", active: kind === "dokkaebi-history" },
      { label: "할 일", href: "#/game/dokkaebi-world/tasks", active: kind === "dokkaebi-tasks" },
      { label: "북마크", href: "#/game/dokkaebi-world/bookmarks", active: kind === "dokkaebi-bookmarks" },
    ];
  }
  return [{ label: "홈", href: portalGame.route, active: kind === "game-hub" }, ...community];
}

function renderChannelHeader(portalGame, kind) {
  if (!portalGame) return "";
  const followed = isGameFollowed(portalGame.id);
  const data = portalGame.id === "aion2" || portalGame.id === "dokkaebi-world" ? gameDataForGame(portalGame.id) : null;
  const officialCount = data ? newsItemsForGame(portalGame.id).length : 0;
  const coupon = data ? homeActiveCoupons([portalGame.id])[0] : null;
  const meta = data
    ? [`최근 패치 <b>${escapeHTML(data.lastPatchDate || "수집 전")}</b>`, `공식 소식 <b>${officialCount}</b>`, data.crawledAt ? `수집 ${escapeHTML(formatDisplayDate(data.crawledAt))}` : ""]
    : [portalGame.upcoming ? `<b>${escapeHTML(releaseDateLabel(portalGame.releaseDate))}</b> 출시 예정` : "커뮤니티 운영 중"];
  return `
    <section class="tp-box tp-channel" aria-label="${escapeHTML(portalGame.name)} 채널">
      <div class="tp-ch-top">
        <img src="${escapeHTML(portalGame.icon)}" alt="" />
        <div class="tp-ch-id">
          <h1 class="tp-ch-name"><a href="${escapeHTML(portalGame.route)}">${escapeHTML(portalGame.displayTitle || portalGame.name)}</a></h1>
          <div class="tp-ch-meta">${meta.filter(Boolean).map((part) => `<span>${part}</span>`).join("")}${coupon ? `<span class="tp-coupon ${isCouponUsed(coupon.code) ? "used" : ""}">${escapeHTML(coupon.code)}<button type="button" data-action="copy-coupon" data-code="${escapeHTML(coupon.code)}">복사</button></span>` : ""}</div>
        </div>
        <button class="tp-follow ${followed ? "on" : ""}" type="button" data-action="${followed ? "toggle-follow" : "follow-game"}" data-game-id="${escapeHTML(portalGame.id)}" aria-pressed="${followed}">${followed ? "팔로우 중" : "팔로우"}</button>
      </div>
      <nav class="tp-tabs" aria-label="${escapeHTML(portalGame.name)} 메뉴">
        ${tpChannelTabs(portalGame, kind).map((tab) => `<a href="${escapeHTML(tab.href)}" ${tab.active ? 'aria-current="page"' : ""}>${escapeHTML(tab.label)}</a>`).join("")}
      </nav>
    </section>`;
}

// ---------- 채널 홈 ----------
function renderChannelRail(gameId) {
  const isDokkaebi = gameId === "dokkaebi-world";
  const base = isDokkaebi ? "#/game/dokkaebi-world" : "#/aion2";
  const gid = encodeURIComponent(gameId);
  const deadlines = homeUpcomingDeadlines([gameId]);
  const hotPosts = window.todaypatchCommunity?.getPopularPosts?.({ gameIds: [gameId], limit: 5 }) || [];
  const tools = [
    { label: "패치 히스토리", href: `${base}/history`, icon: "history" },
    { label: "패치 후 할 일", href: `${base}/tasks`, icon: "check" },
    { label: "일정 캘린더", href: "#/dashboard", icon: "cal", note: deadlines.length ? `마감 ${deadlines.length}` : "" },
    { label: "북마크", href: `${base}/bookmarks`, icon: "star" },
    { label: "질문하기", href: `#/community/new?gameId=${gid}&type=question`, icon: "ask" },
    { label: "불편 · 건의", href: "#/feedback", icon: "chat" },
  ];
  const todayLabel = (() => {
    const [, month, day] = localDateKey(new Date()).split("-").map(Number);
    return `${month}월 ${day}일 기준`;
  })();
  return `
    <aside class="tp-col tp-rail">
      <section class="tp-box">
        <div class="tp-box-h"><h2>바로가기</h2></div>
        <div class="tp-tools">${tools.map((tool) => `<a class="tp-tool" href="${escapeHTML(tool.href)}"><span class="tp-tool-ic">${tpIcon(tool.icon)}</span>${escapeHTML(tool.label)}${tool.note ? `<span class="tp-tool-n">${escapeHTML(tool.note)}</span>` : ""}</a>`).join("")}</div>
      </section>
      <section class="tp-box">
        <div class="tp-box-h"><h2>개념글</h2><a class="tp-r" href="#/community?gameId=${gid}&sort=popular">더보기</a></div>
        ${hotPosts.length
          ? `<ol class="tp-rank">${hotPosts.map((post) => `<li><a href="#/community/post/${encodeURIComponent(post.id)}"><span class="tp-rank-t">${escapeHTML(post.title)}</span><span class="tp-rank-s">추천 ${post.likesCount || 0} · 댓글 ${post.commentCount || 0}</span></a></li>`).join("")}</ol>`
          : `<div class="tp-empty"><p>아직 추천을 많이 받은 글이 없어요.</p><a class="tp-btn" href="#/community/new?gameId=${gid}">첫 글 쓰기</a></div>`}
      </section>
      <section class="tp-box">
        <div class="tp-box-h"><h2>기간 안내</h2><span class="tp-r">${escapeHTML(todayLabel)}</span></div>
        ${deadlines.length
          ? `<ul class="tp-dl">${deadlines.map((event) => `<li><span class="tp-dday${event.daysUntil <= 3 ? " soon" : ""}">${event.daysUntil === 0 ? "D-Day" : `D-${event.daysUntil}`}</span><a href="${escapeHTML(newsHrefById(event.newsId, event.gameId))}">${escapeHTML(event.title)}</a><span class="tp-dl-when">${escapeHTML(tpShortDate(event.targetDate))} ${escapeHTML(event.kindLabel)}</span></li>`).join("")}</ul>`
          : `<div class="tp-empty"><p>남은 마감 일정이 없어요. 새 이벤트가 수집되면 여기에 표시돼요.</p></div>`}
      </section>
    </aside>`;
}

function renderChannelBoard(gameId) {
  const isDokkaebi = gameId === "dokkaebi-world";
  const labels = isDokkaebi ? dokkaebiCategories : categories;
  const current = isDokkaebi ? state.dokkaebiFilter : state.filter;
  const action = isDokkaebi ? "dokkaebi-filter" : "filter";
  const listId = isDokkaebi ? "dokkaebi-news-list" : "news-list";
  const emptyId = isDokkaebi ? "dokkaebi-empty-state" : "empty-state";
  const countId = isDokkaebi ? "dokkaebi-count" : "news-count";
  const searchId = isDokkaebi ? "dokkaebi-search" : "news-search";
  const query = isDokkaebi ? state.dokkaebiQuery : state.query;
  return `
    <section class="tp-box tp-board" aria-label="공식 소식 게시판">
      <div class="tp-box-h"><h2>공식 소식</h2><span class="tp-r" id="${countId}" aria-live="polite"></span></div>
      <div class="tp-board-tools">
        ${labels.map((label) => `<button class="tp-chip filter-chip ${current === label ? "selected" : ""}" type="button" data-action="${action}" data-filter="${escapeHTML(label)}" aria-pressed="${current === label}">${escapeHTML(label)}</button>`).join("")}
        <label class="tp-search">${tpIcon("search")}<input id="${searchId}" type="search" value="${escapeHTML(query)}" placeholder="제목·요약 검색" autocomplete="off" aria-label="공식 소식 검색" /></label>
        <a class="tp-write" href="#/community/new?gameId=${encodeURIComponent(gameId)}">${tpIcon("plus")}글쓰기</a>
      </div>
      <div class="tp-list news-list" id="${listId}"></div>
      <div class="empty-state tp-empty" id="${emptyId}" hidden><strong>조건에 맞는 소식이 없어요.</strong><p>다른 단어로 검색하거나 필터를 전체로 바꿔 보세요.</p></div>
    </section>`;
}

function renderChannelHome(gameId) {
  const latestUpdate = newsItemsForGame(gameId).find((entry) => entry.sourceKey === "update") || newsItemsForGame(gameId)[0];
  return `
    <main class="tp-page game-page">
      ${renderMaintenanceBanner(gameId)}
      <div class="tp-grid">
        <div class="tp-col">
          ${renderPatchNoteCard(latestUpdate)}
          ${renderChannelBoard(gameId)}
        </div>
        ${renderChannelRail(gameId)}
      </div>
    </main>`;
}

// ---------- 상세: 정리 노트 ----------
function tpRenderSectionBody(item, section, index, gameId) {
  const details = Array.isArray(section.importantDetails) ? section.importantDetails : [];
  const lookup = tpParseGroupLookup(details);
  if (lookup) return tpRenderLookup(item, index, lookup);
  const restricted = details.filter((line) => TP_RESTRICT_RE.test(line));
  const remedies = details.filter((line) => TP_REMEDY_RE.test(line) && !TP_RESTRICT_RE.test(line));
  const rest = details.filter((line) => !restricted.includes(line) && !remedies.includes(line));
  let html = "";
  if (restricted.length && remedies.length) {
    html += `<div class="tp-split"><div class="tp-pane no"><div class="tp-pane-h">안 되는 것</div><ul>${restricted.map((line) => `<li>${tpLine(line)}</li>`).join("")}</ul></div><div class="tp-pane yes"><div class="tp-pane-h">해결·참고</div><ul>${remedies.map((line) => `<li>${tpLine(line)}</li>`).join("")}</ul></div></div>`;
  } else {
    rest.unshift(...restricted, ...remedies);
  }
  if (rest.length) {
    html += `<ul class="tp-rows">${rest.map((line) => `<li>${TP_RESTRICT_RE.test(line) ? '<span class="tp-tag down">제한</span> ' : ""}${tpLine(line)}</li>`).join("")}</ul>`;
  }
  return html;
}

function renderPeriodTable(item) {
  const periods = tpItemPeriods(item);
  if (!periods.length) return "";
  return `
    <section class="tp-sec" id="tp-periods">
      <div class="tp-sec-h"><span class="tp-sec-ic">${tpIcon("cal")}</span><h3>기간 한눈에</h3><span class="tp-tag">${periods.length}건</span></div>
      <div class="tp-sec-body">
        <div class="tp-table-wrap"><table class="tp-table">
          <thead><tr><th>항목</th><th>조건·보상</th><th class="r">기간</th><th class="r">상태</th></tr></thead>
          <tbody>${periods.map((period) => `<tr><td>${escapeHTML(period.title)}</td><td>${escapeHTML((period.conditions || []).slice(0, 2).join(" · ") || "-")}${period.reward && period.reward !== "없음" ? `<span class="tp-sub">${escapeHTML(period.reward)}</span>` : ""}</td><td class="r">${escapeHTML(period.range || "-")}</td><td class="r"><span class="tp-tag ${period.status.tone}">${escapeHTML(period.status.label)}</span></td></tr>`).join("")}</tbody>
        </table></div>
      </div>
    </section>`;
}

function renderPatchNoteDetail(item, targetGameId) {
  const isDokkaebi = targetGameId === "dokkaebi-world";
  const gameMeta = gameCatalog.find((entry) => entry.id === targetGameId) || game;
  const rawSections = Array.isArray(item.sections) ? item.sections : [];
  const sections = rawSections.length
    ? rawSections
    : (item.keyPoints || []).length ? [{ heading: "핵심 내용", summary: "", importantDetails: item.keyPoints }] : [];
  const bookmarked = isSaved(item.id);
  const lead = splitSentences(item.summary || item.excerpt)[0] || "";
  const summaryRest = splitSentences(item.summary || "").slice(1);
  const analysisLines = splitSentences(item.analysis || "");
  const lookupIndex = tpLookupSectionIndex(sections);
  const coverage = tpCoverage(sections);
  const hasComparison = item.sourceKey === "update" && typeof renderPatchComparison === "function";
  const listHref = isDokkaebi
    ? `#/game/dokkaebi-world/${({ notice: "notices", update: "updates", event: "events" })[item.sourceKey] || "news"}`
    : `#/aion2/${({ notice: "notices", update: "updates", "cm-story": "cm-stories" })[item.sourceKey] || "news"}`;
  const tasksHref = isDokkaebi ? "#/game/dokkaebi-world/tasks" : "#/aion2/tasks";
  const keywords = watchKeywords();
  const allPosts = window.todaypatchCommunity?.getPostsForNotice?.(item.id) || [];
  const periods = tpItemPeriods(item);
  const activePeriods = periods.filter((period) => period.status.days !== null);

  const areas = tpAreas(sections);
  const secHtml = sections.map((section, index) => {
    const area = areas[index];
    const count = (section.importantDetails || []).length;
    const posts = window.todaypatchCommunity?.getPostsForNotice?.(item.id, `section-${index}`) || [];
    const text = `${section.heading || ""} ${section.summary || ""} ${(section.importantDetails || []).join(" ")}`.toLocaleLowerCase("ko-KR");
    const hit = keywords.find((kw) => text.includes(kw.toLocaleLowerCase("ko-KR")));
    const leadLines = splitSentences(section.summary);
    return `
      <section class="tp-sec" id="analysis-section-${index}">
        <div class="tp-sec-h"><span class="tp-sec-ic">${tpIcon(area.icon)}</span><h3>${escapeHTML(area.heading)}</h3>${count ? `<span class="tp-tag">${count}개</span>` : ""}${hit ? `<span class="tp-tag accent">내 키워드 · ${escapeHTML(hit)}</span>` : ""}<a class="tp-react" href="#/community/new?gameId=${encodeURIComponent(targetGameId)}&type=discussion&newsId=${encodeURIComponent(item.id)}&ref=section-${index}">${posts.length ? `후기 ${posts.length}` : "후기 쓰기"}</a></div>
        ${leadLines.length ? `<p class="tp-sec-lead">${leadLines.map(tpLine).join(" ")}</p>` : ""}
        <div class="tp-sec-body">
          ${tpRenderSectionBody(item, section, index, targetGameId)}
          ${posts.length ? `<div class="tp-sec-posts">${posts.slice(0, 3).map((post) => `<a href="#/community/post/${encodeURIComponent(post.id)}">${escapeHTML(post.title)} <small>추천 ${post.likesCount || 0}</small></a>`).join("")}</div>` : ""}
        </div>
      </section>`;
  }).join("");

  const tocHtml = sections.length > 1
    ? `<nav class="tp-toc" aria-label="파트 바로가기">${sections.map((section, index) => `<button type="button" data-action="jump-to-section" data-section-index="${index}">${escapeHTML(areas[index].label)}<b>${(section.importantDetails || []).length || ""}</b></button>`).join("")}${(item.events || []).length ? '<a href="#tp-periods" data-tp-anchor>기간<b>' + (item.events || []).length + "</b></a>" : ""}</nav>`
    : "";

  return `
    <main class="tp-page game-page detail-page">
      <div class="tp-grid">
        <article class="tp-col">
          <section class="tp-box tp-note-detail">
            <div class="tp-note">
              <p class="tp-crumb"><a href="${escapeHTML(gameMeta.route)}">${escapeHTML(gameMeta.name)}</a> › <a href="${escapeHTML(listHref)}">${escapeHTML(displayNewsCategory(item))}</a></p>
              <div class="tp-note-meta">${tpIsImportant(item) ? '<span class="tp-tag gold">중요 업데이트</span>' : `<span class="tp-tag">${escapeHTML(displayNewsCategory(item))}</span>`}<span>${escapeHTML(item.date || "")} 게시${item.updatedAt ? ` · 수정 ${escapeHTML(formatDisplayDate(item.updatedAt))}` : ""}</span>
                <span class="tp-note-acts">
                  <button class="tp-btn" type="button" data-action="share-patch-summary" data-id="${escapeHTML(item.id)}">요약 복사</button>
                  <button class="tp-icon-btn ${bookmarked ? "saved" : ""}" type="button" data-action="bookmark" data-id="${escapeHTML(item.id)}" aria-label="${bookmarked ? "북마크 해제" : "북마크 저장"}" aria-pressed="${bookmarked}">${tpIcon("star")}</button>
                </span>
              </div>
              <h1>${escapeHTML(tpTitle(item))}</h1>
              ${lead ? `<p class="tp-lead">${tpLine(lead)}</p>` : ""}
              ${summaryRest.length ? `<ul class="tp-summary">${summaryRest.map((line) => `<li>${tpLine(line)}</li>`).join("")}</ul>` : ""}
              <div class="tp-coverage">${tpIcon("ok")}<span>원문 <b>${sections.length}개 파트</b>를 <b>${coverage}개 항목</b>으로 빠짐없이 정리했어요. 수치는 이전 → 이후로 표기했어요.</span><a class="tp-src" href="${escapeHTML(item.url)}" target="_blank" rel="noopener noreferrer">공식 원문 ${tpIcon("out")}</a></div>
              ${tpRenderChecks(tpChecks(item, sections, lookupIndex))}
            </div>
            ${tocHtml}
            ${secHtml}
            ${analysisLines.length ? `
              <section class="tp-sec" id="tp-analysis">
                <div class="tp-sec-h"><span class="tp-sec-ic">${tpIcon("check")}</span><h3>이용자가 챙길 점</h3></div>
                <div class="tp-sec-body"><ul class="tp-rows">${analysisLines.map((line) => `<li>${tpLine(line)}</li>`).join("")}</ul><a class="tp-btn" href="${tasksHref}">패치 후 할 일로 체크하기</a></div>
              </section>` : ""}
            ${hasComparison ? `<details class="tp-sec tp-compare"><summary><span class="tp-sec-ic">${tpIcon("history")}</span>이전 패치와 비교</summary><div class="tp-sec-body">${renderPatchComparison(item)}</div></details>` : ""}
            ${renderPeriodTable(item)}
          </section>
          <section class="tp-box tp-discuss">
            <div><strong>이 공지로 이야기해 보세요</strong><p>궁금한 점을 묻거나 체감 후기를 남기면 해당 파트에 연결돼요.</p></div>
            <div class="tp-discuss-acts"><a class="tp-btn" href="#/community/new?gameId=${encodeURIComponent(targetGameId)}&type=question&newsId=${encodeURIComponent(item.id)}">질문하기</a><a class="tp-btn ink" href="#/community/new?gameId=${encodeURIComponent(targetGameId)}&type=discussion&newsId=${encodeURIComponent(item.id)}">후기 쓰기</a></div>
          </section>
          <a class="tp-back" href="${escapeHTML(listHref)}">← ${escapeHTML(displayNewsCategory(item))} 목록</a>
        </article>
        <aside class="tp-col tp-rail tp-rail-detail">
          <section class="tp-box">
            <div class="tp-box-h"><h2>원문 근거</h2><span class="tp-r">${escapeHTML(item.updatedAt ? `수정 ${formatDisplayDate(item.updatedAt)}` : item.date || "")}</span></div>
            <div class="tp-ev">
              <div class="tp-okbox">${tpIcon("ok")}<span>${escapeHTML(displayNewsSource(item))} 원문을 ${escapeHTML(item.summaryModel ? "AI" : "자동")}로 정리했어요.</span></div>
              <div class="tp-ev-acts"><a class="tp-btn" href="${escapeHTML(item.url)}" target="_blank" rel="noopener noreferrer">원문 열기 ${tpIcon("out")}</a><button class="tp-btn" type="button" data-action="report" data-id="${escapeHTML(item.id)}">오류 제보</button></div>
            </div>
          </section>
          <section class="tp-box">
            <div class="tp-box-h"><h2>이 패치 관련 글</h2><span class="tp-r">${allPosts.length}</span></div>
            ${allPosts.length
              ? `<ol class="tp-rank">${allPosts.slice(0, 4).map((post) => `<li><a href="#/community/post/${encodeURIComponent(post.id)}"><span class="tp-rank-t">${escapeHTML(post.title)}</span><span class="tp-rank-s">추천 ${post.likesCount || 0} · 댓글 ${post.commentCount || 0}</span></a></li>`).join("")}</ol>`
              : `<div class="tp-empty"><p>아직 연결된 글이 없어요. 체감 후기나 궁금한 점을 먼저 남겨 보세요.</p></div>`}
            <div class="tp-rail-cta"><a class="tp-btn" href="#/community/new?gameId=${encodeURIComponent(targetGameId)}&type=question&newsId=${encodeURIComponent(item.id)}">질문하기</a><a class="tp-btn ink" href="#/community/new?gameId=${encodeURIComponent(targetGameId)}&type=discussion&newsId=${encodeURIComponent(item.id)}">후기 쓰기</a></div>
          </section>
          <div class="tp-col tp-rail-sticky">
          ${sections.length > 1 ? `
          <section class="tp-box">
            <div class="tp-box-h"><h2>노트 목차</h2><span class="tp-r">${coverage}개 항목</span></div>
            <nav class="tp-rail-toc" aria-label="노트 목차">
              ${sections.map((section, index) => `<button type="button" data-action="jump-to-section" data-section-index="${index}" data-spy="analysis-section-${index}">${tpIcon(areas[index].icon)}<span>${escapeHTML(areas[index].heading)}</span><b>${(section.importantDetails || []).length || ""}</b></button>`).join("")}
              ${analysisLines.length ? `<a href="#tp-analysis" data-tp-anchor data-spy="tp-analysis">${tpIcon("check")}<span>이용자가 챙길 점</span></a>` : ""}
              ${periods.length ? `<a href="#tp-periods" data-tp-anchor data-spy="tp-periods">${tpIcon("cal")}<span>기간 한눈에</span><b>${periods.length}</b></a>` : ""}
            </nav>
          </section>` : ""}
          ${activePeriods.length ? `
          <section class="tp-box">
            <div class="tp-box-h"><h2>남은 기간</h2><a class="tp-r" href="#tp-periods" data-tp-anchor>전체 ${periods.length}</a></div>
            <ul class="tp-dl">${activePeriods.slice(0, 3).map((period) => `<li><span class="tp-dday${period.status.days <= 3 ? " soon" : ""}">${escapeHTML(period.status.days === 0 ? "D-Day" : `D-${period.status.days}`)}</span><span class="tp-dl-t">${escapeHTML(period.title)}</span><span class="tp-dl-when">${escapeHTML(period.status.kind)}</span></li>`).join("")}</ul>
          </section>` : ""}
          </div>
        </aside>
      </div>
    </main>`;
}

document.addEventListener("click", (event) => {
  const anchor = event.target.closest?.("[data-tp-anchor]");
  if (!anchor) return;
  event.preventDefault();
  document.querySelector(anchor.getAttribute("href"))?.scrollIntoView({ behavior: "smooth", block: "start" });
});

// 노트 목차: 지금 읽는 파트 표시
let tpSpyFrame = 0;
window.addEventListener("scroll", () => {
  if (tpSpyFrame) return;
  tpSpyFrame = window.requestAnimationFrame(() => {
    tpSpyFrame = 0;
    const links = [...document.querySelectorAll(".tp-rail-toc [data-spy]")];
    if (!links.length) return;
    let current = "";
    for (const link of links) {
      const target = document.getElementById(link.dataset.spy);
      if (target && target.getBoundingClientRect().top < 140) current = link.dataset.spy;
    }
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 160) current = links[links.length - 1].dataset.spy;
    links.forEach((link) => link.classList.toggle("on", link.dataset.spy === current));
  });
}, { passive: true });

// ---------- 헤더: 팔로우한 게임 드롭다운 ----------
function renderGameMenu(portalGame) {
  const followed = followedGameIds();
  const mine = gameCatalog.filter((entry) => followed.includes(entry.id));
  const others = gameCatalog.filter((entry) => !followed.includes(entry.id));
  const current = portalGame || null;
  const status = (entry) => {
    if (entry.upcoming && entry.releaseDate) return `${releaseDateLabel(entry.releaseDate)} 출시`;
    const data = entry.id === "aion2" || entry.id === "dokkaebi-world" ? gameDataForGame(entry.id) : null;
    return data?.lastPatchDate ? `최근 패치 ${data.lastPatchDate}` : "커뮤니티";
  };
  const row = (entry) => `<a class="tp-gm-item" href="${escapeHTML(entry.route)}" role="menuitem" ${current?.id === entry.id ? 'aria-current="page"' : ""}><img src="${escapeHTML(entry.icon)}" alt="" /><span><strong>${escapeHTML(entry.displayTitle || entry.name)}</strong><small>${escapeHTML(status(entry))}</small></span>${current?.id === entry.id ? tpIcon("ok") : ""}</a>`;
  return `
    <div class="tp-gm">
      <button class="tp-gm-trigger" type="button" aria-haspopup="menu" aria-expanded="false" data-tp-gm>
        ${current ? `<img src="${escapeHTML(current.icon)}" alt="" /><span>${escapeHTML(current.name)}</span>` : `<span class="tp-gm-stack">${(mine.length ? mine : gameCatalog).slice(0, 3).map((entry) => `<img src="${escapeHTML(entry.icon)}" alt="" />`).join("")}</span><span>${mine.length ? "내 게임" : "게임 선택"}</span>`}
        <svg class="tp-i tp-gm-caret" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
      </button>
      <div class="tp-gm-panel" role="menu" aria-label="게임 선택">
        <div class="tp-gm-group"><span class="tp-gm-h">팔로우한 게임${mine.length ? ` ${mine.length}` : ""}</span>${mine.length ? mine.map(row).join("") : '<p class="tp-gm-empty">아직 팔로우한 게임이 없어요. 게임 채널에서 팔로우하면 여기에 모여요.</p>'}</div>
        ${others.length ? `<div class="tp-gm-group"><span class="tp-gm-h">다른 게임</span>${others.map(row).join("")}</div>` : ""}
        <a class="tp-gm-foot" href="#/">게임 찾기</a>
      </div>
    </div>`;
}

// 터치·키보드: 클릭으로 열고 닫기 (마우스는 hover로 열림)
document.addEventListener("click", (event) => {
  const trigger = event.target.closest?.("[data-tp-gm]");
  document.querySelectorAll(".tp-gm.open").forEach((menu) => {
    if (!trigger || menu !== trigger.parentElement) {
      menu.classList.remove("open");
      menu.querySelector("[data-tp-gm]")?.setAttribute("aria-expanded", "false");
    }
  });
  if (!trigger) return;
  const menu = trigger.parentElement;
  const open = menu.classList.toggle("open");
  trigger.setAttribute("aria-expanded", String(open));
});
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  document.querySelectorAll(".tp-gm.open").forEach((menu) => {
    menu.classList.remove("open");
    menu.querySelector("[data-tp-gm]")?.focus();
  });
});
