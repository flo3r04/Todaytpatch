const gameData = window.todaypatchGameData?.aion2 || {};
const dokkaebiGameData = window.todaypatchGameData?.["dokkaebi-world"] || {};
const newsItems = Array.isArray(gameData.newsItems) ? gameData.newsItems.map((item) => ({ ...item, gameId: item.gameId || "aion2" })) : [];
const dokkaebiNewsItems = Array.isArray(dokkaebiGameData.newsItems) ? dokkaebiGameData.newsItems.map((item) => ({ ...item, gameId: "dokkaebi-world" })) : [];
const allNewsItems = [...newsItems, ...dokkaebiNewsItems];
const patchBaseline = gameData.patchBaseline && typeof gameData.patchBaseline === "object" ? { ...gameData.patchBaseline, gameId: "aion2" } : null;
const dokkaebiPatchBaseline = dokkaebiGameData.patchBaseline && typeof dokkaebiGameData.patchBaseline === "object" ? { ...dokkaebiGameData.patchBaseline, gameId: "dokkaebi-world" } : null;
const game = { id: "aion2", name: "아이온2", aliases: "aion2 아이온2", icon: "./assets/aion2-logo.png", route: "#/aion2" };
const categories = ["전체", "공지", "업데이트", "CM 아지트"];
const dokkaebiCategories = ["전체", "공지", "업데이트", "이벤트"];
const gameCatalog = [
  game,
  { id: "dokkaebi-world", name: "도깨비의 세계", aliases: "도깨비의 세계 도깨비 dokkaebi dokev", icon: "./assets/dokkaebi-world.png", route: "#/game/dokkaebi-world" },
  { id: "temppal", name: "템빨", aliases: "템빨 오버기어드 temppal", displayTitle: "템빨: 오버기어드", icon: "./assets/temppal.png", route: "#/game/temppal", upcoming: true, releaseDate: "2026-11-26T00:00:00+09:00" },
];
const isAionNewsItem = (item) => (item?.gameId || game.id) === game.id;
const isDokkaebiNewsItem = (item) => item?.gameId === "dokkaebi-world";
const newsItemsForGame = (gameId) => (gameId === "dokkaebi-world" ? dokkaebiNewsItems : newsItems.filter(isAionNewsItem));
const gameDataForGame = (gameId) => (gameId === "dokkaebi-world" ? dokkaebiGameData : gameData);
const patchBaselineForGame = (gameId) => (gameId === "dokkaebi-world" ? dokkaebiPatchBaseline : patchBaseline);
const newsDetailHref = (item) => (item?.gameId === "dokkaebi-world"
  ? `#/game/dokkaebi-world/news/${encodeURIComponent(item.id)}`
  : `#/aion2/news/${encodeURIComponent(item.id)}`);
const newsHrefById = (id, gameId) => {
  const found = allNewsItems.find((entry) => entry.id === id);
  const resolvedGameId = gameId || found?.gameId || "aion2";
  return resolvedGameId === "dokkaebi-world"
    ? `#/game/dokkaebi-world/news/${encodeURIComponent(id)}`
    : `#/aion2/news/${encodeURIComponent(id)}`;
};
const isAionCmStory = (item) => isAionNewsItem(item)
  && (item.sourceKey === "cm-story" || item.category === "CM 이야기" || item.category === "CM 아지트");
const displayNewsCategory = (item) => isAionCmStory(item) ? "CM 아지트" : item.category;
const displayNewsSource = (item) => isAionCmStory(item)
  ? String(item.source || "아이온2 공식 CM 아지트").replace(/CM 이야기/g, "CM 아지트")
  : item.source;
const state = { filter: "전체", query: "", gameQuery: "", dokkaebiQuery: "", dokkaebiFilter: "전체", historyFilter: "전체", historyQuery: "", gameSearchFocused: false, notificationsOpen: false, tutorialStep: 0, tutorialShownInSession: false, calendarOffset: 0, chatOpen: false, chatMessages: [], detailTab: "sections", detailItemId: "", homeGameFilter: "all", homeFeedTab: "news", homeCommunityTab: "popular" };
const app = document.querySelector("#app");
let releaseCountdownTimer = null;
const syncedPreferenceKeys = {
  "todaypatch.followedGames": "followedGames",
  "todaypatch.bookmarks": "bookmarks",
  "todaypatch.readNews": "readNews",
  "todaypatch.watchKeywords": "watchKeywords",
  "todaypatch.usedCoupons": "usedCoupons",
  "todaypatch.tasks": "tasks",
  "todaypatch.userPosts": "userPosts",
  "todaypatch.recentGameSearches": "recentSearches",
  "todaypatch.theme": "theme",
  "todaypatch.skipTutorial": "skipTutorial",
};

function readStorage(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // The page remains usable when browser storage is disabled.
  }
  if (syncedPreferenceKeys[key]) window.todaypatchCommunity?.schedulePreferenceSync();
}

function getSyncedPreferences() {
  return {
    followedGames: readStorage("todaypatch.followedGames", []),
    bookmarks: readStorage("todaypatch.bookmarks", []),
    readNews: readStorage("todaypatch.readNews", []),
    watchKeywords: readStorage("todaypatch.watchKeywords", []),
    usedCoupons: readStorage("todaypatch.usedCoupons", []),
    tasks: readStorage("todaypatch.tasks", {}),
    userPosts: readStorage("todaypatch.userPosts", []),
    recentSearches: readStorage("todaypatch.recentGameSearches", []),
    theme: readStorage("todaypatch.theme", null),
    skipTutorial: readStorage("todaypatch.skipTutorial", null),
  };
}

function applySyncedPreferences(preferences) {
  const values = {
    "todaypatch.followedGames": Array.isArray(preferences.followedGames) ? preferences.followedGames : [],
    "todaypatch.bookmarks": Array.isArray(preferences.bookmarks) ? preferences.bookmarks : [],
    "todaypatch.readNews": Array.isArray(preferences.readNews) ? preferences.readNews : [],
    "todaypatch.watchKeywords": Array.isArray(preferences.watchKeywords) ? preferences.watchKeywords : [],
    "todaypatch.usedCoupons": Array.isArray(preferences.usedCoupons) ? preferences.usedCoupons : [],
    "todaypatch.tasks": preferences.tasks && typeof preferences.tasks === "object" && !Array.isArray(preferences.tasks) ? preferences.tasks : {},
    "todaypatch.userPosts": Array.isArray(preferences.userPosts) ? preferences.userPosts : [],
    "todaypatch.recentGameSearches": Array.isArray(preferences.recentSearches) ? preferences.recentSearches : [],
    "todaypatch.theme": preferences.theme === "dark" ? "dark" : "light",
    "todaypatch.skipTutorial": preferences.skipTutorial === true,
  };
  try {
    for (const [key, value] of Object.entries(values)) localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Keep the current tab usable if browser storage is unavailable.
  }
  applyTheme(values["todaypatch.theme"]);
  render();
}

function applyTheme(theme) {
  const safeTheme = theme === "dark" ? "dark" : "light";
  document.documentElement.dataset.theme = safeTheme;
  const themeColor = document.querySelector('meta[name="theme-color"]');
  if (themeColor) themeColor.content = safeTheme === "dark" ? "#0d1420" : "#f7f8f7";
}

applyTheme(readStorage("todaypatch.theme", "light"));

const savedTasks = () => readStorage("todaypatch.tasks", {});
const savedNews = () => readStorage("todaypatch.bookmarks", []);
const userPosts = () => {
  const posts = readStorage("todaypatch.userPosts", []);
  return Array.isArray(posts) ? posts.filter((post) => post && typeof post.id === "string" && typeof post.title === "string" && typeof post.body === "string") : [];
};
const readNews = () => {
  const ids = readStorage("todaypatch.readNews", []);
  return Array.isArray(ids) ? ids.filter((id) => typeof id === "string") : [];
};
const followedGameIds = () => readStorage("todaypatch.followedGames", []);
const recentGameSearches = () => {
  const searches = readStorage("todaypatch.recentGameSearches", []);
  return Array.isArray(searches) ? searches.filter((query) => typeof query === "string") : [];
};
const watchKeywords = () => {
  const list = readStorage("todaypatch.watchKeywords", []);
  return Array.isArray(list) ? list.filter((kw) => typeof kw === "string" && kw.trim()) : [];
};
const usedCoupons = () => {
  const list = readStorage("todaypatch.usedCoupons", []);
  return Array.isArray(list) ? list.filter((code) => typeof code === "string" && code.trim()) : [];
};
const isCouponUsed = (code) => usedCoupons().includes(String(code || "").toUpperCase());
function matchingWatchKeywordsForItem(item, keywords = watchKeywords()) {
  if (!item || !keywords.length) return [];
  const haystack = `${item.title || ""} ${item.summary || ""} ${item.analysis || ""} ${(item.keyPoints || []).join(" ")} ${(item.sections || []).map((s) => `${s.heading || ""} ${s.summary || ""} ${(s.importantDetails || []).join(" ")}`).join(" ")}`.toLocaleLowerCase("ko-KR");
  return keywords.filter((kw) => haystack.includes(kw.toLocaleLowerCase("ko-KR")));
}
function renderMaintenanceBanner(targetGameId) {
  const items = newsItemsForGame(targetGameId);
  const todayKey = localDateKey(new Date());
  const candidates = items
    .filter((item) => /점검/u.test(item.title || "") && !/완료|정상화/u.test(item.title || ""))
    .filter((item) => {
      const postedKey = String(item.postedAt || "").slice(0, 10);
      const daysDiff = postedKey ? Math.abs(calendarDaysUntil(postedKey) ?? 99) : 99;
      const hasUpcomingEvent = (item.events || []).some((ev) => {
        const d = calendarDaysUntil(ev.startAt || ev.endAt || ev.deadlineAt);
        return d !== null && d >= 0 && d <= 3;
      });
      return daysDiff <= 2 || hasUpcomingEvent;
    });
  const notice = candidates[0];
  if (!notice) return "";
  const timeHint = (notice.keyPoints || []).find((line) => /\d{1,2}:\d{2}|\d{1,2}시/u.test(line)) || notice.excerpt || "";
  return `<div class="maintenance-banner" role="status">
    <span class="maintenance-badge">점검 안내</span>
    <div class="maintenance-copy">
      <strong>${escapeHTML(notice.title)}</strong>
      ${timeHint ? `<small>${escapeHTML(String(timeHint).slice(0, 96))}</small>` : ""}
    </div>
    <a class="maintenance-link" href="${escapeHTML(newsDetailHref(notice))}">상세 보기 →</a>
  </div>`;
}
const isSaved = (id) => savedNews().includes(id);
const isRead = (id) => readNews().includes(id);
const isGameFollowed = (id) => followedGameIds().includes(id);
const storedNotifications = () => {
  const notifications = readStorage("todaypatch.notifications", []);
  return Array.isArray(notifications) ? notifications.filter((item) => item && typeof item.id === "string" && typeof item.title === "string") : [];
};

function knownNewsByGame() {
  const known = readStorage("todaypatch.knownNewsByGame", {});
  return known && typeof known === "object" && !Array.isArray(known) ? known : {};
}

function rememberCurrentGameNews(gameId) {
  if (gameId !== game.id && gameId !== "dokkaebi-world") return;
  const known = knownNewsByGame();
  const items = newsItemsForGame(gameId);
  known[gameId] = [...new Set([...(Array.isArray(known[gameId]) ? known[gameId] : []), ...items.map((item) => item.id)])].slice(-1000);
  writeStorage("todaypatch.knownNewsByGame", known);
}

function notifyBrowserOfNewPosts(items) {
  if (!readStorage("todaypatch.browserNotifications", false) || !("Notification" in window) || Notification.permission !== "granted" || !items.length) return;
  const latest = items[0];
  const isCalendarAlert = latest.category === "기간 알림";
  const targetMeta = gameCatalog.find((entry) => entry.id === latest.gameId) || game;
  try {
    const notification = new Notification(isCalendarAlert ? `${targetMeta.name} 일정 알림` : `${targetMeta.name} 새 소식`, {
      body: latest.body || (items.length > 1 ? `${latest.title} 외 ${items.length - 1}건` : latest.title),
      icon: targetMeta.icon || "./assets/aion2-logo.png",
      tag: isCalendarAlert ? `todaypatch-${targetMeta.id}-calendar` : `todaypatch-${targetMeta.id}-news`,
    });
    notification.onclick = () => {
      window.focus();
      window.location.hash = newsHrefById(latest.newsId || latest.id, latest.gameId);
      notification.close();
    };
  } catch {
    // In-app notifications remain available when desktop notifications are unavailable.
  }
}

function syncFollowedNewsNotifications() {
  const followed = new Set(followedGameIds());
  const trackedGames = ["aion2", "dokkaebi-world"].filter((id) => followed.has(id));
  if (!trackedGames.length) return;
  const known = knownNewsByGame();
  const newPosts = [];
  for (const gid of trackedGames) {
    const currentItems = newsItemsForGame(gid);
    const currentIds = currentItems.map((item) => item.id);
    if (!Array.isArray(known[gid])) {
      known[gid] = [...new Set(currentIds)].slice(-1000);
      continue;
    }
    const knownIds = new Set(known[gid]);
    for (const item of currentItems) {
      if (!knownIds.has(item.id)) newPosts.push({ ...item, gameId: gid });
    }
    known[gid] = [...new Set([...known[gid], ...currentIds])].slice(-1000);
  }
  writeStorage("todaypatch.knownNewsByGame", known);
  if (!newPosts.length) return;

  const notifications = storedNotifications();
  const existingIds = new Set(notifications.map((item) => item.id));
  const userKeywords = watchKeywords();
  const added = newPosts.filter((item) => !existingIds.has(item.id)).map((item) => {
    const matched = matchingWatchKeywordsForItem(item, userKeywords);
    return {
      id: item.id,
      gameId: item.gameId,
      title: matched.length ? `[관심: ${matched[0]}] ${item.title}` : item.title,
      category: displayNewsCategory(item),
      date: item.date,
      url: item.url,
      createdAt: new Date().toISOString(),
      read: false,
    };
  });
  if (!added.length) return;
  writeStorage("todaypatch.notifications", [...added, ...notifications].slice(0, 100));
  notifyBrowserOfNewPosts(added);
}

function calendarDaysUntil(value) {
  const key = eventDateKey(value);
  if (!key) return null;
  const [year, month, day] = key.split("-").map(Number);
  const today = localDateKey(new Date()).split("-").map(Number);
  return Math.round((Date.UTC(year, month - 1, day) - Date.UTC(today[0], today[1] - 1, today[2])) / 86400000);
}

function syncCalendarNotifications() {
  const followed = followedGameIds();
  if (!followed.includes(game.id) && !followed.includes("dokkaebi-world")) return;
  const notifications = storedNotifications();
  const existingIds = new Set(notifications.map((item) => item.id));
  const added = [];
  for (const event of dashboardCalendarEvents()) {
    const target = event.deadlineAt || event.endAt;
    const daysUntil = calendarDaysUntil(target);
    if (daysUntil === null || daysUntil < 0 || daysUntil > 7) continue;
    const reminderKey = daysUntil === 0 ? "today" : daysUntil === 1 ? "tomorrow" : "week";
    const id = `calendar-${event.newsId}-${eventDateKey(target)}-${reminderKey}`;
    if (existingIds.has(id)) continue;
    const deadlineLabel = event.deadlineAt ? "마감" : "종료";
    const timeLabel = daysUntil === 0 ? `오늘 ${deadlineLabel}` : daysUntil === 1 ? `내일 ${deadlineLabel}` : `${daysUntil}일 후 ${deadlineLabel}`;
    const body = event.conditions.slice(0, 2).join(" · ") || event.reward || event.details || formatEventDate(target);
    added.push({
      id,
      newsId: event.newsId,
      gameId: event.gameId,
      title: `${event.title} · ${timeLabel}`,
      category: "기간 알림",
      date: formatEventDate(target),
      body,
      url: event.url,
      createdAt: new Date().toISOString(),
      read: false,
    });
    existingIds.add(id);
  }
  if (!added.length) return;
  writeStorage("todaypatch.notifications", [...added, ...notifications].slice(0, 100));
  notifyBrowserOfNewPosts(added);
}

function markNewsAsRead(id) {
  if (!id || isRead(id)) return;
  writeStorage("todaypatch.readNews", [...readNews(), id]);
}

function rememberGameSearch(query) {
  const normalizedQuery = String(query || "").trim();
  if (!normalizedQuery) return;
  const searches = recentGameSearches().filter((item) => item.toLocaleLowerCase("ko-KR") !== normalizedQuery.toLocaleLowerCase("ko-KR"));
  writeStorage("todaypatch.recentGameSearches", [normalizedQuery, ...searches].slice(0, 5));
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character]);
}

function formatDisplayDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "날짜 정보 없음";
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const part = (type) => parts.find((item) => item.type === type)?.value;
  return `${part("year")}. ${part("month")}. ${part("day")}.`;
}

function currentRoute() {
  return window.location.hash || "#/";
}

function routeParts(route = currentRoute()) {
  return route.replace(/^#\/?/, "").split("?")[0].split("/").filter(Boolean);
}

function dokkaebiRouteCategory(route = currentRoute()) {
  return ({ notices: "공지", updates: "업데이트", events: "이벤트", guides: "이벤트" })[routeParts(route)[2]] || "전체";
}

function routeKind(route = currentRoute()) {
  const parts = routeParts(route);
  if (!parts.length) return "home";
  if (parts[0] === "dashboard") return "dashboard";
  if (parts[0] === "settings") return "settings";
  if (parts[0] === "feedback") return "feedback";
  if (parts[0] === "community") {
    if (parts[1] === "new") return "community-new";
    if (parts[1] === "post" && parts[2]) return "community-detail";
    if (parts[1] === "moderation") return "community-moderation";
    return "community";
  }
  if (parts[0] === "game" && gameCatalog.some((item) => item.id === parts[1])) {
    if (parts[1] === "dokkaebi-world") {
      if (parts[2] === "news" && parts[3]) return "dokkaebi-detail";
      if (parts[2] === "tasks") return "dokkaebi-tasks";
      if (parts[2] === "bookmarks") return "dokkaebi-bookmarks";
      if (parts[2] === "history") return "dokkaebi-history";
      return "dokkaebi-hub";
    }
    return "game-hub";
  }
  if (parts[0] === "aion2") {
    if (parts[1] === "news" && parts[2]) return "detail";
    if (["news", "notices", "updates", "cm-stories", "tasks", "bookmarks", "history"].includes(parts[1])) return parts[1];
    return "game-home";
  }
  return "home";
}

function detailId() {
  const parts = routeParts();
  if (parts[0] === "game" && parts[1] === "dokkaebi-world" && parts[2] === "news") return parts[3];
  return parts[0] === "aion2" ? parts[2] : undefined;
}

function renderNotificationControl() {
  const notifications = storedNotifications().filter((item) => !/CM 이야기|CM 아지트/u.test(item.category || "") || item.gameId === game.id);
  const communityNotificationCount = window.todaypatchCommunity?.unreadNotificationCount() || 0;
  const unreadCount = notifications.filter((item) => !item.read).length + communityNotificationCount;
  const browserSupported = "Notification" in window;
  const browserPermission = browserSupported ? Notification.permission : "unsupported";
  const browserEnabled = readStorage("todaypatch.browserNotifications", false);
  const browserSetting = !browserSupported
    ? `<span class="notification-setting-note">이 브라우저는 데스크톱 알림을 지원하지 않습니다.</span>`
    : browserPermission === "denied"
      ? `<span class="notification-setting-note">브라우저 설정에서 알림 권한을 허용해 주세요.</span>`
      : `<button class="notification-setting-button" type="button" data-action="toggle-browser-notifications">브라우저 알림 ${browserEnabled ? "끄기" : "켜기"}</button>`;
  const communityItems = window.todaypatchCommunity?.renderNotificationItems() || "";
  const list = notifications.length || communityItems
    ? `<div class="notification-list">${notifications.slice(0, 30).map((item) => {
      const newsId = item.newsId || item.id;
      const found = allNewsItems.find((news) => news.id === newsId);
      const href = found ? newsDetailHref(found) : item.url;
      const target = found ? "" : 'target="_blank" rel="noopener noreferrer"';
      const notificationCategory = String(item.category || "새 소식").replace(/CM 이야기/g, "CM 아지트");
      const targetGameName = gameCatalog.find((entry) => entry.id === item.gameId)?.name || item.gameId || game.name;
      return `<a class="notification-item ${item.read ? "read" : "unread"}" href="${escapeHTML(href)}" ${target} data-action="open-notification" data-id="${escapeHTML(item.id)}"><span class="notification-dot" aria-hidden="true"></span><span class="notification-copy"><strong>${escapeHTML(item.title)}</strong><small>${escapeHTML(targetGameName)} · ${escapeHTML(notificationCategory)} · ${escapeHTML(item.date || "")}</small>${item.body ? `<small>${escapeHTML(item.body)}</small>` : ""}</span></a>`;
    }).join("")}${communityItems}</div>`
    : `<div class="notification-empty"><strong>새 알림이 없습니다.</strong><p>팔로우한 게임의 새 소식과 커뮤니티 반응 알림이 여기에 표시됩니다.</p></div>`;

  return `<div class="notification-wrap">
    <button id="notification-toggle" class="notification-toggle" type="button" data-action="toggle-notifications" aria-label="알림${unreadCount ? `, 읽지 않은 알림 ${unreadCount}개` : ""}" aria-expanded="${state.notificationsOpen}" title="알림">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 9a6 6 0 0 0-12 0c0 7-2.5 7-2.5 9h17C20.5 16 18 16 18 9Zm-8.2 12h4.4"/></svg>
      <span class="notification-count" ${unreadCount ? "" : "hidden"}>${unreadCount > 99 ? "99+" : unreadCount}</span>
    </button>
    <section class="notification-popover" aria-label="알림 목록" ${state.notificationsOpen ? "" : "hidden"}>
      <div class="notification-heading"><h2>알림</h2><button type="button" data-action="mark-all-notifications-read" ${unreadCount ? "" : "disabled"}>모두 읽음</button></div>
      <div class="notification-settings"><span>새 소식을 브라우저에서도 알림</span>${browserSetting}</div>
      ${list}
    </section>
  </div>`;
}

function activePortalGame(kind = routeKind()) {
  if (["home", "dashboard", "settings", "feedback"].includes(kind)) return null;
  const parts = routeParts();
  if (kind.startsWith("community")) {
    const queryGameId = new URLSearchParams(currentRoute().split("?")[1] || "").get("gameId");
    if (queryGameId) return gameCatalog.find((entry) => entry.id === queryGameId) || game;
    const postGameId = window.todaypatchCommunity?.getActiveGameId?.();
    if (postGameId) return gameCatalog.find((entry) => entry.id === postGameId) || game;
    return game;
  }
  if (parts[0] === "game" && parts[1]) {
    return gameCatalog.find((entry) => entry.id === parts[1]) || null;
  }
  return game;
}

function renderGamePortalSidebar(portalGame, kind) {
  if (!portalGame) return "";
  const followed = isGameFollowed(portalGame.id);
  const currentParts = routeParts();
  const params = new URLSearchParams(currentRoute().split("?")[1] || "");
  const isCommunityRoute = kind.startsWith("community");
  const commType = isCommunityRoute ? (params.get("type") || "") : "";
  const commSort = isCommunityRoute ? (params.get("sort") || "") : "";
  const detailItem = kind === "detail" ? newsItems.find((item) => item.id === detailId()) : null;
  const activeDetailRoute = { notice: "notices", update: "updates", "cm-story": "cm-stories" }[detailItem?.sourceKey];

  const aionCountAll = newsItems.filter(isAionNewsItem).length;
  const aionCountNotice = newsItems.filter((item) => isAionNewsItem(item) && item.sourceKey === "notice").length;
  const aionCountUpdate = newsItems.filter((item) => isAionNewsItem(item) && item.sourceKey === "update").length;
  const aionCountCm = newsItems.filter(isAionCmStory).length;

  let officialLinks = [];
  if (portalGame.id === "aion2") {
    officialLinks = [
      { label: "전체 소식", href: "#/aion2", count: aionCountAll, active: kind === "game-home" || kind === "news" },
      { label: "공지", href: "#/aion2/notices", count: aionCountNotice, active: kind === "notices" || (kind === "detail" && activeDetailRoute === "notices") },
      { label: "업데이트", href: "#/aion2/updates", count: aionCountUpdate, active: kind === "updates" || (kind === "detail" && activeDetailRoute === "updates") },
      { label: "CM 아지트", href: "#/aion2/cm-stories", count: aionCountCm, active: kind === "cm-stories" || (kind === "detail" && activeDetailRoute === "cm-stories") },
    ];
  } else if (portalGame.id === "dokkaebi-world") {
    const seg = currentParts[2] || "";
    const dokkaebiDetail = kind === "dokkaebi-detail" ? dokkaebiNewsItems.find((item) => item.id === detailId()) : null;
    const dokkaebiDetailSeg = { notice: "notices", update: "updates", event: "events" }[dokkaebiDetail?.sourceKey];
    const dokCountNotice = dokkaebiNewsItems.filter((item) => item.sourceKey === "notice").length;
    const dokCountUpdate = dokkaebiNewsItems.filter((item) => item.sourceKey === "update").length;
    const dokCountEvent = dokkaebiNewsItems.filter((item) => item.sourceKey === "event").length;
    officialLinks = [
      { label: "전체 소식", href: "#/game/dokkaebi-world", count: dokkaebiNewsItems.length, active: kind === "dokkaebi-hub" && (!seg || seg === "news") },
      { label: "공지", href: "#/game/dokkaebi-world/notices", count: dokCountNotice, active: (kind === "dokkaebi-hub" && seg === "notices") || (kind === "dokkaebi-detail" && dokkaebiDetailSeg === "notices") },
      { label: "업데이트", href: "#/game/dokkaebi-world/updates", count: dokCountUpdate, active: (kind === "dokkaebi-hub" && seg === "updates") || (kind === "dokkaebi-detail" && dokkaebiDetailSeg === "updates") },
      { label: "이벤트", href: "#/game/dokkaebi-world/events", count: dokCountEvent, active: (kind === "dokkaebi-hub" && seg === "events") || (kind === "dokkaebi-detail" && dokkaebiDetailSeg === "events") },
    ];
  } else {
    officialLinks = [
      { label: "게임 개요", href: portalGame.route, active: kind === "game-hub" },
    ];
  }

  const gid = encodeURIComponent(portalGame.id);
  const communityLinks = [
    { label: "전체 게시판", href: `#/community?gameId=${gid}`, active: kind === "community" && !commType && commSort !== "popular" },
    { label: "인기 게시글", href: `#/community?gameId=${gid}&sort=popular`, active: kind === "community" && !commType && commSort === "popular" },
    { label: "자유게시판", href: `#/community?gameId=${gid}&type=free`, active: kind === "community" && commType === "free" },
    { label: "정보 게시판", href: `#/community?gameId=${gid}&type=info`, active: kind === "community" && commType === "info" },
    { label: "공략 게시판", href: `#/community?gameId=${gid}&type=guide`, active: kind === "community" && commType === "guide" },
    { label: "질문 · 답변", href: `#/community?gameId=${gid}&type=question`, active: kind === "community" && commType === "question" },
    { label: "밸런스 · 토론", href: `#/community?gameId=${gid}&type=discussion`, active: kind === "community" && commType === "discussion" },
  ];

  const toolLinks = portalGame.id === "aion2"
    ? [
      { label: "패치 변경 히스토리", href: "#/aion2/history", active: kind === "history" },
      { label: "패치 후 할 일", href: "#/aion2/tasks", active: kind === "tasks" },
      { label: "저장한 북마크", href: "#/aion2/bookmarks", active: kind === "bookmarks" },
      { label: "내 대시보드", href: "#/dashboard", active: false },
      { label: "불편 · 건의하기", href: "#/feedback", active: false },
    ]
    : portalGame.id === "dokkaebi-world"
      ? [
        { label: "패치 변경 히스토리", href: "#/game/dokkaebi-world/history", active: kind === "dokkaebi-history" },
        { label: "패치 후 할 일", href: "#/game/dokkaebi-world/tasks", active: kind === "dokkaebi-tasks" },
        { label: "저장한 북마크", href: "#/game/dokkaebi-world/bookmarks", active: kind === "dokkaebi-bookmarks" },
        { label: "내 대시보드", href: "#/dashboard", active: false },
        { label: "불편 · 건의하기", href: "#/feedback", active: false },
      ]
      : [
        { label: "내 대시보드", href: "#/dashboard", active: false },
        { label: "불편 · 건의하기", href: "#/feedback", active: false },
        { label: "게임 찾기", href: "#/", active: false },
      ];

  const statusText = portalGame.id === "aion2"
    ? `최근 패치 ${gameData.lastPatchDate || ""}`
    : portalGame.id === "dokkaebi-world"
      ? (dokkaebiGameData.lastPatchDate ? `최근 패치 ${dokkaebiGameData.lastPatchDate}` : "공식 포럼 연동")
      : portalGame.upcoming
        ? `${releaseDateLabel(portalGame.releaseDate)} 출시 예정`
        : "게임 허브";

  const renderNavItem = (item) => `<a class="portal-nav-link ${item.active ? "active" : ""}" href="${item.href}" ${item.active ? 'aria-current="page"' : ""}><span>${escapeHTML(item.label)}</span>${typeof item.count === "number" ? `<em class="portal-nav-count">${item.count}</em>` : ""}</a>`;

  return `
    <aside class="portal-sidebar" id="portal-sidebar" aria-label="${escapeHTML(portalGame.name)} 플랫폼 메뉴">
      <div class="portal-game-card">
        <a class="portal-game-identity" href="${escapeHTML(portalGame.route)}">
          <img src="${escapeHTML(portalGame.icon)}" alt="" />
          <span>
            <strong>${escapeHTML(portalGame.displayTitle || portalGame.name)}</strong>
            <small>${escapeHTML(statusText)}</small>
          </span>
        </a>
        <button class="game-follow-button portal-follow-btn ${followed ? "following" : ""}" type="button" data-action="${followed ? "toggle-follow" : "follow-game"}" data-game-id="${escapeHTML(portalGame.id)}" aria-pressed="${followed}">${followed ? "팔로우 중" : "+ 팔로우"}</button>
      </div>
      <nav class="portal-nav-group" aria-label="공식 소식">
        <span class="portal-nav-heading">공식 소식</span>
        ${officialLinks.map(renderNavItem).join("")}
      </nav>
      <nav class="portal-nav-group" aria-label="커뮤니티 게시판">
        <div class="portal-nav-heading-row">
          <span class="portal-nav-heading">커뮤니티</span>
          <a class="portal-nav-write" href="#/community/new?gameId=${gid}">+ 글쓰기</a>
        </div>
        ${communityLinks.map(renderNavItem).join("")}
      </nav>
      <nav class="portal-nav-group" aria-label="편의 기능">
        <span class="portal-nav-heading">정보 · 도구</span>
        ${toolLinks.map(renderNavItem).join("")}
      </nav>
      <div class="portal-nav-group portal-game-switcher" aria-label="다른 게임으로 이동">
        <span class="portal-nav-heading">다른 게임</span>
        <div class="portal-switcher-list">
          ${gameCatalog.map((entry) => `<a class="portal-switcher-item ${entry.id === portalGame.id ? "active" : ""}" href="${escapeHTML(entry.route)}"><img src="${escapeHTML(entry.icon)}" alt="" /><span>${escapeHTML(entry.name)}</span></a>`).join("")}
        </div>
      </div>
    </aside>`;
}

function renderHeader() {
  const kind = routeKind();
  const portalGame = activePortalGame(kind);
  const inGame = Boolean(portalGame);
  const isDark = document.documentElement.dataset.theme === "dark";
  const themeLabel = isDark ? "라이트 모드" : "다크 모드";
  const themeIcon = isDark
    ? '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/></svg>'
    : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.4 15.2A8.5 8.5 0 0 1 8.8 3.6 8.7 8.7 0 1 0 20.4 15.2Z"/></svg>';

  return `
    <header class="site-header ${inGame ? "in-portal" : ""}">
      <div class="header-inner">
        <a class="brand" href="#/" aria-label="오늘의 패치 메인으로 이동">
          <span class="brand-mark" aria-hidden="true"><span></span><span></span><span></span></span>
          <span>오늘의 패치</span>
        </a>
        ${inGame ? `<a class="header-game" href="${escapeHTML(portalGame.route)}"><span class="header-divider" aria-hidden="true"></span><img class="header-game-icon" src="${escapeHTML(portalGame.icon)}" alt="" /><span>${escapeHTML(portalGame.displayTitle || portalGame.name)}</span></a>
          <button class="mobile-menu-button" data-action="mobile-menu" aria-label="게임 메뉴 열기" aria-controls="portal-sidebar" aria-expanded="false">☰</button>` : ""}
        <div class="header-controls ${inGame ? "in-game" : ""}">
          <button class="theme-toggle" type="button" data-action="toggle-theme" aria-label="${themeLabel}로 전환" title="${themeLabel}로 전환">${themeIcon}<span>${themeLabel}</span></button>
          ${renderNotificationControl()}
          <div class="my-page-wrap">
            <button id="my-page-toggle" class="my-page-toggle ${["dashboard", "bookmarks", "tasks", "settings", "feedback"].includes(kind) ? "active" : ""}" type="button" data-action="toggle-my-page" aria-label="마이페이지 메뉴" aria-controls="my-page-menu" aria-expanded="false" title="마이페이지">
              <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.2"/><path d="M5.5 20c.7-3.2 3-5 6.5-5s5.8 1.8 6.5 5"/></svg><span>마이페이지</span>
            </button>
            <section id="my-page-menu" class="my-page-menu" aria-label="마이페이지" hidden>
              <div class="my-page-menu-heading"><span class="page-eyebrow">MY TODAYPATCH</span><strong>마이페이지</strong></div>
              <nav class="my-page-links" aria-label="내 기능">
                <a class="${kind === "dashboard" ? "active" : ""}" href="#/dashboard">내 대시보드</a>
                <a class="${kind === "bookmarks" ? "active" : ""}" href="#/aion2/bookmarks">북마크</a>
                <a class="${kind === "tasks" ? "active" : ""}" href="#/aion2/tasks">패치 후 할 일</a>
                <a class="${kind === "settings" ? "active" : ""}" href="#/settings">설정</a>
                <a class="${kind === "feedback" ? "active" : ""}" href="#/feedback">불편 · 건의하기</a>
                <button type="button" data-action="open-tutorial">이용 방법</button>
              </nav>
              <div class="my-page-account">${window.todaypatchCommunity?.renderAccountControl() || ""}</div>
            </section>
          </div>
        </div>
      </div>
    </header>`;
}

function homeFollowedCatalogIds() {
  const catalogIds = new Set(gameCatalog.map((entry) => entry.id));
  return followedGameIds().filter((id) => catalogIds.has(id));
}

function homeActiveGameIds() {
  const followed = homeFollowedCatalogIds();
  if (!followed.length) return [];
  if (state.homeGameFilter !== "all" && followed.includes(state.homeGameFilter)) return [state.homeGameFilter];
  return followed;
}

function homeGameMeta(gameId) {
  return gameCatalog.find((entry) => entry.id === gameId) || game;
}

function homeOfficialNewsPool(allowedGameIds) {
  const allowed = new Set(allowedGameIds);
  const items = [];
  if (allowed.has(game.id)) {
    for (const item of newsItems.filter(isAionNewsItem)) {
      items.push({
        ...item,
        gameId: game.id,
        gameName: game.name,
        displayCategory: displayNewsCategory(item),
        href: `#/aion2/news/${encodeURIComponent(item.id)}`,
      });
    }
  }
  if (allowed.has("dokkaebi-world")) {
    for (const item of dokkaebiNewsItems) {
      items.push({
        ...item,
        gameId: "dokkaebi-world",
        gameName: "도깨비의 세계",
        displayCategory: item.category,
        href: `#/game/dokkaebi-world/news/${encodeURIComponent(item.id)}`,
      });
    }
  }
  return items.sort((left, right) => String(right.postedAt || "").localeCompare(String(left.postedAt || "")));
}

function homeActiveCoupons(allowedGameIds) {
  const allowed = new Set(allowedGameIds);
  const seen = new Set();
  const coupons = [];
  for (const item of allNewsItems) {
    const gid = item.gameId || game.id;
    if (!allowed.has(gid)) continue;
    const gameMeta = gameCatalog.find((entry) => entry.id === gid) || game;
    const lines = [
      ...(Array.isArray(item.keyPoints) ? item.keyPoints : []),
      ...(Array.isArray(item.sections) ? item.sections.flatMap((section) => section.importantDetails || []) : []),
    ];
    for (const line of lines) {
      const match = String(line || "").match(/쿠폰\s*코드\s*[:：]\s*([A-Za-z0-9_-]{4,32})/u);
      if (!match) continue;
      const code = match[1].toUpperCase();
      if (seen.has(code)) continue;
      seen.add(code);
      coupons.push({
        code,
        gameId: gid,
        gameName: gameMeta.name,
        newsId: item.id,
        href: newsDetailHref(item),
        title: item.title,
      });
    }
  }
  return coupons.slice(0, 2);
}

function homeUpcomingDeadlines(allowedGameIds) {
  const allowed = new Set(allowedGameIds);
  const events = allNewsItems.flatMap((item) => {
    const gameId = item.gameId || game.id;
    if (!allowed.has(gameId)) return [];
    const explicit = Array.isArray(item.events) ? item.events.map((event, index) => normalizeArticleEvent(event, item, index)).filter(Boolean) : [];
    return explicit.length ? explicit : legacyCalendarEvents(item);
  });
  const upcoming = [];
  for (const event of events) {
    const target = event.deadlineAt || event.endAt || event.startAt;
    const daysUntil = calendarDaysUntil(target);
    if (daysUntil === null || daysUntil < 0) continue;
    upcoming.push({
      ...event,
      targetDate: target,
      daysUntil,
      kindLabel: event.deadlineAt ? "마감" : event.endAt ? "종료" : "시작",
    });
  }
  return upcoming.sort((left, right) => left.daysUntil - right.daysUntil || left.targetDate.localeCompare(right.targetDate)).slice(0, 3);
}

function homeGuideEntries(allowedGameIds) {
  const allowed = new Set(allowedGameIds);
  const guideHeadingPattern = /공략|가이드|방법|경로|설정|세팅|스킬|직업|성장|육성/u;
  const storedCounts = readStorage("todaypatch.articleViews", {});
  const viewCounts = storedCounts && typeof storedCounts === "object" && !Array.isArray(storedCounts) ? storedCounts : {};
  const entries = [];
  for (const item of allNewsItems) {
    if (!allowed.has(item.gameId || game.id)) continue;
    const sections = Array.isArray(item.sections) ? item.sections : [];
    const matchedSection = sections
      .map((section, index) => ({ section, index }))
      .filter(({ section }) => section && typeof section === "object"
        && guideHeadingPattern.test(`${section.heading || ""} ${section.summary || ""} ${(section.importantDetails || []).join(" ")}`))
      .sort((left, right) => {
        const scoreOf = (section) => (`${section.heading || ""} ${section.summary || ""} ${(section.importantDetails || []).join(" ")}`.match(/공략|가이드|방법|스킬|세팅|경로/gu) || []).length;
        return scoreOf(right.section) - scoreOf(left.section);
      })[0];
    const isGuidePost = /공략|가이드/u.test(`${item.title || ""} ${item.category || ""}`);
    if (!matchedSection && !isGuidePost) continue;
    const details = Array.isArray(matchedSection?.section.importantDetails) ? matchedSection.section.importantDetails : [];
    const viewScore = Math.min(20, Number(viewCounts[item.id]) || 0) * 2;
    entries.push({
      item,
      sectionIndex: matchedSection ? matchedSection.index : null,
      title: matchedSection?.section.heading || item.title,
      description: matchedSection?.section.summary || details[0] || item.summary || item.excerpt || "",
      score: viewScore + Number(isSaved(item.id)) * 4 + Number(isRead(item.id)),
    });
  }
  return entries.sort((left, right) => right.score - left.score || String(right.item.postedAt || "").localeCompare(String(left.item.postedAt || ""))).slice(0, 6);
}

function renderHomeUtilityStrip(allowedGameIds, showGameName = false) {
  const coupons = homeActiveCoupons(allowedGameIds);
  const deadlines = homeUpcomingDeadlines(allowedGameIds);
  if (!coupons.length && !deadlines.length) return "";
  const couponPart = coupons.map((coupon) => {
    const used = isCouponUsed(coupon.code);
    return `
    <div class="bento-utility-coupon ${used ? "is-used" : ""}">
      <span class="home-coupon-label">쿠폰</span>
      <code>${escapeHTML(coupon.code)}</code>
      <button type="button" class="coupon-copy-button" data-action="copy-coupon" data-code="${escapeHTML(coupon.code)}">복사</button>
      <button type="button" class="coupon-used-button ${used ? "active" : ""}" data-action="toggle-coupon-used" data-code="${escapeHTML(coupon.code)}" aria-pressed="${used}">${used ? "사용 완료 ✓" : "사용 체크"}</button>
      <a class="home-coupon-link" href="${escapeHTML(coupon.href || newsHrefById(coupon.newsId, coupon.gameId))}">안내 ↗</a>
    </div>`;
  }).join("");
  const deadlinePart = deadlines.length
    ? `<div class="bento-utility-deadlines">${deadlines.map((event) => {
        const dday = event.daysUntil === 0 ? "D-Day" : `D-${event.daysUntil}`;
        const urgentClass = event.daysUntil <= 3 ? " urgent" : "";
        return `<a class="bento-deadline-chip" href="${escapeHTML(newsHrefById(event.newsId, event.gameId))}" title="${escapeHTML(`${showGameName ? `${event.gameName} · ` : ""}${event.title} (${formatEventDate(event.targetDate)} ${event.kindLabel})`)}">
          <span class="home-dday-badge${urgentClass}">${dday}</span>
          <span>${escapeHTML(event.title)}</span>
        </a>`;
      }).join("")}<a class="bento-calendar-link" href="#/dashboard">캘린더 →</a></div>`
    : "";
  return `<section class="home-utility-strip" aria-label="쿠폰 및 마감 임박 일정">${couponPart}${deadlinePart}</section>`;
}

function renderHomeFeedHub(followedIds, allowedGameIds, showGameName) {
  if (!followedIds.length) {
    return `
      <section class="home-content-panel home-feed-hub" aria-labelledby="home-feed-hub-heading">
        <div class="home-hub-header">
          <div>
            <h2 id="home-feed-hub-heading">팔로우한 게임 피드</h2>
            <p class="home-hub-sub">관심 게임을 팔로우하면 해당 게임의 소식·커뮤니티·공략만 이곳에 모아 보여드립니다.</p>
          </div>
        </div>
        <div class="home-quick-follow-grid">
          ${gameCatalog.map((item) => `
            <div class="home-quick-follow-card">
              <a class="home-quick-follow-link" href="${escapeHTML(item.route)}">
                <img src="${escapeHTML(item.icon)}" alt="" />
                <span><strong>${escapeHTML(item.displayTitle || item.name)}</strong><small>${item.upcoming ? `${escapeHTML(releaseDateLabel(item.releaseDate))} 출시 예정` : (item.id === game.id || item.id === "dokkaebi-world") ? "공식 패치 · AI 요약 · 커뮤니티" : "게임 허브 · 커뮤니티"}</small></span>
              </a>
              <button type="button" class="game-follow-button" data-action="toggle-follow" data-game-id="${escapeHTML(item.id)}">팔로우</button>
            </div>`).join("")}
        </div>
      </section>`;
  }

  const newsPool = homeOfficialNewsPool(allowedGameIds);
  const guides = homeGuideEntries(allowedGameIds);
  const communityCount = window.todaypatchCommunity?.homeFeedCount?.(allowedGameIds) || 0;
  const popularCommunityPosts = window.todaypatchCommunity?.getPopularPosts?.({ gameIds: allowedGameIds, limit: 6 }) || [];
  const popularGuidePosts = window.todaypatchCommunity?.getPopularPosts?.({ gameIds: allowedGameIds, type: "guide", limit: 6 }) || [];
  const activeTab = ["news", "popular", "guides", "community"].includes(state.homeFeedTab) ? state.homeFeedTab : "news";
  const writeGameId = allowedGameIds[0] || "aion2";
  const moreNewsHref = allowedGameIds.length === 1 && allowedGameIds[0] !== game.id
    ? homeGameMeta(allowedGameIds[0]).route
    : "#/aion2/news";
  const popularBoardHref = `#/community?gameId=${encodeURIComponent(writeGameId)}&sort=popular`;
  const guideBoardHref = `#/community?gameId=${encodeURIComponent(writeGameId)}&type=guide&sort=popular`;
  const boardQuickLinks = `
    <div class="home-board-shortcuts" aria-label="게시판 바로가기">
      <a href="#/community?gameId=${encodeURIComponent(writeGameId)}&type=free">자유</a>
      <a href="#/community?gameId=${encodeURIComponent(writeGameId)}&type=info">정보</a>
      <a href="#/community?gameId=${encodeURIComponent(writeGameId)}&type=guide">공략</a>
    </div>`;

  const gameFilterHtml = followedIds.length > 1
    ? `<div class="home-hub-game-filters" role="group" aria-label="팔로우 게임 필터">
        <button type="button" class="home-filter-pill ${state.homeGameFilter === "all" || !followedIds.includes(state.homeGameFilter) ? "active" : ""}" data-action="home-game-filter" data-game-id="all">전체</button>
        ${followedIds.map((id) => {
          const meta = homeGameMeta(id);
          return `<button type="button" class="home-filter-pill ${state.homeGameFilter === id ? "active" : ""}" data-action="home-game-filter" data-game-id="${escapeHTML(id)}"><img src="${escapeHTML(meta.icon)}" alt="" /><span>${escapeHTML(meta.name)}</span></button>`;
        }).join("")}
      </div>`
    : "";

  const renderCommunityCard = (post) => {
    const typeLabel = { free: "자유게시판", info: "정보", guide: "공략", question: "질문", discussion: "토론" }[post.type] || "게시글";
    const excerpt = String(post.body || "").replace(/\s+/g, " ").trim().slice(0, 90);
    const metaPrefix = showGameName ? `${homeGameMeta(post.gameId).name} · ` : "";
    return `<a class="home-feed-card" href="#/community/post/${encodeURIComponent(post.id)}">
      <div class="home-feed-card-top">
        <span class="community-type-badge type-${escapeHTML(post.type)}">${escapeHTML(typeLabel)}</span>
        ${post.official ? `<span class="home-feed-linked">공지 연결</span>` : ""}
        <time>${escapeHTML(formatDisplayDate(post.createdAt))}</time>
      </div>
      <strong class="home-feed-card-title">${escapeHTML(post.title)}</strong>
      ${excerpt ? `<p class="home-feed-card-excerpt">${escapeHTML(excerpt)}</p>` : ""}
      <div class="home-feed-card-foot">
        <span>${escapeHTML(`${metaPrefix}${post.author?.displayName || "게스트"}`)}</span>
        <span class="home-community-stats"><span>♡ ${post.likesCount || 0}</span><span>댓글 ${post.commentCount || 0}</span></span>
      </div>
    </a>`;
  };

  let bodyHtml = "";
  let rightActionHtml = "";

  if (activeTab === "community") {
    const sortTab = state.homeCommunityTab === "latest" ? "latest" : "popular";
    rightActionHtml = `
      ${boardQuickLinks}
      <div class="home-inline-toggle" role="tablist" aria-label="커뮤니티 정렬">
        <button type="button" role="tab" class="${sortTab === "popular" ? "active" : ""}" aria-selected="${sortTab === "popular"}" data-action="home-community-tab" data-tab="popular">인기</button>
        <button type="button" role="tab" class="${sortTab === "latest" ? "active" : ""}" aria-selected="${sortTab === "latest"}" data-action="home-community-tab" data-tab="latest">최신</button>
      </div>
      <a class="home-write-chip" href="#/community/new?gameId=${encodeURIComponent(writeGameId)}">+ 글쓰기</a>
      <a class="home-hub-more" href="#/community?gameId=${encodeURIComponent(writeGameId)}">게시판 →</a>`;
    bodyHtml = window.todaypatchCommunity?.renderHomePreview({
      gameIds: allowedGameIds,
      tab: sortTab,
      limit: 6,
      writeGameId,
      showGameName,
    }) || "";
  } else if (activeTab === "popular") {
    rightActionHtml = `
      ${boardQuickLinks}
      <a class="home-hub-more" href="${escapeHTML(popularBoardHref)}">인기 게시글 전체 →</a>`;
    if (popularCommunityPosts.length) {
      bodyHtml = `<div class="home-feed-grid">${popularCommunityPosts.map(renderCommunityCard).join("")}</div>`;
    } else {
      const storedCounts = readStorage("todaypatch.articleViews", {});
      const viewCounts = storedCounts && typeof storedCounts === "object" && !Array.isArray(storedCounts) ? storedCounts : {};
      const topNews = [...newsPool]
        .sort((left, right) => (Number(viewCounts[right.id]) || 0) - (Number(viewCounts[left.id]) || 0)
          || String(right.postedAt || "").localeCompare(String(left.postedAt || "")))
        .slice(0, 6);
      bodyHtml = topNews.length
        ? `<div class="home-feed-grid">${topNews.map((item) => `<a class="home-feed-card" href="${escapeHTML(item.href)}" data-action="record-article-view" data-id="${escapeHTML(item.id)}">
            <div class="home-feed-card-top">
              <span class="category-pill category-${categoryClass(item.displayCategory)}">${escapeHTML(item.displayCategory)}</span>
              ${showGameName ? `<span class="home-feed-game-label">${escapeHTML(item.gameName)}</span>` : ""}
              <time>${escapeHTML(item.date || "")}</time>
            </div>
            <strong class="home-feed-card-title">${escapeHTML(item.title)}</strong>
            ${item.excerpt ? `<p class="home-feed-card-excerpt">${escapeHTML(item.excerpt)}</p>` : ""}
          </a>`).join("")}</div>`
        : `<div class="home-hub-empty"><strong>인기 게시글을 준비 중이에요.</strong><p>커뮤니티 인기 게시판에서 새 글을 작성해 보세요.</p><a class="primary-button" href="${escapeHTML(popularBoardHref)}">인기 게시판으로 이동</a></div>`;
    }
  } else if (activeTab === "guides") {
    rightActionHtml = `
      <a class="home-write-chip" href="#/community/new?gameId=${encodeURIComponent(writeGameId)}&type=guide">+ 공략 쓰기</a>
      <a class="home-hub-more" href="${escapeHTML(guideBoardHref)}">인기 공략글 전체 →</a>`;
    const officialGuideCards = guides.map((entry) => {
      const href = `${newsDetailHref(entry.item)}${Number.isInteger(entry.sectionIndex) ? `?section=${entry.sectionIndex}` : ""}`;
      return `<a class="home-feed-card" href="${href}" data-action="record-article-view" data-id="${escapeHTML(entry.item.id)}">
        <div class="home-feed-card-top">
          <span class="category-pill category-${categoryClass(displayNewsCategory(entry.item))}">${escapeHTML(displayNewsCategory(entry.item))}</span>
          ${showGameName ? `<span class="home-feed-game-label">${escapeHTML(homeGameMeta(entry.item.gameId || game.id).name)}</span>` : ""}
          <time>${escapeHTML(entry.item.date || "")}</time>
        </div>
        <strong class="home-feed-card-title">${escapeHTML(entry.title)}</strong>
        <p class="home-feed-card-excerpt">${escapeHTML(entry.description)}</p>
        <div class="home-feed-card-foot"><span>${escapeHTML(entry.item.title)}</span></div>
      </a>`;
    });
    const mergedCards = [...popularGuidePosts.map(renderCommunityCard), ...officialGuideCards].slice(0, 6);
    bodyHtml = mergedCards.length
      ? `<div class="home-feed-grid">${mergedCards.join("")}</div>`
      : `<div class="home-hub-empty"><strong>등록된 공략글이 아직 없어요.</strong><p>공략 게시판에서 첫 공략을 작성해 보세요.</p><a class="primary-button" href="${escapeHTML(guideBoardHref)}">공략 게시판으로 이동</a></div>`;
  } else {
    const visibleNews = newsPool.slice(0, 6);
    rightActionHtml = `<a class="home-hub-more" href="${escapeHTML(moreNewsHref)}">전체 보기 →</a>`;
    bodyHtml = visibleNews.length
      ? `<div class="home-feed-grid">${visibleNews.map((item) => `<a class="home-feed-card" href="${escapeHTML(item.href)}" data-action="record-article-view" data-id="${escapeHTML(item.id)}">
          <div class="home-feed-card-top">
            <span class="category-pill category-${categoryClass(item.displayCategory)}">${escapeHTML(item.displayCategory)}</span>
            ${showGameName ? `<span class="home-feed-game-label">${escapeHTML(item.gameName)}</span>` : ""}
            <time>${escapeHTML(item.date || "")}</time>
          </div>
          <strong class="home-feed-card-title">${escapeHTML(item.title)}</strong>
          ${item.excerpt ? `<p class="home-feed-card-excerpt">${escapeHTML(item.excerpt)}</p>` : ""}
        </a>`).join("")}</div>`
      : `<div class="home-hub-empty"><strong>연동된 공식 소식이 아직 없어요.</strong><p>선택한 게임의 공식 게시판이 연결되면 새 소식이 자동으로 표시됩니다.</p></div>`;
  }

  const guidesTotalCount = popularGuidePosts.length + guides.length;
  return `
    <section class="home-content-panel home-feed-hub" aria-label="팔로우한 게임 통합 피드">
      <div class="home-hub-bar">
        <div class="home-segmented-control" role="tablist" aria-label="피드 종류">
          <button type="button" role="tab" class="home-segment ${activeTab === "news" ? "active" : ""}" aria-selected="${activeTab === "news"}" data-action="home-feed-tab" data-tab="news">최신 소식 <span>${newsPool.length}</span></button>
          <button type="button" role="tab" class="home-segment ${activeTab === "popular" ? "active" : ""}" aria-selected="${activeTab === "popular"}" data-action="home-feed-tab" data-tab="popular">인기 게시글</button>
          <button type="button" role="tab" class="home-segment ${activeTab === "guides" ? "active" : ""}" aria-selected="${activeTab === "guides"}" data-action="home-feed-tab" data-tab="guides">인기 공략글 ${guidesTotalCount ? `<span>${guidesTotalCount}</span>` : ""}</button>
          <button type="button" role="tab" class="home-segment ${activeTab === "community" ? "active" : ""}" aria-selected="${activeTab === "community"}" data-action="home-feed-tab" data-tab="community">커뮤니티 ${communityCount ? `<span>${communityCount}</span>` : ""}</button>
        </div>
        <div class="home-hub-controls">
          ${gameFilterHtml}
          <div class="home-hub-actions">${rightActionHtml}</div>
        </div>
      </div>
      <div class="home-hub-body" role="tabpanel">${bodyHtml}</div>
    </section>`;
}

function renderHome() {
  const followedIds = homeFollowedCatalogIds();
  const allowedGameIds = homeActiveGameIds();
  const hasFollowed = followedIds.length > 0;
  const showGameName = allowedGameIds.length > 1;
  const heroGameIds = hasFollowed ? allowedGameIds : gameCatalog.map((entry) => entry.id);
  const upcomingHtml = renderUpcomingReleases(heroGameIds);
  const rightBentoCard = upcomingHtml || renderHomeDeadlinesPanel(heroGameIds, showGameName);
  const utilityStrip = upcomingHtml && hasFollowed ? renderHomeUtilityStrip(allowedGameIds, showGameName) : "";

  return `
    <main class="home-page">
      <section class="home-search" aria-labelledby="home-title">
        <h1 id="home-title">어떤 게임을 찾으세요?</h1>
        <p>패치노트, 공지, 업데이트, 커뮤니티를 한곳에서 확인해 보세요.</p>
        <label class="search-field game-search-field">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.5"/><path d="m16 16 4 4"/></svg>
          <input id="game-search" type="search" value="${escapeHTML(state.gameQuery)}" placeholder="게임 이름 검색" autocomplete="off" aria-label="게임 이름 검색" />
        </label>
        <div class="game-results" id="game-results" aria-live="polite"></div>
      </section>
      ${renderFollowedGameShortcuts()}
      <section class="home-bento-hero" aria-label="주요 패치 및 일정 하이라이트">
        ${renderPatchBriefPanel(heroGameIds, showGameName, !hasFollowed)}
        ${rightBentoCard}
      </section>
      ${utilityStrip}
      ${renderHomeFeedHub(followedIds, allowedGameIds, showGameName)}
    </main>`;
}

function renderFollowedGameShortcuts() {
  const followedGames = gameCatalog.filter((item) => isGameFollowed(item.id));
  return `<section class="home-shortcuts" aria-label="팔로우한 게임 바로가기"><div class="home-game-shortcuts">${followedGames.length
    ? followedGames.map((item) => `<a class="home-game-shortcut" href="${escapeHTML(item.route)}" data-game-menu="remove" data-game-id="${escapeHTML(item.id)}" title="${escapeHTML(item.name)} 열기 · 우클릭 또는 길게 눌러 팔로우 해제"><span class="home-game-shortcut-icon"><img src="${escapeHTML(item.icon)}" alt="" /></span><span>${escapeHTML(item.name)}</span></a>`).join("")
    : `<p class="home-shortcut-empty">게임을 팔로우하면 아이콘이 여기에 표시됩니다.</p>`}</div></section>`;
}

function renderHomeDeadlinesPanel(allowedGameIds, showGameName = false) {
  const coupons = homeActiveCoupons(allowedGameIds);
  const deadlines = homeUpcomingDeadlines(allowedGameIds);
  const couponHtml = coupons.map((coupon) => `
    <div class="home-coupon-strip">
      <span class="home-coupon-label">쿠폰</span>
      <code>${escapeHTML(coupon.code)}</code>
      <button type="button" class="coupon-copy-button" data-action="copy-coupon" data-code="${escapeHTML(coupon.code)}">복사</button>
      <a class="home-coupon-link" href="#/aion2/news/${encodeURIComponent(coupon.newsId)}">안내 ↗</a>
    </div>`).join("");
  const deadlineHtml = deadlines.length
    ? `<div class="home-deadline-list">${deadlines.map((event) => {
        const dday = event.daysUntil === 0 ? "D-Day" : `D-${event.daysUntil}`;
        const urgentClass = event.daysUntil <= 3 ? " urgent" : "";
        const prefix = showGameName ? `${event.gameName} · ` : "";
        return `<a class="home-deadline-row" href="#/aion2/news/${encodeURIComponent(event.newsId)}">
          <span class="home-dday-badge${urgentClass}">${dday}</span>
          <span class="home-deadline-copy">
            <strong>${escapeHTML(event.title)}</strong>
            <small>${escapeHTML(`${prefix}${formatEventDate(event.targetDate)} ${event.kindLabel}`)}</small>
          </span>
        </a>`;
      }).join("")}</div>`
    : `<div class="home-section-empty compact"><strong>예정된 마감 일정이 없습니다.</strong><p>새 이벤트나 쿠폰이 수집되면 이곳에 표시됩니다.</p></div>`;
  return `
    <section class="home-content-panel home-deadlines-panel" aria-labelledby="deadlines-heading">
      <div class="home-panel-heading">
        <div><span class="home-eyebrow">SCHEDULE & COUPON</span><h2 id="deadlines-heading">일정 · 쿠폰</h2></div>
        <a href="#/dashboard">캘린더 →</a>
      </div>
      ${couponHtml}
      ${deadlineHtml}
    </section>`;
}

function renderPatchBriefPanel(allowedGameIds = homeActiveGameIds(), showGameName = false, isDefaultShowcase = false) {
  const allowed = new Set(allowedGameIds);
  const aionUpdate = allowed.has(game.id)
    ? (newsItems.find((entry) => isAionNewsItem(entry) && entry.sourceKey === "update") || newsItems.find(isAionNewsItem))
    : null;
  if (!aionUpdate) {
    const selected = allowedGameIds.length === 1 ? homeGameMeta(allowedGameIds[0]) : null;
    const title = selected ? `${selected.name} 브리핑` : "오늘의 패치 브리핑";
    const copy = selected?.upcoming
      ? "출시 후 공식 패치노트가 연결되면 핵심 요약이 이곳에 표시됩니다."
      : "공식 패치 크롤링이 연결되면 핵심 요약이 이곳에 표시됩니다.";
    return `<section class="home-content-panel home-patch-brief-panel"><div class="home-panel-heading"><div><span class="home-eyebrow">TODAY'S PATCH</span><h2>${escapeHTML(title)}</h2></div>${selected ? `<a href="${escapeHTML(selected.route)}">허브 →</a>` : ""}</div><div class="home-section-empty compact"><strong>패치 요약 준비 중입니다.</strong><p>${escapeHTML(copy)}</p></div></section>`;
  }
  const summaryLines = splitSentences(aionUpdate.summary || aionUpdate.excerpt || "새 업데이트의 주요 내용을 확인해 보세요.").slice(0, 3);
  const metaLabel = isDefaultShowcase ? `${game.name} · ${aionUpdate.date || ""}` : `${showGameName ? `${game.name} · ` : ""}${aionUpdate.date || ""}`;
  return `
    <section class="home-content-panel home-patch-brief-panel" aria-labelledby="patch-brief-heading">
      <div class="home-panel-heading">
        <div><span class="home-eyebrow">TODAY'S PATCH</span><h2 id="patch-brief-heading">오늘의 패치 브리핑</h2></div>
        <span class="home-panel-meta">${escapeHTML(metaLabel)}</span>
      </div>
      <div class="patch-brief-copy">
        <a class="patch-brief-title-link" href="#/aion2/news/${encodeURIComponent(aionUpdate.id)}" data-action="record-article-view" data-id="${escapeHTML(aionUpdate.id)}"><strong>${escapeHTML(aionUpdate.title)}</strong></a>
        <ul class="patch-brief-bullets">${summaryLines.map((line) => `<li>${escapeHTML(line)}</li>`).join("")}</ul>
        <div class="patch-brief-footer">
          <a href="#/aion2/news/${encodeURIComponent(aionUpdate.id)}" data-action="record-article-view" data-id="${escapeHTML(aionUpdate.id)}">상세 분석 보기 →</a>
          <a class="patch-brief-tasks-link" href="#/aion2/tasks">패치 후 할 일 →</a>
        </div>
      </div>
    </section>`;
}

function releaseCountdownParts(releaseDate, now = Date.now()) {
  let seconds = Math.max(0, Math.floor((new Date(releaseDate).getTime() - now) / 1000));
  const days = Math.floor(seconds / 86400);
  seconds -= days * 86400;
  const hours = Math.floor(seconds / 3600);
  seconds -= hours * 3600;
  const minutes = Math.floor(seconds / 60);
  seconds -= minutes * 60;
  return { days, hours, minutes, seconds };
}

function releaseDateLabel(releaseDate) {
  const date = new Date(releaseDate);
  if (Number.isNaN(date.getTime())) return "일정 확인 중";
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", month: "2-digit", day: "2-digit" }).formatToParts(date);
  return `${parts.find((part) => part.type === "month")?.value}.${parts.find((part) => part.type === "day")?.value}`;
}

function renderReleaseCountdown(item) {
  const parts = releaseCountdownParts(item.releaseDate);
  const units = [["days", "Days"], ["hours", "Hours"], ["minutes", "Min"], ["seconds", "Sec"]];
  return `<div class="release-countdown" data-release-countdown data-release-at="${escapeHTML(item.releaseDate)}" aria-live="off">${units.map(([key, label], index) => `${index ? '<span class="release-countdown-separator" aria-hidden="true">:</span>' : ""}<span class="release-countdown-unit"><strong data-countdown-part="${key}">${String(parts[key]).padStart(2, "0")}</strong><small>${label}</small></span>`).join("")}</div>`;
}

function renderUpcomingReleases(allowedGameIds = null) {
  const now = Date.now();
  const allowed = Array.isArray(allowedGameIds) && allowedGameIds.length ? new Set(allowedGameIds) : null;
  const allUpcoming = gameCatalog.filter((item) => item.upcoming && item.releaseDate && new Date(item.releaseDate).getTime() > now)
    .sort((left, right) => new Date(left.releaseDate) - new Date(right.releaseDate));
  const upcoming = allowed ? allUpcoming.filter((item) => allowed.has(item.id)) : allUpcoming;
  if (!upcoming.length) return "";
  const featured = upcoming[0];
  return `<section class="home-content-panel home-release-panel" aria-labelledby="release-panel-heading"><div class="home-panel-heading"><div><span class="home-guide-eyebrow">COMING SOON</span><h2 id="release-panel-heading">출시 카운트다운</h2></div><span>${upcoming.length}개</span></div><a class="release-featured" href="${escapeHTML(featured.route)}" aria-label="${escapeHTML(featured.displayTitle || featured.name)} 게임 정보 열기"><img src="${escapeHTML(featured.icon)}" alt="" /><span class="release-featured-copy"><span class="release-date-label"><strong>출시</strong><time>${escapeHTML(releaseDateLabel(featured.releaseDate))}</time></span><strong class="release-game-title">${escapeHTML(featured.displayTitle || featured.name)}</strong><span class="release-clock-label"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>출시까지 남은 시간</span>${renderReleaseCountdown(featured)}</span></a>${upcoming.length > 1 ? `<div class="release-upcoming-list">${upcoming.slice(1).map((item) => `<a href="${escapeHTML(item.route)}"><span class="release-list-tag">출시</span><strong>${escapeHTML(item.displayTitle || item.name)}</strong><time>${escapeHTML(releaseDateLabel(item.releaseDate))}</time></a>`).join("")}</div>` : ""}</section>`;
}

function updateReleaseCountdowns() {
  app.querySelectorAll("[data-release-countdown]").forEach((element) => {
    const parts = releaseCountdownParts(element.dataset.releaseAt);
    for (const [key, value] of Object.entries(parts)) {
      const target = element.querySelector(`[data-countdown-part="${key}"]`);
      if (target) target.textContent = String(value).padStart(2, "0");
    }
  });
}

function startReleaseCountdowns() {
  if (releaseCountdownTimer) window.clearInterval(releaseCountdownTimer);
  releaseCountdownTimer = null;
  if (!app.querySelector("[data-release-countdown]")) return;
  updateReleaseCountdowns();
  releaseCountdownTimer = window.setInterval(updateReleaseCountdowns, 1000);
}

function closeFollowContextMenu() {
  app.querySelector(".follow-context-menu")?.remove();
}

function openGameContextMenu(gameId, mode, x, y, tileBounds) {
  const targetGame = gameCatalog.find((item) => item.id === gameId);
  const followed = isGameFollowed(gameId);
  if (!targetGame || (mode === "remove" && !followed) || (mode === "add" && followed)) return;
  closeFollowContextMenu();
  const menu = document.createElement("div");
  menu.className = "follow-context-menu";
  menu.setAttribute("role", "menu");
  const action = mode === "add" ? "follow-game" : "toggle-follow";
  const label = mode === "add" ? "팔로우" : "팔로우 해제";
  menu.innerHTML = `<strong>${escapeHTML(targetGame.name)}</strong><button type="button" role="menuitem" data-action="${action}" data-game-id="${escapeHTML(targetGame.id)}">${label}</button>`;
  app.append(menu);
  const menuRect = menu.getBoundingClientRect();
  const left = Math.min(Math.max(8, x), window.innerWidth - menuRect.width - 8);
  const top = Math.min(Math.max(8, y), window.innerHeight - menuRect.height - 8);
  menu.style.left = `${left}px`;
  menu.style.top = `${top}px`;
  if (tileBounds && (x < 8 || y < 8)) {
    menu.style.left = `${Math.min(tileBounds.left, window.innerWidth - menuRect.width - 8)}px`;
    menu.style.top = `${Math.min(tileBounds.bottom + 5, window.innerHeight - menuRect.height - 8)}px`;
  }
  menu.querySelector("[role='menuitem']")?.focus();
}

function renderGameIntro(title, description, crumb = title, targetGameId = "aion2") {
  const isDokkaebi = targetGameId === "dokkaebi-world";
  const targetData = gameDataForGame(targetGameId);
  const crawledAt = targetData.crawledAt;
  const crawledDate = crawledAt ? formatDisplayDate(crawledAt) : "크롤링 데이터 없음";
  const gameTitle = isDokkaebi ? "도깨비의 세계" : "아이온2";
  const gameRoute = isDokkaebi ? "#/game/dokkaebi-world" : "#/aion2";
  const eyebrow = isDokkaebi ? "DOKKAEBI WORLD HUB" : "AION2 GAME HUB";
  return `
    <div class="breadcrumb"><a href="#/">게임 찾기</a><span aria-hidden="true">›</span><a href="${gameRoute}">${gameTitle}</a>${crumb === gameTitle ? "" : `<span aria-hidden="true">›</span><span>${escapeHTML(crumb)}</span>`}</div>
    <div class="page-heading"><div><span class="page-eyebrow">${eyebrow}</span><h1>${escapeHTML(title)}</h1><p>${escapeHTML(description)}</p></div>${crumb === gameTitle ? `<span class="data-state"><i></i>최근 수집 · ${escapeHTML(crawledDate)}</span>` : ""}</div>`;
}

function renderFeedIntro(title) {
  return `
    <div class="breadcrumb"><a href="#/">게임 찾기</a><span aria-hidden="true">›</span><a href="#/aion2">아이온2</a></div>
    <div class="feed-page-heading"><h1>${escapeHTML(title)}</h1><span class="feed-result-count" id="news-count" aria-label="검색 결과 수" aria-live="polite"></span></div>`;
}

function renderPortalWatchSummary(targetGameId, latestUpdate) {
  const keywords = watchKeywords();
  if (!keywords.length) {
    return `<div class="portal-watch-hint"><span>내 직업·관심 키워드를 등록하면 해당 변경점만 상단에 모아 보여드려요.</span><a href="#/settings">키워드 등록 →</a></div>`;
  }
  const sections = Array.isArray(latestUpdate?.sections) ? latestUpdate.sections : [];
  const hits = [];
  sections.forEach((sec, idx) => {
    const text = `${sec.heading || ""} ${sec.summary || ""} ${(sec.importantDetails || []).join(" ")}`.toLocaleLowerCase("ko-KR");
    const matched = keywords.filter((kw) => text.includes(kw.toLocaleLowerCase("ko-KR")));
    if (matched.length) hits.push({ heading: sec.heading, idx, matched });
  });
  if (!hits.length) {
    return `<div class="portal-watch-hint"><span>구독 키워드(${escapeHTML(keywords.slice(0, 4).join(", "))})와 일치하는 최신 패치 파트가 없습니다.</span><a href="${targetGameId === "dokkaebi-world" ? "#/game/dokkaebi-world/history" : "#/aion2/history"}">히스토리 보기 →</a></div>`;
  }
  return `<div class="portal-watch-report">
    <div class="portal-watch-report-head"><strong>내 관심 키워드 변경점 ${hits.length}건</strong><a href="#/settings">편집</a></div>
    <div class="portal-watch-chips">${hits.slice(0, 4).map((hit) => `<a href="${escapeHTML(newsDetailHref(latestUpdate))}?section=${hit.idx}"><em>${escapeHTML(hit.matched[0])}</em><span>${escapeHTML(hit.heading)}</span></a>`).join("")}</div>
  </div>`;
}

function renderGameHome() {
  const latestUpdate = newsItems.find((entry) => isAionNewsItem(entry) && entry.sourceKey === "update") || newsItems.find(isAionNewsItem);
  const summaryLines = latestUpdate ? splitSentences(latestUpdate.summary || latestUpdate.excerpt).slice(0, 3) : [];
  const updateSections = Array.isArray(latestUpdate?.sections) ? latestUpdate.sections : [];
  const coupons = homeActiveCoupons(["aion2"]);
  const deadlines = homeUpcomingDeadlines(["aion2"]);
  const hotPosts = window.todaypatchCommunity?.getPopularPosts?.({ gameIds: ["aion2"], limit: 4 }) || [];
  const typeLabel = { free: "자유", info: "정보", guide: "공략", question: "질문", discussion: "토론" };
  const maintenanceHtml = renderMaintenanceBanner("aion2");

  return `
    <main class="game-page portal-main-page listing-page">
      ${renderFeedIntro("아이온2 전체 소식")}
      ${maintenanceHtml}
      <section class="portal-hero-grid" aria-label="아이온2 핵심 요약 및 커뮤니티 하이라이트">
        <article class="portal-card portal-patch-card">
          <div class="portal-card-head">
            <div><h2>최신 패치 브리핑</h2></div>
            <span class="portal-card-meta">${escapeHTML(latestUpdate?.date || "")}</span>
          </div>
          ${latestUpdate ? `
            <a class="portal-patch-title" href="#/aion2/news/${encodeURIComponent(latestUpdate.id)}" data-action="record-article-view" data-id="${escapeHTML(latestUpdate.id)}">${escapeHTML(latestUpdate.title)}</a>
            <ul class="patch-brief-bullets">${summaryLines.map((line) => `<li>${escapeHTML(line)}</li>`).join("")}</ul>
            ${renderPortalWatchSummary("aion2", latestUpdate)}
            ${updateSections.length ? `<div class="portal-section-chips">${updateSections.slice(0, 6).map((section, idx) => `<a href="#/aion2/news/${encodeURIComponent(latestUpdate.id)}?section=${idx}">${escapeHTML(section.heading)}</a>`).join("")}</div>` : ""}
            <div class="patch-brief-footer">
              <a href="#/aion2/news/${encodeURIComponent(latestUpdate.id)}">상세 AI 분석 보기 →</a>
              <a class="patch-brief-tasks-link" href="#/aion2/history">패치 히스토리 →</a>
              <a class="patch-brief-tasks-link" href="#/aion2/tasks">패치 후 할 일 →</a>
            </div>
          ` : `<p class="portal-empty-copy">수집된 업데이트 노트가 없습니다.</p>`}
        </article>
        <div class="portal-hero-right">
          <article class="portal-card portal-hot-card">
            <div class="portal-card-head">
              <div><h2>실시간 인기 게시글</h2></div>
              <a href="#/community?gameId=aion2&sort=popular">전체 →</a>
            </div>
            ${hotPosts.length ? `<div class="portal-mini-list">${hotPosts.map((post) => `<a class="portal-mini-row" href="#/community/post/${encodeURIComponent(post.id)}"><span class="community-type-badge type-${escapeHTML(post.type)}">${escapeHTML(typeLabel[post.type] || "글")}</span><strong>${escapeHTML(post.title)}</strong><small>♡ ${post.likesCount || 0} · 💬 ${post.commentCount || 0}</small></a>`).join("")}</div>` : `<div class="portal-mini-empty"><p>아직 등록된 커뮤니티 인기글이 없습니다.</p><a class="secondary-button" href="#/community/new?gameId=aion2">첫 글 작성하기 →</a></div>`}
          </article>
          ${(coupons.length || deadlines.length) ? `
            <article class="portal-card portal-coupon-card">
              <div class="portal-card-head">
                <div><h2>쿠폰 · 마감 일정</h2></div>
                <a href="#/dashboard">캘린더 →</a>
              </div>
              ${coupons.map((coupon) => {
                const used = isCouponUsed(coupon.code);
                return `<div class="home-coupon-strip ${used ? "is-used" : ""}"><span class="home-coupon-label">쿠폰</span><code>${escapeHTML(coupon.code)}</code><button type="button" class="coupon-copy-button" data-action="copy-coupon" data-code="${escapeHTML(coupon.code)}">복사</button><button type="button" class="coupon-used-button ${used ? "active" : ""}" data-action="toggle-coupon-used" data-code="${escapeHTML(coupon.code)}" aria-pressed="${used}">${used ? "사용 ✓" : "체크"}</button><a class="home-coupon-link" href="#/aion2/news/${encodeURIComponent(coupon.newsId)}">안내 ↗</a></div>`;
              }).join("")}
              ${deadlines.length ? `<div class="portal-deadline-chips">${deadlines.slice(0, 3).map((ev) => `<a class="bento-deadline-chip" href="#/aion2/news/${encodeURIComponent(ev.newsId)}"><span class="home-dday-badge${ev.daysUntil <= 3 ? " urgent" : ""}">${ev.daysUntil === 0 ? "D-Day" : `D-${ev.daysUntil}`}</span><span>${escapeHTML(ev.title)}</span></a>`).join("")}</div>` : ""}
            </article>` : ""}
        </div>
      </section>
      <section class="content-section feed-section">
        ${renderFilterBar("news")}
        <div class="news-list" id="news-list"></div>
        <div class="empty-state" id="empty-state" hidden><span aria-hidden="true">⌕</span><strong>게시물이 없어요.</strong><p>다른 단어를 입력하거나 다음 크롤링 후 다시 확인해 주세요.</p></div>
      </section>
    </main>`;
}

function renderCatalogGamePage() {
  const item = gameCatalog.find((entry) => entry.id === routeParts()[1]);
  if (!item) return `<main class="page-width not-found"><h1>게임을 찾을 수 없어요.</h1><a class="primary-button" href="#/">게임 찾기로 돌아가기</a></main>`;
  if (item.id === "dokkaebi-world") return renderDokkaebiPage();
  const followed = isGameFollowed(item.id);
  const countdown = item.upcoming && item.releaseDate ? renderUpcomingReleases([item.id]) : "";
  const hotPosts = window.todaypatchCommunity?.renderHomePreview?.({ gameIds: [item.id], tab: "popular", limit: 6, writeGameId: item.id, showGameName: false }) || "";
  return `
    <main class="game-page portal-main-page game-hub-page">
      <div class="breadcrumb"><a href="#/">게임 찾기</a><span aria-hidden="true">›</span><span>${escapeHTML(item.displayTitle || item.name)}</span></div>
      <div class="page-heading"><div><span class="page-eyebrow">${item.upcoming ? "UPCOMING GAME PORTAL" : "GAME PORTAL"}</span><h1>${escapeHTML(item.displayTitle || item.name)}</h1><p>${item.upcoming ? "출시 카운트다운과 유저 커뮤니티 소식을 한곳에서 확인하세요." : "게임 소식과 커뮤니티 게시판을 한곳에서 이용할 수 있습니다."}</p></div></div>
      <div class="portal-hero-grid">
        ${countdown || `<section class="portal-card"><div class="portal-card-head"><div><span class="page-eyebrow">GAME INFO</span><h2>${escapeHTML(item.name)}</h2></div></div><p class="portal-empty-copy">공식 공지·업데이트 크롤링 연동 준비 중입니다.</p></section>`}
        <section class="portal-card">
          <div class="portal-card-head"><div><span class="page-eyebrow">STATUS</span><h2>팔로우 · 안내</h2></div></div>
          <div class="game-hub-card"><img src="${escapeHTML(item.icon)}" alt="" /><div><strong>${escapeHTML(item.displayTitle || item.name)}</strong><p>${item.upcoming ? `${escapeHTML(releaseDateLabel(item.releaseDate))} 출시 예정` : "게임 소식 연동 준비 중"}</p></div><button class="game-follow-button ${followed ? "following" : ""}" type="button" data-action="${followed ? "toggle-follow" : "follow-game"}" data-game-id="${escapeHTML(item.id)}" aria-pressed="${followed}">${followed ? "팔로우 해제" : "팔로우"}</button></div>
          <div class="demo-note"><span class="demo-icon" aria-hidden="true">i</span><p>공식 게시판 크롤링 연동 전에도 좌측 메뉴에서 자유·정보·공략 커뮤니티 게시판을 바로 이용할 수 있습니다.</p></div>
        </section>
      </div>
      <section class="portal-board-strip" aria-label="${escapeHTML(item.name)} 게시판 바로가기">
        <a href="#/community?gameId=${encodeURIComponent(item.id)}&type=free"><strong>자유게시판</strong><span>자유로운 소통</span></a>
        <a href="#/community?gameId=${encodeURIComponent(item.id)}&type=info"><strong>정보 게시판</strong><span>출시·사전 정보</span></a>
        <a href="#/community?gameId=${encodeURIComponent(item.id)}&type=guide"><strong>공략 게시판</strong><span>공략·가이드</span></a>
        <a href="#/community?gameId=${encodeURIComponent(item.id)}&type=question"><strong>질문 · 답변</strong><span>궁금한 점 질문</span></a>
        <a href="#/community?gameId=${encodeURIComponent(item.id)}&type=discussion"><strong>토론</strong><span>기대·의견 나눔</span></a>
      </section>
      <section class="portal-card portal-community-section">
        <div class="portal-card-head"><div><span class="page-eyebrow">COMMUNITY</span><h2>${escapeHTML(item.name)} 인기 게시글</h2></div><div class="home-hub-actions"><a class="home-write-chip" href="#/community/new?gameId=${encodeURIComponent(item.id)}">+ 글쓰기</a><a href="#/community?gameId=${encodeURIComponent(item.id)}">전체 게시판 →</a></div></div>
        ${hotPosts}
      </section>
    </main>`;
}

function renderDokkaebiPage() {
  const item = gameCatalog.find((entry) => entry.id === "dokkaebi-world");
  const seg = routeParts()[2] || "";
  const category = state.dokkaebiFilter;
  const isPortalHome = !seg || seg === "news";
  const heading = category === "전체" ? "도깨비의 세계 전체 소식" : `도깨비의 세계 ${category}`;
  const latestUpdate = dokkaebiNewsItems.find((entry) => entry.sourceKey === "update") || dokkaebiNewsItems[0];
  const summaryLines = latestUpdate ? splitSentences(latestUpdate.summary || latestUpdate.excerpt).slice(0, 3) : [];
  const updateSections = Array.isArray(latestUpdate?.sections) ? latestUpdate.sections : [];
  const coupons = homeActiveCoupons(["dokkaebi-world"]);
  const deadlines = homeUpcomingDeadlines(["dokkaebi-world"]);
  const hotPosts = window.todaypatchCommunity?.getPopularPosts?.({ gameIds: ["dokkaebi-world"], limit: 4 }) || [];
  const typeLabel = { free: "자유", info: "정보", guide: "공략", question: "질문", discussion: "토론" };

  const maintenanceHtml = renderMaintenanceBanner("dokkaebi-world");
  const heroSection = isPortalHome ? `
      ${maintenanceHtml}
      <section class="portal-hero-grid" aria-label="도깨비의 세계 핵심 요약 및 커뮤니티 하이라이트">
        <article class="portal-card portal-patch-card">
          <div class="portal-card-head">
            <div><h2>최신 패치 브리핑</h2></div>
            <span class="portal-card-meta">${escapeHTML(latestUpdate?.date || "")}</span>
          </div>
          ${latestUpdate ? `
            <a class="portal-patch-title" href="#/game/dokkaebi-world/news/${encodeURIComponent(latestUpdate.id)}" data-action="record-article-view" data-id="${escapeHTML(latestUpdate.id)}">${escapeHTML(latestUpdate.title)}</a>
            <ul class="patch-brief-bullets">${summaryLines.map((line) => `<li>${escapeHTML(line)}</li>`).join("")}</ul>
            ${renderPortalWatchSummary("dokkaebi-world", latestUpdate)}
            ${updateSections.length ? `<div class="portal-section-chips">${updateSections.slice(0, 6).map((section, idx) => `<a href="#/game/dokkaebi-world/news/${encodeURIComponent(latestUpdate.id)}?section=${idx}">${escapeHTML(section.heading)}</a>`).join("")}</div>` : ""}
            <div class="patch-brief-footer">
              <a href="#/game/dokkaebi-world/news/${encodeURIComponent(latestUpdate.id)}">상세 AI 분석 보기 →</a>
              <a class="patch-brief-tasks-link" href="#/game/dokkaebi-world/history">패치 히스토리 →</a>
              <a class="patch-brief-tasks-link" href="#/game/dokkaebi-world/tasks">패치 후 할 일 →</a>
            </div>
          ` : `<p class="portal-empty-copy">수집된 업데이트 노트가 없습니다.</p>`}
        </article>
        <div class="portal-hero-right">
          <article class="portal-card portal-hot-card">
            <div class="portal-card-head">
              <div><h2>실시간 인기 게시글</h2></div>
              <a href="#/community?gameId=dokkaebi-world&sort=popular">전체 →</a>
            </div>
            ${hotPosts.length ? `<div class="portal-mini-list">${hotPosts.map((post) => `<a class="portal-mini-row" href="#/community/post/${encodeURIComponent(post.id)}"><span class="community-type-badge type-${escapeHTML(post.type)}">${escapeHTML(typeLabel[post.type] || "글")}</span><strong>${escapeHTML(post.title)}</strong><small>♡ ${post.likesCount || 0} · 💬 ${post.commentCount || 0}</small></a>`).join("")}</div>` : `<div class="portal-mini-empty"><p>아직 등록된 커뮤니티 인기글이 없습니다.</p><a class="secondary-button" href="#/community/new?gameId=dokkaebi-world">첫 글 작성하기 →</a></div>`}
          </article>
          ${(coupons.length || deadlines.length) ? `
            <article class="portal-card portal-coupon-card">
              <div class="portal-card-head">
                <div><h2>쿠폰 · 마감 일정</h2></div>
                <a href="#/dashboard">캘린더 →</a>
              </div>
              ${coupons.map((coupon) => {
                const used = isCouponUsed(coupon.code);
                return `<div class="home-coupon-strip ${used ? "is-used" : ""}"><span class="home-coupon-label">쿠폰</span><code>${escapeHTML(coupon.code)}</code><button type="button" class="coupon-copy-button" data-action="copy-coupon" data-code="${escapeHTML(coupon.code)}">복사</button><button type="button" class="coupon-used-button ${used ? "active" : ""}" data-action="toggle-coupon-used" data-code="${escapeHTML(coupon.code)}" aria-pressed="${used}">${used ? "사용 ✓" : "체크"}</button><a class="home-coupon-link" href="${escapeHTML(coupon.href)}">안내 ↗</a></div>`;
              }).join("")}
              ${deadlines.length ? `<div class="portal-deadline-chips">${deadlines.slice(0, 3).map((ev) => `<a class="bento-deadline-chip" href="${escapeHTML(newsHrefById(ev.newsId, "dokkaebi-world"))}"><span class="home-dday-badge${ev.daysUntil <= 3 ? " urgent" : ""}">${ev.daysUntil === 0 ? "D-Day" : `D-${ev.daysUntil}`}</span><span>${escapeHTML(ev.title)}</span></a>`).join("")}</div>` : ""}
            </article>` : ""}
        </div>
      </section>` : "";

  return `
    <main class="game-page portal-main-page listing-page dokkaebi-page">
      <div class="breadcrumb"><a href="#/">게임 찾기</a><span aria-hidden="true">›</span><a href="#/game/dokkaebi-world">${escapeHTML(item.name)}</a>${category === "전체" ? "" : `<span aria-hidden="true">›</span><span>${escapeHTML(category)}</span>`}</div>
      <div class="feed-page-heading"><h1>${escapeHTML(heading)}</h1><span class="feed-result-count" id="dokkaebi-count" aria-label="검색 결과 수" aria-live="polite"></span></div>
      ${heroSection}
      <section class="content-section feed-section">
        <div class="feed-tools">
          <label class="search-field news-search-field"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.5"/><path d="m16 16 4 4"/></svg><input id="dokkaebi-search" type="search" value="${escapeHTML(state.dokkaebiQuery)}" placeholder="제목, 요약, 키워드 검색" autocomplete="off" aria-label="도깨비의 세계 정보 검색" /></label>
          ${isPortalHome ? `<div class="filter-row" aria-label="도깨비의 세계 정보 유형 필터">${dokkaebiCategories.map((label) => `<button class="filter-chip ${category === label ? "selected" : ""}" type="button" data-action="dokkaebi-filter" data-filter="${label}" aria-pressed="${category === label}">${label}</button>`).join("")}</div>` : ""}
        </div>
        <div class="news-list" id="dokkaebi-news-list"></div>
        <div class="empty-state" id="dokkaebi-empty-state" hidden><span aria-hidden="true">⌕</span><strong>게시물이 없어요.</strong><p>다른 단어를 입력하거나 다음 크롤링 후 다시 확인해 주세요.</p></div>
      </section>
    </main>`;
}

function renderDokkaebiNewsCard(item) {
  return renderNewsCard({ ...item, gameId: "dokkaebi-world" });
}

function renderDokkaebiDetail(id) {
  return renderDetail(id, "dokkaebi-world");
}

function renderFilterBar(kind) {
  const filterChips = kind === "news"
    ? `<div class="filter-row" aria-label="정보 유형 필터">${categories.map((category) => `<button class="filter-chip ${state.filter === category ? "selected" : ""}" data-action="filter" data-filter="${category}" aria-pressed="${state.filter === category}">${category}</button>`).join("")}</div>`
    : "";
  return `
    <div class="feed-tools">
      <label class="search-field news-search-field">
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.5"/><path d="m16 16 4 4"/></svg>
        <input id="news-search" type="search" value="${escapeHTML(state.query)}" placeholder="제목, 요약, 키워드 검색" autocomplete="off" aria-label="아이온2 정보 검색" />
      </label>
      ${filterChips}
    </div>`;
}

function categoryClass(category) {
  return category === "공지" ? "notice" : category === "CM 아지트" || category === "CM 이야기" ? "cm" : category === "공략" || category === "가이드" ? "guide" : category === "이벤트" ? "event" : "update";
}

function renderNewsCard(item) {
  const bookmarked = isSaved(item.id);
  const read = isRead(item.id);
  const excerpt = item.excerpt || splitSentences(item.summary)[0] || "";
  const sectionCount = Array.isArray(item.sections) ? item.sections.length : 0;
  const matchedKeywords = matchingWatchKeywordsForItem(item);
  const statusPill = matchedKeywords.length
    ? `<span class="watch-match-pill">★ ${escapeHTML(matchedKeywords[0])}</span>`
    : read
      ? '<span class="read-badge">읽음</span>'
      : sectionCount
        ? `<span class="news-section-pill">파트 ${sectionCount}</span>`
        : "";
  return `
    <article class="news-card ${read ? "is-read" : ""} ${matchedKeywords.length ? "is-watched" : ""}">
      <a class="news-main" href="${escapeHTML(newsDetailHref(item))}" data-action="record-article-view" data-id="${escapeHTML(item.id)}" aria-label="${escapeHTML(item.title)} 상세 보기">
        <div class="news-topline"><span class="category-pill category-${categoryClass(displayNewsCategory(item))}">${escapeHTML(displayNewsCategory(item))}</span><span class="news-source">${escapeHTML(displayNewsSource(item))} · ${escapeHTML(item.date)}</span>${statusPill}</div>
        <h3>${escapeHTML(item.title)}</h3>
        ${excerpt ? `<p class="news-excerpt">${escapeHTML(excerpt)}</p>` : ""}
      </a>
      <a class="news-source-link" href="${escapeHTML(item.url)}" target="_blank" rel="noopener noreferrer" aria-label="${escapeHTML(item.title)} 공식 본문 열기">본문 원문 <span aria-hidden="true">↗</span></a>
      <button class="bookmark-button ${bookmarked ? "saved" : ""}" data-action="bookmark" data-id="${item.id}" aria-label="${bookmarked ? "북마크 해제" : "북마크 저장"}" aria-pressed="${bookmarked}">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 4.75A1.75 1.75 0 0 1 8.25 3h7.5a1.75 1.75 0 0 1 1.75 1.75V21l-5.5-3.8L6.5 21V4.75Z" /></svg>
      </button>
    </article>`;
}

function renderBookmarksPage(targetGameId = "aion2") {
  const isDokkaebi = targetGameId === "dokkaebi-world";
  const bookmarks = newsItemsForGame(targetGameId).filter((item) => isSaved(item.id));
  const allNewsHref = isDokkaebi ? "#/game/dokkaebi-world" : "#/aion2/news";
  return `
    <main class="page-width game-page listing-page bookmarks-page">
      ${renderGameIntro("저장한 북마크", "관심 있는 공지와 업데이트를 모아보세요.", "북마크", targetGameId)}
      <section class="content-section feed-section">
        <div class="section-heading list-heading"><div><h2>북마크한 게시물</h2><p>저장한 글 <span>${bookmarks.length}건</span></p></div></div>
        ${bookmarks.length ? `<div class="news-list">${bookmarks.map(renderNewsCard).join("")}</div>` : `<div class="empty-state bookmark-empty"><span aria-hidden="true">★</span><strong>저장한 게시물이 없어요.</strong><p>게시물 카드의 북마크 아이콘을 눌러 여기에 모아보세요.</p><a class="secondary-button" href="${allNewsHref}">전체 소식 보기</a></div>`}
      </section>
    </main>`;
}

function renderDashboardFollowedGame(item) {
  const status = item.id === game.id
    ? `최근 패치 · ${gameData.lastPatchDate || "아직 수집 전"}`
    : item.id === "dokkaebi-world"
      ? `최근 패치 · ${dokkaebiGameData.lastPatchDate || "공식 포럼 연동"}`
      : item.upcoming ? "출시 예정" : "소식 연동 준비 중";
  return `<article class="dashboard-game-item"><a class="dashboard-game-link" href="${escapeHTML(item.route)}"><span class="game-result-mark" aria-hidden="true"><img src="${escapeHTML(item.icon)}" alt="" /></span><span><strong>${escapeHTML(item.name)}</strong><small>${escapeHTML(status)}</small></span></a><button class="game-follow-button following" type="button" data-action="toggle-follow" data-game-id="${escapeHTML(item.id)}" aria-label="${escapeHTML(item.name)} 팔로우 해제" aria-pressed="true">팔로우 해제</button></article>`;
}

function normalizeCalendarDate(value) {
  const match = String(value || "").trim().match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?$/);
  if (!match) return "";
  const [, yearText, monthText, dayText, hour, minute] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return "";
  if (hour && (Number(hour) > 23 || Number(minute) > 59)) return "";
  return `${yearText}-${monthText}-${dayText}${hour ? `T${hour}:${minute}` : ""}`;
}

function parseExplicitDates(text, articleDate) {
  const base = String(articleDate || "").match(/(\d{4})\D+(\d{1,2})\D+(\d{1,2})/);
  const baseYear = Number(base?.[1]) || new Date().getFullYear();
  const baseMonth = Number(base?.[2]) || 1;
  const datePattern = /(?:(\d{4})\s*(?:년|[./-])\s*(\d{1,2})\s*(?:월|[./-])\s*(\d{1,2})\s*일?|(?<!\d)(\d{1,2})\s*(?:월|[./-])\s*(\d{1,2})\s*일?)(?:\s*\([^)]*\))?/g;
  const dates = [];
  for (const match of String(text || "").matchAll(datePattern)) {
    let year = Number(match[1]) || baseYear;
    const month = Number(match[2] || match[4]);
    const day = Number(match[3] || match[5]);
    if (!match[1] && month < baseMonth) year += 1;
    const tail = String(text).slice(match.index + match[0].length);
    const time = tail.match(/^\s*(?:(\d{1,2}):(\d{2})|(\d{1,2})시(?:\s*(\d{1,2})분)?)/);
    const dateValue = normalizeCalendarDate(`${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}${time ? `T${String(time[1] || time[3]).padStart(2, "0")}:${String(time[2] || time[4] || "00").padStart(2, "0")}` : ""}`);
    if (dateValue) dates.push({ value: dateValue, index: match.index, length: match[0].length });
  }
  return dates;
}

function stripExplicitDates(text) {
  const datePattern = /(?:(\d{4})\s*(?:년|[./-])\s*(\d{1,2})\s*(?:월|[./-])\s*(\d{1,2})\s*일?|(?<!\d)(\d{1,2})\s*(?:월|[./-])\s*(\d{1,2})\s*일?)(?:\s*\([^)]*\))?/g;
  return String(text || "").replace(datePattern, " ").replace(/[~～]/g, " ").replace(/\s+/g, " ").replace(/^[,;:：\s]+|[,;:：\s]+$/g, "").trim();
}

function legacyCalendarEvents(item) {
  const sectionDetails = (Array.isArray(item.sections) ? item.sections : []).flatMap((section) => [
    ...(Array.isArray(section.importantDetails) ? section.importantDetails : []),
  ]);
  const lines = [...new Set([...(Array.isArray(item.keyPoints) ? item.keyPoints : []), ...sectionDetails].filter((line) => typeof line === "string" && line.trim()))];
  const dateTopics = /이벤트|시즌|쿠폰|보상|만료|종료|마감|기간|서버\s*이전|신청\s*시작|재적용|적용\s*일정/i;
  const events = [];
  lines.forEach((line, index) => {
    if (!dateTopics.test(line)) return;
    const dates = parseExplicitDates(line, item.date);
    if (!dates.length) return;
    const context = `${item.title || ""} ${line}`;
    const range = dates.length > 1 && /~|～|부터|기간/.test(line);
    const type = /시즌/i.test(context) ? "season"
      : /서버\s*이전|이전\s*신청/i.test(context) ? "server-transfer"
        : /쿠폰|보상|만료|수령/i.test(context) ? "reward-deadline"
          : /정책|적용\s*일정/i.test(line) ? "policy" : "event";
    const startAt = range || /신청\s*시작|시작\s*시점|오픈|적용\s*일정/i.test(line) ? dates[0].value : "";
    const endAt = range || /종료|마감|재적용|기한|까지/i.test(line) ? dates.at(-1).value : "";
    const deadlineAt = /만료|마감|기한|수령\s*기간/i.test(line) ? dates.at(-1).value : "";
    if (!startAt && !endAt && !deadlineAt) return;
    let title = "";
    if (/PC\s*방/i.test(context)) title = /출석/i.test(context) ? "PC방 출석 이벤트" : "PC방 접속 이벤트";
    else if (/재적용/i.test(line)) title = "거래소 정산 한도 재적용";
    else if (/서버\s*이전|이전\s*신청/i.test(context)) title = "무료 서버 이전 일정";
    else if (/쿠폰/i.test(context)) title = /만료/i.test(line) ? "쿠폰 보상 만료" : "감사 쿠폰 사용 기간";
    else if (/시즌/i.test(context)) title = "시즌 일정";
    else if (/운영정책/i.test(line)) title = "운영정책 변경 적용";
    else title = line.split(/[:：]/)[0].trim() || "공식 일정";

    const relatedPattern = type === "server-transfer" ? /서버\s*이전|이전\s*신청|재적용|정산\s*완료/i
      : type === "reward-deadline" ? /쿠폰|보상|만료|수령\s*캐릭터|계정당|이동\s*불가/i
        : type === "season" ? /시즌|시즌\s*미션/i
          : type === "policy" ? /운영정책|정책|적용/i : /이벤트|PC\s*방|접속|출석|응모/i;
    const details = [stripExplicitDates(line).replace(/^[^:：]{1,45}[:：]\s*/, "").trim(), ...lines.filter((relatedLine) => relatedLine !== line && relatedPattern.test(relatedLine)).slice(0, 2)]
      .filter((detail) => detail && detail.length > 2);
    const reward = lines.find((relatedLine) => relatedPattern.test(relatedLine) && /보상|지급|경품|쿠폰/.test(relatedLine)) || "";
    events.push({
      id: `${item.id}-derived-${index}`,
      gameId: item.gameId || game.id,
      gameName: gameCatalog.find((catalogItem) => catalogItem.id === (item.gameId || game.id))?.name || game.name,
      newsId: item.id,
      title,
      type,
      startAt,
      endAt,
      deadlineAt,
      conditions: [...new Set(details)].slice(0, 3),
      reward,
      details: line,
      url: item.url,
    });
  });
  return events.filter((event, index, all) => all.findIndex((candidate) => candidate.title === event.title
    && candidate.startAt === event.startAt && candidate.endAt === event.endAt && candidate.deadlineAt === event.deadlineAt) === index);
}

function normalizeArticleEvent(event, item, index) {
  const startAt = normalizeCalendarDate(event.startAt);
  const endAt = normalizeCalendarDate(event.endAt);
  const deadlineAt = normalizeCalendarDate(event.deadlineAt);
  if (!startAt && !endAt && !deadlineAt) return null;
  const type = ["event", "season", "server-transfer", "reward-deadline", "policy", "other"].includes(event.type) ? event.type : "other";
  return {
    id: `${item.id}-event-${index}`,
    gameId: item.gameId || game.id,
    gameName: gameCatalog.find((catalogItem) => catalogItem.id === (item.gameId || game.id))?.name || game.name,
    newsId: item.id,
    title: event.title || "공식 일정",
    type,
    startAt,
    endAt,
    deadlineAt,
    conditions: Array.isArray(event.conditions) ? event.conditions.filter((value) => typeof value === "string" && value.trim()).slice(0, 4) : [],
    reward: event.reward || "",
    details: event.details || "",
    url: item.url,
  };
}

function dashboardCalendarEvents() {
  const followedIds = new Set(followedGameIds());
  return allNewsItems.flatMap((item) => {
    const gameId = item.gameId || game.id;
    if (!followedIds.has(gameId)) return [];
    const explicit = Array.isArray(item.events) ? item.events.map((event, index) => normalizeArticleEvent(event, item, index)).filter(Boolean) : [];
    return explicit.length ? explicit : legacyCalendarEvents(item);
  }).sort((left, right) => {
    const leftDate = left.deadlineAt || left.endAt || left.startAt;
    const rightDate = right.deadlineAt || right.endAt || right.startAt;
    return leftDate.localeCompare(rightDate);
  });
}

function eventDateKey(value) {
  return normalizeCalendarDate(value).slice(0, 10);
}

function localDateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function formatEventDate(value) {
  const normalized = normalizeCalendarDate(value);
  if (!normalized) return "일정 날짜 미정";
  const [, year, month, day, hour, minute] = normalized.match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?$/);
  return `${year}. ${Number(month)}. ${Number(day)}.${hour ? ` ${hour}:${minute}` : ""}`;
}

function calendarOccurrenceLabel(event, kind) {
  if (kind === "start") {
    if (event.type === "server-transfer") return "서버 이전 신청 접수 시작";
    if (event.type === "season") return "시즌 시작";
    if (event.type === "reward-deadline") return "쿠폰·보상 사용 시작";
    if (event.type === "policy") return "정책 적용 시작";
    return event.type === "event" ? "이벤트 시작" : "일정 시작";
  }
  if (kind === "deadline") {
    if (event.type === "server-transfer") return "서버 이전 신청 마감";
    if (event.type === "season") return "시즌 보상 마감";
    return event.type === "reward-deadline" ? "보상 사용 마감" : "신청 마감";
  }
  if (event.type === "server-transfer") return "서버 이전 기간 종료";
  if (event.type === "season") return "시즌 종료";
  if (event.type === "reward-deadline") return "쿠폰·보상 기간 종료";
  return event.type === "event" ? "이벤트 종료" : "일정 종료";
}

function eventOccurrences(events) {
  return events.flatMap((event) => [
    event.startAt ? { date: eventDateKey(event.startAt), label: calendarOccurrenceLabel(event, "start"), event, kind: "start" } : null,
    event.endAt ? { date: eventDateKey(event.endAt), label: calendarOccurrenceLabel(event, "end"), event, kind: "end" } : null,
    event.deadlineAt ? { date: eventDateKey(event.deadlineAt), label: calendarOccurrenceLabel(event, "deadline"), event, kind: "deadline" } : null,
  ].filter(Boolean));
}

function renderCalendarEventLink(occurrence) {
  const accessibleLabel = `${occurrence.event.gameName ? `${occurrence.event.gameName} · ` : ""}${occurrence.label} · ${occurrence.event.title}`;
  return `<a class="calendar-marker ${escapeHTML(occurrence.kind)}" href="${escapeHTML(newsHrefById(occurrence.event.newsId, occurrence.event.gameId))}" title="${escapeHTML(accessibleLabel)}" aria-label="${escapeHTML(accessibleLabel)}">${escapeHTML(occurrence.label)}</a>`;
}

function renderUpcomingCalendarEvent(event) {
  const targetDate = event.deadlineAt || event.endAt || event.startAt;
  const conditions = event.conditions.length
    ? `<ul>${event.conditions.map((condition) => `<li>${escapeHTML(condition)}</li>`).join("")}</ul>`
    : `<p>${escapeHTML(event.details || "공식 게시물에서 일정이 확인되었습니다.")}</p>`;
  return `<article class="calendar-upcoming-item"><div class="calendar-upcoming-date"><strong>${escapeHTML(formatEventDate(targetDate))}</strong><span>${escapeHTML(event.gameName || "")} · ${escapeHTML({ event: "이벤트", season: "시즌", "server-transfer": "서버 이전", "reward-deadline": "보상 마감", policy: "정책 적용", other: "일정" }[event.type] || "일정")}</span></div><div class="calendar-upcoming-copy"><a href="${escapeHTML(newsHrefById(event.newsId, event.gameId))}"><strong>${escapeHTML(event.title)}</strong></a>${conditions}${event.reward ? `<small>보상 · ${escapeHTML(event.reward)}</small>` : ""}</div></article>`;
}

function renderDashboardCalendar(events) {
  const today = new Date();
  const month = new Date(today.getFullYear(), today.getMonth() + state.calendarOffset, 1);
  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const startOffset = (month.getDay() + 6) % 7;
  const occurrences = eventOccurrences(events);
  const cells = Array.from({ length: 42 }, (_, index) => {
    const date = new Date(year, monthIndex, 1 - startOffset + index);
    const key = localDateKey(date);
    const isCurrentMonth = date.getMonth() === monthIndex;
    const matching = occurrences.filter((occurrence) => occurrence.date === key);
    return `<div class="calendar-day ${isCurrentMonth ? "" : "outside-month"} ${key === localDateKey(today) ? "today" : ""}"><span class="calendar-day-number">${date.getDate()}</span><div class="calendar-day-events">${matching.slice(0, 2).map(renderCalendarEventLink).join("")}${matching.length > 2 ? `<small class="calendar-more-events">+${matching.length - 2}개</small>` : ""}</div></div>`;
  }).join("");
  const todayKey = localDateKey(today);
  const upcoming = events.map((event) => {
    const candidates = [event.deadlineAt, event.endAt, event.startAt].filter(Boolean).sort();
    const nextDate = candidates.find((value) => eventDateKey(value) >= todayKey);
    return nextDate ? { ...event, displayDate: nextDate } : null;
  }).filter(Boolean).sort((left, right) => left.displayDate.localeCompare(right.displayDate)).slice(0, 6);
  const monthLabel = `${year}년 ${monthIndex + 1}월`;
  return `
    <section class="dashboard-section dashboard-calendar" aria-labelledby="dashboard-calendar-title">
      <div class="dashboard-section-heading calendar-section-heading"><div><span class="page-eyebrow">EVENT CALENDAR</span><h2 id="dashboard-calendar-title">팔로우한 게임 일정</h2><p>크롤링한 공식 게시물에서 기간·종료일·보상 조건을 자동으로 모았습니다.</p></div></div>
      <div class="calendar-layout">
        <div class="calendar-month-view">
          <div class="calendar-month-heading"><button class="calendar-nav-button" type="button" data-action="calendar-previous" aria-label="이전 달">‹</button><strong>${monthLabel}</strong><button class="calendar-nav-button" type="button" data-action="calendar-next" aria-label="다음 달">›</button></div>
          <div class="calendar-weekdays" aria-hidden="true">${["월", "화", "수", "목", "금", "토", "일"].map((day) => `<span>${day}</span>`).join("")}</div>
          <div class="calendar-grid" aria-label="${monthLabel} 달력">${cells}</div>
          <div class="calendar-legend"><span><i class="start"></i>시작</span><span><i class="end"></i>종료·마감</span></div>
        </div>
        <aside class="calendar-upcoming"><h3>다가오는 일정</h3>${upcoming.length ? `<div class="calendar-upcoming-list">${upcoming.map(renderUpcomingCalendarEvent).join("")}</div>` : `<div class="calendar-empty"><strong>표시할 일정이 없습니다.</strong><p>팔로우한 게임의 새 공지를 크롤링하면 날짜가 명시된 이벤트와 시즌 일정이 여기에 추가됩니다.</p></div>`}</aside>
      </div>
    </section>`;
}

function renderUserPost(post) {
  const createdAt = post.createdAt ? formatDisplayDate(post.createdAt) : "날짜 정보 없음";
  return `<article class="user-post-card"><details><summary><span class="user-post-title">${escapeHTML(post.title)}</span><span class="user-post-date">${escapeHTML(createdAt)}</span></summary><p>${escapeHTML(post.body)}</p></details><button class="post-delete-button" type="button" data-action="delete-user-post" data-id="${escapeHTML(post.id)}">삭제</button></article>`;
}

function renderDashboardPage() {
  const followed = gameCatalog.filter((item) => isGameFollowed(item.id));
  const bookmarks = allNewsItems.filter((item) => isSaved(item.id));
  const posts = userPosts();
  const calendarEvents = dashboardCalendarEvents();
  const accountSyncEnabled = window.todaypatchCommunity?.hasRegisteredAccount?.() === true;
  const myCommunityStats = window.todaypatchCommunity?.getMyPostsStats?.() || { count: 0, totalLikes: 0, totalComments: 0 };
  const defaultCommunityGameId = followed[0]?.id || "aion2";
  const accountSyncMessage = accountSyncEnabled
    ? "팔로우, 북마크, 읽음 상태, 할 일과 개인 메모가 계정에 저장되어 기기 간 동기화됩니다."
    : "계정에 로그인하면 팔로우, 북마크, 할 일과 개인 메모를 다른 기기에서도 이어서 볼 수 있습니다.";
  return `
    <main class="page-width game-page dashboard-page">
      <div class="page-heading dashboard-heading"><div><span class="page-eyebrow">MY TODAYPATCH</span><h1>내 대시보드</h1><p>${accountSyncMessage}</p></div></div>
      <div class="dashboard-stats" aria-label="내 활동 요약">
        <div class="dashboard-stat"><span>팔로우 게임</span><strong>${followed.length}</strong></div>
        <div class="dashboard-stat"><span>저장한 북마크</span><strong>${bookmarks.length}</strong></div>
        <div class="dashboard-stat"><span>내 커뮤니티 게시글</span><strong>${myCommunityStats.count}</strong></div>
        <div class="dashboard-stat"><span>개인 메모</span><strong>${posts.length}</strong></div>
      </div>
      <div class="dashboard-columns">
        <section class="dashboard-section" aria-labelledby="dashboard-games-title">
          <div class="dashboard-section-heading"><div><span class="page-eyebrow">MY GAMES</span><h2 id="dashboard-games-title">팔로우한 게임</h2></div><span class="dashboard-count">${followed.length}개</span></div>
          ${followed.length ? `<div class="dashboard-games-list">${followed.map(renderDashboardFollowedGame).join("")}</div>` : `<div class="dashboard-empty"><p>팔로우 중인 게임이 없습니다.</p><a href="#/">게임 찾아보기 <span aria-hidden="true">→</span></a></div>`}
        </section>
        <section class="dashboard-section" aria-labelledby="dashboard-bookmarks-title">
          <div class="dashboard-section-heading"><div><span class="page-eyebrow">SAVED NEWS</span><h2 id="dashboard-bookmarks-title">북마크 관리</h2></div><a class="dashboard-more" href="#/aion2/bookmarks">전체 보기 <span aria-hidden="true">→</span></a></div>
          ${bookmarks.length ? `<div class="news-list dashboard-news-list">${bookmarks.slice(0, 4).map(renderNewsCard).join("")}</div>` : `<div class="dashboard-empty"><p>저장한 게시물이 없습니다.</p><a href="#/aion2/news">전체 소식 보기 <span aria-hidden="true">→</span></a></div>`}
        </section>
      </div>
      <section class="dashboard-section dashboard-my-community" aria-labelledby="dashboard-my-community-title">
        <div class="dashboard-section-heading">
          <div>
            <span class="page-eyebrow">MY COMMUNITY POSTS</span>
            <h2 id="dashboard-my-community-title">내가 작성한 커뮤니티 게시글</h2>
            <p>자유·정보·공략 등 커뮤니티에 공개한 내 글을 한눈에 확인하고 관리할 수 있습니다.</p>
          </div>
          <div class="dashboard-my-community-head-actions">
            ${myCommunityStats.count ? `<div class="dashboard-my-post-summary"><span>총 <b>${myCommunityStats.count}</b>건</span><span>♡ <b>${myCommunityStats.totalLikes}</b></span><span>댓글 <b>${myCommunityStats.totalComments}</b></span></div>` : ""}
            <a class="primary-button" href="#/community/new?gameId=${encodeURIComponent(defaultCommunityGameId)}">+ 새 게시글 쓰기</a>
          </div>
        </div>
        ${window.todaypatchCommunity?.renderMyPostsDashboard?.(defaultCommunityGameId) || ""}
      </section>
      <section class="dashboard-section dashboard-community" aria-labelledby="dashboard-community-title">
        <div class="dashboard-section-heading"><div><span class="page-eyebrow">FOLLOWED COMMUNITY</span><h2 id="dashboard-community-title">팔로우한 게임 새 게시글</h2><p>선택한 게임의 새 글을 한곳에서 확인하세요.</p></div><a class="dashboard-more" href="#/community?gameId=${encodeURIComponent(defaultCommunityGameId)}">커뮤니티 열기 →</a></div>
        ${followed.length ? (window.todaypatchCommunity?.renderPreview(followed.map((item) => item.id), 5) || "") : `<div class="dashboard-empty"><p>게임을 팔로우하면 새 커뮤니티 글이 여기에 표시됩니다.</p><a href="#/">게임 찾아보기 →</a></div>`}
      </section>
      ${renderDashboardCalendar(calendarEvents)}
      <section class="dashboard-section dashboard-posts" aria-labelledby="dashboard-posts-title">
        <div class="dashboard-section-heading"><div><span class="page-eyebrow">PERSONAL NOTES</span><h2 id="dashboard-posts-title">개인 메모</h2><p>${accountSyncEnabled ? "계정에 저장되어 나만 볼 수 있으며, 다른 기기에서도 이어서 확인할 수 있습니다." : "로그인 전에는 이 브라우저에 저장되며, 계정에 로그인하면 다른 기기에서도 이어서 볼 수 있습니다."}</p></div><button class="secondary-button" type="button" data-action="toggle-post-form" aria-expanded="false">메모 작성하기</button></div>
        <form id="user-post-form" class="post-composer" hidden>
          <label for="user-post-title">제목</label><input id="user-post-title" name="title" type="text" maxlength="100" placeholder="메모 제목을 입력하세요" required />
          <label for="user-post-body">내용</label><textarea id="user-post-body" name="body" rows="5" maxlength="5000" placeholder="나중에 다시 볼 내용을 적어두세요" required></textarea>
          <div class="post-composer-actions"><span>${accountSyncEnabled ? "저장한 메모는 계정과 동기화됩니다." : "로그인하면 계정으로 저장해 여러 기기에서 볼 수 있습니다."}</span><button class="primary-button" type="submit">저장</button></div>
        </form>
        ${posts.length ? `<div class="user-post-list">${posts.map(renderUserPost).join("")}</div>` : `<div class="dashboard-empty post-empty"><p>아직 작성한 개인 메모가 없습니다.</p><span>메모 작성하기를 눌러 나만의 공략이나 일정을 기록해 보세요.</span></div>`}
      </section>
    </main>`;
}

function renderSettingsPage() {
  const community = window.todaypatchCommunity;
  const user = community?.getUser?.() || null;
  const warnings = community?.getWarnings?.() || [];
  const warningCount = Number(user?.warningCount || 0);
  const suspended = Boolean(community?.isSuspended?.());
  const isDark = document.documentElement.dataset.theme === "dark";
  const skipTutorial = Boolean(readStorage("todaypatch.skipTutorial", false));
  const browserSupported = "Notification" in window;
  const browserPermission = browserSupported ? Notification.permission : "unsupported";
  const browserEnabled = browserPermission === "granted" && readStorage("todaypatch.browserNotifications", false);
  const recentCount = recentGameSearches().length;
  const readCount = readNews().length;
  const reasonLabelMap = Object.fromEntries(community?.reportReasons || []);

  const profileSection = user
    ? `<form id="settings-profile-form" class="settings-form">
        <div class="settings-field">
          <label for="settings-display-name">닉네임</label>
          <input id="settings-display-name" name="displayName" type="text" minlength="2" maxlength="24" value="${escapeHTML(user.displayName || "")}" placeholder="게시판에 표시할 이름 (2~24자)" required />
          <small>커뮤니티 게시글과 댓글에 표시되는 이름입니다.</small>
        </div>
        ${user.email
          ? `<div class="settings-field">
              <label for="settings-email">이메일 주소</label>
              <input id="settings-email" name="email" type="email" maxlength="254" value="${escapeHTML(user.email)}" placeholder="name@example.com" required />
              <small>이메일을 변경하는 경우 본인 확인을 위해 아래 현재 비밀번호를 입력해 주세요.</small>
            </div>
            <div class="settings-field">
              <label for="settings-email-password">현재 비밀번호 (이메일 변경 시 필수)</label>
              <input id="settings-email-password" name="currentPassword" type="password" maxlength="128" autocomplete="current-password" placeholder="닉네임만 변경할 때는 비워두세요" />
            </div>`
          : `<div class="settings-guest-banner">
              <div>
                <strong>기기 전용 게스트 계정으로 이용 중입니다</strong>
                <p>이메일 계정을 연결하면 다른 기기에서도 팔로우·북마크·메모와 커뮤니티 활동을 이어서 볼 수 있습니다.</p>
              </div>
              <button class="secondary-button" type="button" data-action="community-login" data-mode="register">이메일 계정 연결</button>
            </div>`}
        <div class="settings-form-actions">
          <button class="primary-button" type="submit">계정 정보 저장</button>
        </div>
      </form>`
    : `<div class="dashboard-empty">
        <p>로그인하면 닉네임, 이메일, 비밀번호와 커뮤니티 이용 상태를 관리할 수 있어요.</p>
        <div class="settings-inline-actions">
          <button class="primary-button" type="button" data-action="community-login">로그인</button>
          <button class="secondary-button" type="button" data-action="community-login" data-mode="register">계정 만들기</button>
        </div>
      </div>`;

  const passwordSection = user?.email
    ? `<section class="settings-card" aria-labelledby="settings-password-title">
        <div class="settings-card-head">
          <div><span class="page-eyebrow">SECURITY</span><h2 id="settings-password-title">비밀번호 변경</h2><p>안전한 계정 이용을 위해 10자 이상의 비밀번호를 사용해 주세요.</p></div>
        </div>
        <form id="settings-password-form" class="settings-form">
          <div class="settings-field">
            <label for="settings-current-password">현재 비밀번호</label>
            <input id="settings-current-password" name="currentPassword" type="password" maxlength="128" autocomplete="current-password" placeholder="현재 사용 중인 비밀번호" required />
          </div>
          <div class="settings-field-row">
            <div class="settings-field">
              <label for="settings-new-password">새 비밀번호</label>
              <input id="settings-new-password" name="newPassword" type="password" minlength="10" maxlength="128" autocomplete="new-password" placeholder="10자 이상 입력" required />
            </div>
            <div class="settings-field">
              <label for="settings-new-password-confirm">새 비밀번호 확인</label>
              <input id="settings-new-password-confirm" name="newPasswordConfirm" type="password" minlength="10" maxlength="128" autocomplete="new-password" placeholder="새 비밀번호 다시 입력" required />
            </div>
          </div>
          <div class="settings-form-actions">
            <button class="primary-button" type="submit">비밀번호 변경</button>
          </div>
        </form>
      </section>`
    : "";

  const standingSection = user
    ? `<section class="settings-card" aria-labelledby="settings-standing-title">
        <div class="settings-card-head">
          <div><span class="page-eyebrow">COMMUNITY STANDING</span><h2 id="settings-standing-title">커뮤니티 이용 상태 및 경고 내역</h2><p>최근 90일 동안 운영자 검토를 통해 확정된 경고만 집계됩니다.</p></div>
          <span class="standing-pill ${suspended ? "is-suspended" : warningCount > 0 ? "is-caution" : "is-clean"}">${suspended ? "글쓰기 일시 제한" : warningCount > 0 ? `경고 ${warningCount}회` : "정상 이용 중"}</span>
        </div>
        <div class="standing-summary-grid">
          <div class="standing-metric"><span>최근 90일 유효 경고</span><strong>${warningCount}회</strong></div>
          <div class="standing-metric"><span>현재 커뮤니티 권한</span><strong>${suspended ? `제한 중 (~${escapeHTML(community.formatDateTime(user.suspendedUntil))})` : "글·댓글 작성 가능"}</strong></div>
        </div>
        <div class="standing-policy-note">
          <strong>신고 테러 방지 · 단계별 제재 기준</strong>
          <ul>
            <li>단순 신고 누적만으로는 경고가 부여되지 않으며, 운영자가 원문을 검토해 위반을 확정한 경우에만 게시글당 최대 1회 경고가 적용됩니다.</li>
            <li>최근 90일 유효 경고 <b>1회</b>: 주의 안내(제한 없음) · <b>2회</b>: 1일 정지 · <b>3회</b>: 7일 정지 · <b>4회 이상</b>: 30일 정지</li>
            <li>오제재로 게시글이 복구되면 해당 경고는 즉시 철회되고 제한 상태도 자동 재계산됩니다.</li>
          </ul>
        </div>
        ${warnings.length
          ? `<div class="warning-history-list">${warnings.map((item) => `<article class="warning-history-item ${item.revokedAt ? "is-revoked" : ""}">
              <div class="warning-history-top">
                <strong>${escapeHTML(reasonLabelMap[item.reason] || "운영정책 위반")}</strong>
                <span class="warning-status-tag ${item.revokedAt ? "revoked" : "active"}">${item.revokedAt ? "철회됨" : "유효"}</span>
                <time>${escapeHTML(community.formatDate(item.createdAt))}</time>
              </div>
              <p>대상 게시글: ${escapeHTML(item.postTitle || "삭제된 게시글")}${item.note ? ` · 운영 메모: ${escapeHTML(item.note)}` : ""}</p>
            </article>`).join("")}</div>`
          : `<div class="settings-clean-note">부여된 경고 이력이 없습니다.</div>`}
      </section>`
    : "";

  const browserNotiButton = !browserSupported
    ? `<span class="settings-row-meta">이 브라우저는 알림을 지원하지 않습니다</span>`
    : browserPermission === "denied"
      ? `<span class="settings-row-meta">브라우저 설정에서 차단됨</span>`
      : `<button class="secondary-button" type="button" data-action="toggle-browser-notifications">${browserEnabled ? "알림 끄기" : "알림 켜기"}</button>`;

  return `
    <main class="page-width game-page settings-page">
      <div class="page-heading dashboard-heading">
        <div>
          <span class="page-eyebrow">MY TODAYPATCH · SETTINGS</span>
          <h1>설정</h1>
          <p>계정 정보, 보안, 커뮤니티 이용 상태 및 화면·알림 환경을 관리할 수 있습니다.</p>
        </div>
        <a class="secondary-button" href="#/dashboard">내 대시보드 →</a>
      </div>

      <div class="settings-stack">
        <section class="settings-card" aria-labelledby="settings-profile-title">
          <div class="settings-card-head">
            <div><span class="page-eyebrow">ACCOUNT PROFILE</span><h2 id="settings-profile-title">계정 정보</h2><p>닉네임과 이메일 주소를 수정할 수 있습니다.</p></div>
            ${user ? `<span class="settings-account-badge">${user.email ? "이메일 계정" : "게스트 계정"}</span>` : ""}
          </div>
          ${profileSection}
        </section>

        ${passwordSection}
        ${standingSection}

        <section class="settings-card" aria-labelledby="settings-watch-title">
          <div class="settings-card-head">
            <div><span class="page-eyebrow">WATCH KEYWORDS</span><h2 id="settings-watch-title">관심 직업 · 키워드 구독 (맞춤 패치 리포트)</h2><p>주력 직업이나 관심 콘텐츠 키워드를 등록하면 패치 브리핑·상세·알림에서 해당 변경점만 상단에 강조해 드립니다.</p></div>
            <span class="dashboard-count">${watchKeywords().length} / 20</span>
          </div>
          <form id="settings-keyword-form" class="watch-keyword-form">
            <input id="settings-keyword-input" name="keyword" type="text" maxlength="24" placeholder="예: 검성, 어비스, 쿠폰, 신규 서버" required />
            <button class="primary-button" type="submit">키워드 추가</button>
          </form>
          ${watchKeywords().length
            ? `<div class="watch-keyword-list">${watchKeywords().map((kw) => `<span class="watch-keyword-chip"><span>#${escapeHTML(kw)}</span><button type="button" data-action="remove-watch-keyword" data-keyword="${escapeHTML(kw)}" aria-label="${escapeHTML(kw)} 구독 해제">×</button></span>`).join("")}</div>`
            : `<p class="settings-row-meta">등록된 관심 키워드가 없습니다. 아래 추천 키워드를 눌러 바로 구독해 보세요.</p>`}
          <div class="watch-preset-row">
            <span>추천 키워드:</span>
            ${["검성", "수호성", "살성", "궁성", "마도성", "치유성", "어비스", "쿠폰", "신규 서버", "보상", "점검"].filter((kw) => !watchKeywords().includes(kw)).map((kw) => `<button type="button" class="watch-preset-button" data-action="add-watch-keyword" data-keyword="${escapeHTML(kw)}">+ ${escapeHTML(kw)}</button>`).join("")}
          </div>
        </section>

        <section class="settings-card" aria-labelledby="settings-preferences-title">
          <div class="settings-card-head">
            <div><span class="page-eyebrow">PREFERENCES & DATA</span><h2 id="settings-preferences-title">화면 · 알림 · 데이터 관리</h2><p>오늘의 패치 이용 환경과 저장된 로컬 기록을 설정합니다.</p></div>
          </div>
          <div class="settings-list">
            <div class="settings-row">
              <div><strong>화면 테마</strong><small>현재 ${isDark ? "다크 모드" : "라이트 모드"}로 표시되고 있습니다.</small></div>
              <button class="secondary-button" type="button" data-action="toggle-theme">${isDark ? "라이트 모드로 전환" : "다크 모드로 전환"}</button>
            </div>
            <div class="settings-row">
              <div><strong>브라우저 새 소식 알림</strong><small>팔로우한 게임의 새 공지나 일정 알림을 브라우저로 받습니다.</small></div>
              ${browserNotiButton}
            </div>
            <div class="settings-row">
              <div><strong>시작 가이드 자동 표시</strong><small>처음 방문 시 서비스 안내 튜토리얼을 자동으로 엽니다.</small></div>
              <div class="settings-inline-actions">
                <label class="settings-toggle-check"><input type="checkbox" data-action="settings-tutorial-auto" ${skipTutorial ? "" : "checked"} /><span>자동 표시</span></label>
                <button class="secondary-button" type="button" data-action="open-tutorial">다시 보기</button>
              </div>
            </div>
            <div class="settings-row">
              <div><strong>최근 게임 검색 기록</strong><small>저장된 검색어 ${recentCount}건</small></div>
              <button class="secondary-button" type="button" data-action="clear-search-history" ${recentCount ? "" : "disabled"}>검색 기록 삭제</button>
            </div>
            <div class="settings-row">
              <div><strong>게시물 읽음 표시 기록</strong><small>읽음 표시된 게시물 ${readCount}건</small></div>
              <button class="secondary-button" type="button" data-action="clear-read-history" ${readCount ? "" : "disabled"}>읽음 기록 초기화</button>
            </div>
          </div>
        </section>

        <section class="settings-card settings-feedback-callout">
          <div>
            <strong>사용하면서 불편한 점이나 바라는 기능이 있으신가요?</strong>
            <p>불편·건의하기에서 의견을 남겨 주시면 검토 후 서비스 개선에 반영합니다.</p>
          </div>
          <a class="secondary-button" href="#/feedback">불편 · 건의하기 →</a>
        </section>
      </div>
    </main>`;
}

function renderFeedbackPage() {
  const community = window.todaypatchCommunity;
  const user = community?.getUser?.() || null;
  const items = community?.getMyFeedback?.() || [];
  const categoryLabels = community?.feedbackCategoryLabels || {
    bug: "버그 · 오류",
    feature: "기능 제안",
    ui: "화면 · UI 개선",
    game: "게임 추가 요청",
    ai: "AI 요약 · 챗봇 오류",
    other: "기타 의견",
  };
  const statusLabels = community?.feedbackStatusLabels || {
    received: "접수됨",
    reviewing: "검토 중",
    done: "반영 완료",
  };

  const historyContent = !user
    ? `<div class="dashboard-empty">
        <p>비회원 상태에서도 건의 접수가 가능합니다. 로그인 후 접수하면 이곳에서 처리 상태와 운영팀 메모를 확인할 수 있어요.</p>
        <button class="secondary-button" type="button" data-action="community-login">로그인하고 내 내역 보기</button>
      </div>`
    : items.length
      ? `<div class="feedback-history-list">${items.map((item) => `<article class="feedback-history-card">
          <div class="feedback-history-top">
            <span class="community-type-badge type-info">${escapeHTML(categoryLabels[item.category] || "기타")}</span>
            <span class="feedback-status-badge status-${escapeHTML(item.status)}">${escapeHTML(statusLabels[item.status] || item.status)}</span>
            <time>${escapeHTML(community.formatDate(item.createdAt))}</time>
          </div>
          <strong>${escapeHTML(item.title)}</strong>
          <p>${escapeHTML(item.body)}</p>
          ${item.adminNote ? `<div class="feedback-admin-reply"><span>운영팀 답변</span><p>${escapeHTML(item.adminNote)}</p></div>` : ""}
        </article>`).join("")}</div>`
      : `<div class="dashboard-empty"><p>아직 접수한 건의 내역이 없습니다.</p><span>왼쪽 양식으로 첫 의견을 남겨 보세요.</span></div>`;

  return `
    <main class="page-width game-page feedback-page">
      <div class="page-heading dashboard-heading">
        <div>
          <span class="page-eyebrow">FEEDBACK & SUGGESTIONS</span>
          <h1>불편 · 건의하기</h1>
          <p>오늘의 패치를 사용하면서 불편했던 점, 오류 제보, 추가되었으면 하는 게임이나 기능을 편하게 알려주세요.</p>
        </div>
        <a class="secondary-button" href="#/settings">설정으로 이동</a>
      </div>

      <div class="feedback-layout">
        <section class="settings-card feedback-form-card" aria-labelledby="feedback-form-title">
          <div class="settings-card-head">
            <div><span class="page-eyebrow">SUBMIT FEEDBACK</span><h2 id="feedback-form-title">의견 보내기</h2><p>작성하신 내용은 운영 검토 목록에 안전하게 전달됩니다.</p></div>
          </div>
          <form id="feedback-submit-form" class="settings-form">
            <div class="settings-field-row">
              <div class="settings-field">
                <label for="feedback-category">문의 유형</label>
                <select id="feedback-category" name="category" required>
                  ${Object.entries(categoryLabels).map(([key, label]) => `<option value="${escapeHTML(key)}">${escapeHTML(label)}</option>`).join("")}
                </select>
              </div>
              <div class="settings-field">
                <label for="feedback-page-context">관련 게임 · 화면 (선택)</label>
                <input id="feedback-page-context" name="pageContext" type="text" maxlength="120" placeholder="예: 아이온2 패치 요약, 모바일 게시판" />
              </div>
            </div>
            <div class="settings-field">
              <label for="feedback-title">제목</label>
              <input id="feedback-title" name="title" type="text" minlength="2" maxlength="100" placeholder="핵심 내용을 짧게 요약해 주세요" required />
            </div>
            <div class="settings-field">
              <label for="feedback-body">상세 내용</label>
              <textarea id="feedback-body" name="body" rows="7" minlength="5" maxlength="2000" placeholder="어떤 상황에서 불편했는지, 혹은 어떻게 개선되면 좋을지 자유롭게 적어주세요." required></textarea>
            </div>
            <div class="settings-field">
              <label for="feedback-contact">회신 받을 이메일 (선택)</label>
              <input id="feedback-contact" name="contact" type="text" maxlength="120" value="${escapeHTML(user?.email || "")}" placeholder="답변을 받고 싶다면 이메일을 남겨 주세요" />
            </div>
            <div class="settings-form-actions">
              <span class="feedback-form-hint">접수된 의견은 공개 게시판에 노출되지 않으며 운영팀만 확인합니다.</span>
              <button class="primary-button" type="submit">건의 보내기</button>
            </div>
          </form>
        </section>

        <aside class="feedback-side">
          <section class="settings-card">
            <div class="settings-card-head">
              <div><span class="page-eyebrow">GUIDE</span><h2>빠른 개선을 위한 팁</h2></div>
            </div>
            <ul class="feedback-guide-list">
              <li><b>버그·오류</b>: 문제가 발생한 화면이나 게임 이름, 사용 중인 기기(PC/모바일)를 함께 적어주시면 빠르게 재현할 수 있어요.</li>
              <li><b>게임 추가 요청</b>: 원하시는 게임 이름과 자주 확인하는 공식 사이트/커뮤니티를 알려주세요.</li>
              <li><b>AI 요약 오류</b>: 누락되거나 잘못 요약된 패치 날짜와 항목을 적어주시면 즉시 보완합니다.</li>
            </ul>
          </section>

          <section class="settings-card" aria-labelledby="feedback-mine-title">
            <div class="settings-card-head">
              <div><span class="page-eyebrow">MY SUBMISSIONS</span><h2 id="feedback-mine-title">내가 보낸 건의 내역</h2></div>
              ${user ? `<span class="dashboard-count">${items.length}건</span>` : ""}
            </div>
            ${historyContent}
          </section>
        </aside>
      </div>
    </main>`;
}

function renderFeedPage(kind) {
  if (kind !== "news") state.filter = "전체";
  const page = {
    news: "전체 소식",
    notices: "공지",
    updates: "업데이트",
    "cm-stories": "CM 아지트",
  }[kind];
  return `
    <main class="page-width game-page listing-page">
      ${renderFeedIntro(page)}
      <section class="content-section feed-section">
        ${renderFilterBar(kind)}
        <div class="news-list" id="news-list"></div>
        <div class="empty-state" id="empty-state" hidden><span aria-hidden="true">⌕</span><strong>게시물이 없어요.</strong><p>다른 단어를 입력하거나 다음 크롤링 후 다시 확인해 주세요.</p></div>
      </section>
    </main>`;
}

function taskEvidenceLines(item) {
  return [
    ...(Array.isArray(item.keyPoints) ? item.keyPoints : []),
    ...(Array.isArray(item.sections) ? item.sections.flatMap((section) => [
      ...(Array.isArray(section.importantDetails) ? section.importantDetails : []),
      section.summary,
    ]) : []),
    item.summary,
    item.analysis,
    item.excerpt,
    item.title,
  ].filter((line) => typeof line === "string" && line.trim());
}

const patchTaskRules = [
  { id: "coupon", match: /쿠폰\s*(코드|번호)?|쿠폰코드/u, evidence: /쿠폰|코드|사용 기간|만료/u, title: "쿠폰을 등록하고 보상 기한 확인하기", priority: 1, topics: /쿠폰|보상|사용|만료/u },
  { id: "server-transfer", match: /서버\s*이전|이전\s*신청/u, evidence: /서버\s*이전|이전\s*신청|정산/u, title: "서버 이전 일정과 정산 조건 확인하기", priority: 1, topics: /서버\s*이전|이전\s*신청|정산/u },
  { id: "event", match: /이벤트|PC\s*방|출석/u, evidence: /이벤트|PC\s*방|출석|참여 조건/u, title: "이벤트 참여 조건을 확인하고 보상 챙기기", priority: 2, topics: /이벤트|PC\s*방|출석|보상/u },
  { id: "season", match: /시즌|시즌\s*미션/u, evidence: /시즌|미션|종료|보상/u, title: "시즌 종료 전 미션과 보상 점검하기", priority: 2, topics: /시즌|미션|종료|보상/u },
  { id: "class", match: /직업|클래스|스킬|밸런스/u, evidence: /직업|클래스|스킬|밸런스|피해량/u, title: "직업 변경 내용을 확인하고 스킬 세팅 점검하기", priority: 3, topics: /직업|클래스|스킬|밸런스/u },
  { id: "policy", match: /계정당|각인|이동 불가|수령 캐릭터/u, evidence: /계정당|각인|이동 불가|수령 캐릭터/u, title: "보상 대상과 아이템 제한 조건 확인하기", priority: 3, topics: /계정당|각인|이동 불가|수령 캐릭터/u },
  { id: "update", match: /업데이트|패치|변경/u, evidence: /업데이트|패치|변경|추가|조정|개선/u, title: "업데이트 변경 사항을 확인하고 필요한 설정 점검하기", priority: 4, topics: /업데이트|패치|변경|추가|조정|개선/u, sourceKey: "update" },
];

function taskDueDate(item, rule, evidence) {
  const eventPattern = rule.id === "coupon" || rule.id === "policy" ? /쿠폰|보상|만료|수령|정책/u
    : rule.id === "server-transfer" ? /서버\s*이전|이전\s*신청|정산/u
      : rule.id === "season" ? /시즌|미션/u
        : rule.id === "event" ? /이벤트|PC\s*방|출석/u : rule.topics;
  const events = [
    ...(Array.isArray(item.events) ? item.events.map((event, index) => normalizeArticleEvent(event, item, index)).filter(Boolean) : []),
    ...legacyCalendarEvents(item),
  ];
  const matchingEvent = events.find((event) => eventPattern.test(`${event.title || ""} ${event.details || ""} ${(event.conditions || []).join(" ")}`)
    && (event.deadlineAt || event.endAt || event.startAt));
  if (matchingEvent?.deadlineAt) return { value: normalizeCalendarDate(matchingEvent.deadlineAt), label: "마감" };
  if (matchingEvent?.endAt) return { value: normalizeCalendarDate(matchingEvent.endAt), label: "종료" };
  if (matchingEvent?.startAt) return { value: normalizeCalendarDate(matchingEvent.startAt), label: "시작" };

  const datedLine = evidence.find((line) => rule.topics.test(line) && /기간|기한|마감|종료|만료|까지/u.test(line));
  const dates = parseExplicitDates(datedLine || "", item.date);
  return dates.length ? { value: dates.at(-1).value, label: /마감|종료|만료|까지/u.test(datedLine) ? "기한" : "일정" } : { value: "", label: "" };
}

function patchSections(item) {
  return Array.isArray(item?.sections) ? item.sections.filter((section) => section && typeof section.heading === "string") : [];
}

function patchTextSimilarity(left, right) {
  const tokens = (value) => new Set(String(value || "").toLocaleLowerCase("ko-KR").match(/[가-힣]{2,}|[a-z0-9]+/gu) || []);
  const a = tokens(left);
  const b = tokens(right);
  if (!a.size || !b.size) return 0;
  const overlap = [...a].filter((token) => b.has(token)).length;
  return overlap / (a.size + b.size - overlap);
}

function buildPatchComparison(currentItem) {
  if (currentItem?.sourceKey !== "update") return null;
  const targetGameId = currentItem.gameId || game.id;
  const versions = newsItemsForGame(targetGameId).filter((item) => item.sourceKey === "update");
  const baseline = patchBaselineForGame(targetGameId);
  if (baseline && !versions.some((item) => item.id === baseline.id)) versions.push(baseline);
  versions.sort((left, right) => String(right.postedAt || right.date || "").localeCompare(String(left.postedAt || left.date || "")));
  const currentIndex = versions.findIndex((item) => item.id === currentItem.id);
  const previous = currentIndex >= 0 ? versions[currentIndex + 1] : null;
  if (!previous) return { current: currentItem, previous: null, addedSections: [], changedSections: [], removedSections: [] };

  const oldSections = patchSections(previous);
  const oldByHeading = new Map(oldSections.map((section) => [normalizeChatText(section.heading), section]));
  const matchedOldHeadings = new Set();
  const addedSections = [];
  const changedSections = [];
  for (const section of patchSections(currentItem)) {
    const key = normalizeChatText(section.heading);
    const oldSection = oldByHeading.get(key);
    if (!oldSection) {
      addedSections.push(section);
      continue;
    }
    matchedOldHeadings.add(key);
    const oldDetails = Array.isArray(oldSection.importantDetails) ? oldSection.importantDetails : [];
    const currentDetails = Array.isArray(section.importantDetails) ? section.importantDetails : [];
    const matchedOld = new Set();
    const newDetails = currentDetails.filter((detail) => {
      const matchIndex = oldDetails.findIndex((oldDetail, index) => !matchedOld.has(index)
        && (normalizeChatText(oldDetail) === normalizeChatText(detail) || patchTextSimilarity(oldDetail, detail) >= .58));
      if (matchIndex < 0) return true;
      matchedOld.add(matchIndex);
      return false;
    });
    const previousDetails = oldDetails.filter((detail, index) => !matchedOld.has(index));
    const summaryChanged = normalizeChatText(section.summary) !== normalizeChatText(oldSection.summary);
    if (newDetails.length || previousDetails.length || summaryChanged) {
      changedSections.push({ heading: section.heading, currentSummary: section.summary, previousSummary: oldSection.summary, newDetails, previousDetails });
    }
  }
  const removedSections = oldSections.filter((section) => !matchedOldHeadings.has(normalizeChatText(section.heading)));
  return { current: currentItem, previous, addedSections, changedSections, removedSections };
}

function renderPatchComparison(item) {
  if (item.sourceKey !== "update") return "";
  const comparison = buildPatchComparison(item);
  const previous = comparison?.previous;
  if (!previous) {
    return `<div class="patch-diff-empty"><strong>비교할 이전 업데이트 분석이 아직 없습니다.</strong><span>크롤러는 기준일 이후 업데이트와 직전 업데이트를 함께 수집합니다. 다음 크롤링 후 새 업데이트 글에서 파트별 비교를 확인할 수 있습니다.</span></div>`;
  }
  const sections = Array.isArray(item.sections) ? item.sections : [];
  const sectionIndexByHeading = new Map(sections.map((section, index) => [normalizeChatText(section.heading), index]));
  const renderChanged = (section) => `<article class="patch-diff-item"><div><span>공통 파트 · 변경 후보</span><strong>${escapeHTML(section.heading)}</strong></div>${section.currentSummary ? `<p><b>이번 분석</b><br />${renderSentenceLines(section.currentSummary)}</p>` : ""}${section.newDetails.length ? `<ul>${section.newDetails.map((detail) => `<li>${highlightDetailText(detail)}</li>`).join("")}</ul>` : ""}${section.previousSummary && normalizeChatText(section.currentSummary) !== normalizeChatText(section.previousSummary) ? `<details><summary>이전 분석 보기</summary><p>${renderSentenceLines(section.previousSummary)}</p></details>` : ""}${section.previousDetails.length ? `<details><summary>이전 중요 항목 ${section.previousDetails.length}개 보기</summary><ul>${section.previousDetails.map((detail) => `<li>${escapeHTML(detail)}</li>`).join("")}</ul></details>` : ""}</article>`;
  const renderRemovedSection = (section) => {
    const details = Array.isArray(section.importantDetails) ? section.importantDetails : [];
    const extraCount = Math.max(0, details.length - 4);
    return `<article class="patch-diff-item patch-diff-removed"><div><span>이전 패치 전용</span><strong>${escapeHTML(section.heading)}</strong></div><p>${renderSentenceLines(section.summary || "")}</p>${details.length ? `<div class="expandable-list-wrap"><ul>${details.map((detail, idx) => `<li${idx >= 4 ? ' class="is-extra-item"' : ""}>${escapeHTML(detail)}</li>`).join("")}</ul>${extraCount ? `<button type="button" class="expand-list-button" data-action="toggle-more-list" data-more-label="나머지 ${extraCount}개 항목 더보기" data-less-label="항목 접기" aria-expanded="false">나머지 ${extraCount}개 항목 더보기 <span aria-hidden="true">▾</span></button>` : ""}</div>` : ""}</article>`;
  };
  const changes = comparison.addedSections.length || comparison.changedSections.length || comparison.removedSections.length;
  const addedChips = comparison.addedSections.length ? `<section class="patch-diff-group"><h3>이번 업데이트에서 새로 추가된 파트</h3><p class="patch-diff-hint">중복을 줄이기 위해 제목만 표시합니다. 항목을 누르면 해당 파트 상세로 바로 이동합니다.</p><div class="patch-added-chips">${comparison.addedSections.map((section) => {
    const targetIdx = sectionIndexByHeading.get(normalizeChatText(section.heading));
    const count = Array.isArray(section.importantDetails) ? section.importantDetails.length : 0;
    return Number.isInteger(targetIdx)
      ? `<button type="button" class="patch-added-chip" data-action="jump-to-section" data-section-index="${targetIdx}"><strong>${escapeHTML(section.heading)}</strong>${count ? `<span>${count}건</span>` : ""}<i aria-hidden="true">→</i></button>`
      : `<span class="patch-added-chip static"><strong>${escapeHTML(section.heading)}</strong>${count ? `<span>${count}건</span>` : ""}</span>`;
  }).join("")}</div></section>` : "";
  const changedBlock = comparison.changedSections.length
    ? `<section class="patch-diff-group"><h3>공통 파트의 변경 후보</h3>${comparison.changedSections.map(renderChanged).join("")}</section>`
    : "";
  const removedBlock = comparison.removedSections.length
    ? `<details class="patch-removed-accordion"><summary><span>이전 패치(${escapeHTML(previous.date || "이전")})에만 있던 파트 ${comparison.removedSections.length}개 보기</span></summary><div class="patch-removed-list">${comparison.removedSections.map(renderRemovedSection).join("")}</div></details>`
    : "";
  return `
    <div class="patch-comparison-content">
      <div class="patch-diff-stats">
        <div><span>비교 기준</span><strong>${escapeHTML(previous.date || "이전 업데이트")}</strong></div>
        <div><span>새 파트</span><strong>${comparison.addedSections.length}개</strong></div>
        <div><span>변경 후보</span><strong>${comparison.changedSections.length}개</strong></div>
        <div><span>이전 전용</span><strong>${comparison.removedSections.length}개</strong></div>
      </div>
      <p class="patch-comparison-note"><a href="${escapeHTML(previous.url || "")}" target="_blank" rel="noopener noreferrer">이전 업데이트 원문 ↗</a>과 이번 업데이트의 파트·중요 항목을 비교했습니다. 실제 적용 수치는 두 공식 원문에서 확인해 주세요.</p>
      ${!changes ? `<div class="patch-diff-empty"><strong>분석된 항목에서 뚜렷한 차이를 찾지 못했습니다.</strong><span>세부 수치와 적용 범위는 각 업데이트 원문에서 확인해 주세요.</span></div>` : `<div class="patch-diff-groups">${changedBlock}${addedChips}${removedBlock}</div>`}
      <a class="patch-diff-current-source" href="${escapeHTML(item.url || "")}" target="_blank" rel="noopener noreferrer">이번 업데이트 원문 ↗</a>
    </div>`;
}

function buildPatchTaskRecommendations(targetGameId = "aion2") {
  const items = [...newsItemsForGame(targetGameId)].sort((left, right) => String(right.postedAt || "").localeCompare(String(left.postedAt || "")));
  const candidates = [];
  for (const item of items) {
    const lines = taskEvidenceLines(item);
    const fullText = `${item.title || ""} ${item.summary || ""} ${item.analysis || ""} ${lines.join(" ")}`;
    for (const rule of patchTaskRules) {
      if (rule.sourceKey && item.sourceKey !== rule.sourceKey) continue;
      if (!rule.match.test(fullText)) continue;
      const evidence = lines.find((line) => rule.evidence.test(line)) || item.summary || item.title;
      const due = taskDueDate(item, rule, lines);
      const dueAt = due.value;
      if (dueAt && calendarDaysUntil(dueAt) < 0) continue;
      candidates.push({
        id: `recommend-${item.id}-${rule.id}`,
        title: rule.title,
        evidence,
        item,
        dueAt,
        dueLabel: due.label,
        priority: rule.priority,
        priorityLabel: dueAt ? "기한 확인" : rule.priority <= 2 ? "먼저 확인" : "패치 점검",
      });
    }
  }
  return candidates.sort((left, right) => {
    if (left.dueAt && right.dueAt && left.dueAt !== right.dueAt) return left.dueAt.localeCompare(right.dueAt);
    if (left.dueAt !== right.dueAt) return left.dueAt ? -1 : 1;
    return left.priority - right.priority || String(right.item.postedAt || "").localeCompare(String(left.item.postedAt || ""));
  }).slice(0, 12);
}

function renderTask(task, checked) {
  const due = task.dueAt ? `${task.dueLabel} · ${formatDisplayDate(task.dueAt)}` : task.priorityLabel;
  return `
    <div class="task-row ${checked ? "completed" : ""}">
      <button class="task-check" data-action="toggle-task" data-id="${escapeHTML(task.id)}" aria-label="${checked ? "완료 취소" : "완료 표시"}" aria-pressed="${Boolean(checked)}">${checked ? "✓" : ""}</button>
      <div class="task-copy"><div class="task-title-line"><strong>${escapeHTML(task.title)}</strong><span class="task-suggestion-tag">추천</span></div><p class="task-evidence">게시물 근거: ${escapeHTML(task.evidence)}</p><a href="${escapeHTML(newsDetailHref(task.item))}">근거 ${escapeHTML(displayNewsCategory(task.item))} · ${escapeHTML(task.item.title)}</a></div>
      <span class="task-due">${escapeHTML(due)}</span>
    </div>`;
}

function renderHistoryPage(targetGameId = "aion2") {
  const isDokkaebi = targetGameId === "dokkaebi-world";
  const presets = isDokkaebi
    ? ["전체", "업데이트", "이벤트", "보상·선물", "점검", "신규 서버", "거래소", "제재"]
    : ["전체", "검성", "수호성", "살성", "권성", "호법성", "궁성", "마도성", "정령성", "치유성", "어비스", "던전", "쿠폰·보상"];
  const userKws = watchKeywords().filter((kw) => !presets.includes(kw));
  const chips = [...presets, ...userKws];
  const activeFilter = chips.includes(state.historyFilter) ? state.historyFilter : "전체";
  const query = state.historyQuery.trim().toLocaleLowerCase("ko-KR");
  const filterTokens = activeFilter === "전체"
    ? []
    : activeFilter.split(/[·,/]/).map((t) => t.trim().toLocaleLowerCase("ko-KR")).filter(Boolean);

  const items = [...newsItemsForGame(targetGameId)]
    .sort((left, right) => String(right.postedAt || "").localeCompare(String(left.postedAt || "")));

  const timeline = [];
  for (const item of items) {
    const sections = Array.isArray(item.sections) && item.sections.length
      ? item.sections.map((section, idx) => ({ section, idx }))
      : [{ section: { heading: item.title, summary: item.summary || item.excerpt || "", importantDetails: item.keyPoints || [] }, idx: 0 }];
    for (const { section, idx } of sections) {
      const text = `${item.title || ""} ${displayNewsCategory(item)} ${section.heading || ""} ${section.summary || ""} ${(section.importantDetails || []).join(" ")}`.toLocaleLowerCase("ko-KR");
      if (filterTokens.length && !filterTokens.some((tok) => text.includes(tok))) continue;
      if (query && !text.includes(query)) continue;
      timeline.push({ item, section, idx });
    }
  }

  return `
    <main class="page-width game-page listing-page history-page">
      ${renderGameIntro("패치 변경 히스토리", "직업·콘텐츠·키워드별로 그동안의 패치와 공지 변경 이력을 날짜순 타임라인으로 추적하세요.", "패치 히스토리", targetGameId)}
      <section class="content-section feed-section">
        <div class="feed-tools">
          <label class="search-field news-search-field">
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.5"/><path d="m16 16 4 4"/></svg>
            <input id="history-search" type="search" value="${escapeHTML(state.historyQuery)}" placeholder="직업, 스킬, 던전, 아이템 이름으로 이력 검색" autocomplete="off" aria-label="패치 히스토리 검색" />
          </label>
          <div class="filter-row" aria-label="히스토리 키워드 필터">
            ${chips.map((label) => `<button class="filter-chip ${activeFilter === label ? "selected" : ""}" type="button" data-action="history-filter" data-filter="${escapeHTML(label)}" aria-pressed="${activeFilter === label}">${escapeHTML(label)}</button>`).join("")}
          </div>
        </div>
        <div class="section-heading list-heading"><div><h2>${activeFilter === "전체" ? "전체 변경 타임라인" : `'${escapeHTML(activeFilter)}' 변경 이력`}</h2><p>일치하는 파트 <span>${timeline.length}건</span></p></div></div>
        ${timeline.length
          ? `<div class="history-timeline">${timeline.slice(0, 60).map(({ item, section, idx }) => {
              const details = Array.isArray(section.importantDetails) ? section.importantDetails.slice(0, 3) : [];
              return `<article class="history-entry">
                <div class="history-entry-date">
                  <time>${escapeHTML(item.date)}</time>
                  <span class="category-pill category-${categoryClass(displayNewsCategory(item))}">${escapeHTML(displayNewsCategory(item))}</span>
                </div>
                <div class="history-entry-card">
                  <div class="history-entry-head">
                    <strong>${escapeHTML(section.heading)}</strong>
                    <a href="${escapeHTML(newsDetailHref(item))}?section=${idx}">해당 파트 보기 →</a>
                  </div>
                  <p class="history-entry-origin">${escapeHTML(item.title)}</p>
                  ${section.summary ? `<p class="history-entry-summary">${highlightDetailText(splitSentences(section.summary).slice(0, 2).join(" "))}</p>` : ""}
                  ${details.length ? `<ul class="history-entry-details">${details.map((d) => `<li>${highlightDetailText(d)}</li>`).join("")}</ul>` : ""}
                </div>
              </article>`;
            }).join("")}</div>`
          : `<div class="empty-state"><span aria-hidden="true">⌕</span><strong>일치하는 변경 이력이 없습니다.</strong><p>다른 직업명이나 콘텐츠 키워드를 선택해 보세요.</p></div>`}
      </section>
    </main>`;
}

function renderTasksPage(targetGameId = "aion2") {
  const checked = savedTasks();
  const taskItems = buildPatchTaskRecommendations(targetGameId);
  const count = taskItems.filter((task) => checked[task.id]).length;
  return `
    <main class="page-width game-page listing-page tasks-page">
      ${renderGameIntro("패치 후 할 일", "크롤링된 공지의 핵심 정보에서 먼저 할 일을 추천합니다.", "할 일", targetGameId)}
      <section class="task-panel">
        <div class="task-panel-heading"><div><span class="page-eyebrow">PATCH ACTIONS</span><h2>패치 후 추천 할 일</h2></div><span class="task-progress">${count} / ${taskItems.length} 완료</span></div>
        <p class="section-description">요약·분석과 중요 항목에서 쿠폰, 신청 기간, 이벤트 조건, 변경 단서를 찾아 우선순위를 정합니다. 추천 근거와 원문을 확인한 뒤 체크해 보세요.</p>
        ${taskItems.length ? `<div class="task-list">${taskItems.map((task) => renderTask(task, checked[task.id])).join("")}</div>` : `<div class="task-empty"><strong>추천할 할 일이 아직 없습니다.</strong><p>다음 크롤링에서 실행할 내용이 있는 공지를 수집하면 이곳에 표시됩니다.</p></div>`}
        <div class="task-legend"><span><i class="legend-suggestion"></i>게시물에서 추정한 추천</span><span><i class="legend-official"></i>원문 근거 연결</span></div>
      </section>
    </main>`;
}

function splitSentences(value) {
  return String(value || "")
    .replace(/\r\n?/g, "\n")
    .split(/\n+/)
    .flatMap((paragraph) => paragraph.trim().replace(/[ \t]+/g, " ")
      .replace(/([가-힣][.!?]["'”’」』]?)\s+(?=[A-Za-z0-9가-힣“‘"'(])/gu, "$1\n")
      .split(/\n+/))
    .map((line) => line.trim())
    .filter(Boolean);
}

function highlightDetailText(value) {
  return escapeHTML(value)
    .replace(/(상향|증가|추가|개선|확장|신규|초기화|재적용)/gu, '<mark class="detail-hl-up">$1</mark>')
    .replace(/(하향|감소|제거|제한|불가능|불가|종료|만료|미지급)/gu, '<mark class="detail-hl-down">$1</mark>')
    .replace(/(\d[\d,.]*(?:%|원|키나|칸|초|분|시|회|개|단계|중첩|월\s*\d{1,2}일))/gu, '<strong class="detail-hl-num">$1</strong>');
}

function renderDetailEvents(events) {
  if (!Array.isArray(events) || !events.length) return "";
  const typeLabel = { event: "이벤트", season: "시즌·패스", "server-transfer": "서버 이전", "reward-deadline": "보상 기한", policy: "정책", other: "일정" };
  const formatRange = (event) => {
    const start = event.startAt ? formatDisplayDate(event.startAt) : "";
    const end = event.endAt ? formatDisplayDate(event.endAt) : "";
    const deadline = event.deadlineAt ? `마감 ${formatDisplayDate(event.deadlineAt)}` : "";
    if (start && end && start !== end) return `${start} ~ ${end}${deadline ? ` · ${deadline}` : ""}`;
    if (start) return `${start}${deadline ? ` · ${deadline}` : ""}`;
    return deadline || "일정 확인";
  };
  const renderCard = (event, index) => `
    <div class="detail-event-card${index >= 4 ? " is-extra-item" : ""}">
      <div class="detail-event-top"><span class="detail-event-type">${escapeHTML(typeLabel[event.type] || "일정")}</span><span class="detail-event-date">${escapeHTML(formatRange(event))}</span></div>
      <strong>${escapeHTML(event.title)}</strong>
      ${event.reward && event.reward !== "없음" ? `<p class="detail-event-meta"><b>보상</b> ${escapeHTML(event.reward)}</p>` : ""}
      ${Array.isArray(event.conditions) && event.conditions.length ? `<p class="detail-event-meta"><b>조건</b> ${escapeHTML(event.conditions.join(" · "))}</p>` : ""}
    </div>`;
  const extraCount = Math.max(0, events.length - 4);
  return `
    <div class="detail-events-wrap expandable-list-wrap">
      <div class="detail-events-head"><h3>핵심 일정 · 혜택</h3><span>${events.length}건</span></div>
      <div class="detail-events-grid">${events.map(renderCard).join("")}</div>
      ${extraCount ? `<button type="button" class="expand-list-button" data-action="toggle-more-list" data-more-label="나머지 일정 ${extraCount}건 더보기" data-less-label="일정 접기" aria-expanded="false">나머지 일정 ${extraCount}건 더보기 <span aria-hidden="true">▾</span></button>` : ""}
    </div>`;
}

function renderDetail(id, targetGameId = "aion2") {
  const isDokkaebi = targetGameId === "dokkaebi-world";
  const pool = newsItemsForGame(targetGameId);
  const item = pool.find((news) => news.id === id);
  const fallbackHref = isDokkaebi ? "#/game/dokkaebi-world" : "#/aion2";
  const fallbackName = isDokkaebi ? "도깨비의 세계" : "아이온2";
  if (!item || (!isDokkaebi && ((item.sourceKey === "cm-story" || item.category === "CM 이야기" || item.category === "CM 아지트") && !isAionCmStory(item)))) {
    return `<main class="page-width not-found"><h1>정보를 찾을 수 없어요.</h1><a class="primary-button" href="${fallbackHref}">${fallbackName} 정보로 돌아가기</a></main>`;
  }
  const sectionQuery = new URLSearchParams(currentRoute().split("?")[1] || "").get("section");
  const targetSectionIndex = sectionQuery && /^\d+$/.test(sectionQuery) ? Number(sectionQuery) : -1;
  if (state.detailItemId !== item.id) {
    state.detailItemId = item.id;
    state.detailTab = "sections";
  }
  if (targetSectionIndex >= 0) state.detailTab = "sections";
  const hasComparison = item.sourceKey === "update";
  if (state.detailTab === "comparison" && !hasComparison) state.detailTab = "sections";

  const bookmarked = isSaved(item.id);
  const summaryLines = splitSentences(item.summary || item.excerpt || "요약 정보를 준비하지 못했습니다. 공식 원문을 확인해 주세요.");
  const analysisLines = splitSentences(item.analysis || "");
  const keyPoints = Array.isArray(item.keyPoints) ? item.keyPoints : [];
  const sections = Array.isArray(item.sections) ? item.sections : [];
  const events = Array.isArray(item.events) ? item.events : [];
  const tasksHref = isDokkaebi ? "#/game/dokkaebi-world/tasks" : "#/aion2/tasks";
  const listHref = isDokkaebi
    ? `#/game/dokkaebi-world/${({ notice: "notices", update: "updates", event: "events" })[item.sourceKey] || "news"}`
    : `#/aion2/${({ notice: "notices", update: "updates", "cm-story": "cm-stories" })[item.sourceKey] || "news"}`;

  const DETAIL_PREVIEW_LIMIT = 4;
  const userKeywords = watchKeywords();
  const matchedSectionEntries = [];
  if (userKeywords.length && sections.length) {
    sections.forEach((sec, idx) => {
      const text = `${sec.heading || ""} ${sec.summary || ""} ${(sec.importantDetails || []).join(" ")}`.toLocaleLowerCase("ko-KR");
      const matched = userKeywords.filter((kw) => text.includes(kw.toLocaleLowerCase("ko-KR")));
      if (matched.length) matchedSectionEntries.push({ idx, heading: sec.heading, matched });
    });
  }
  const watchImpactBanner = matchedSectionEntries.length
    ? `<section class="article-panel detail-watch-banner" aria-label="내 관심 키워드 변경점">
        <div class="detail-watch-head"><strong>내 관심 키워드 관련 변경점 ${matchedSectionEntries.length}건</strong><a href="#/settings">키워드 관리</a></div>
        <div class="patch-added-chips">${matchedSectionEntries.map((entry) => `<button type="button" class="patch-added-chip" data-action="jump-to-section" data-section-index="${entry.idx}"><span>#${escapeHTML(entry.matched[0])}</span><strong>${escapeHTML(entry.heading)}</strong><i aria-hidden="true">→</i></button>`).join("")}</div>
      </section>`
    : "";

  const sectionsHtml = sections.length
    ? `<div class="detail-sections-toolbar"><p>관심 있는 파트만 펼쳐서 확인할 수 있습니다.</p><button type="button" class="text-toggle-button" data-action="toggle-all-sections" data-expanded="false">모두 펼치기</button></div>
      <div class="analysis-sections">${sections.map((section, index) => {
        const details = Array.isArray(section.importantDetails) ? section.importantDetails : [];
        const isOpen = index === targetSectionIndex;
        const extraCount = Math.max(0, details.length - DETAIL_PREVIEW_LIMIT);
        const sectionSummaryLines = splitSentences(section.summary);
        const linkedPosts = window.todaypatchCommunity?.getPostsForNotice?.(item.id, `section-${index}`) || [];
        return `
          <details class="analysis-section-card" id="analysis-section-${index}" ${isOpen ? "open" : ""}>
            <summary class="analysis-section-trigger">
              <span class="section-index">${String(index + 1).padStart(2, "0")}</span>
              <span class="section-title-group">
                <strong>${escapeHTML(section.heading)}</strong>
                ${sectionSummaryLines[0] ? `<small class="section-preview-line">${escapeHTML(sectionSummaryLines[0])}</small>` : ""}
              </span>
              ${details.length ? `<span class="section-count-pill">${details.length}건</span>` : ""}
              <span class="section-chevron" aria-hidden="true">▾</span>
            </summary>
            <div class="analysis-section-body">
              ${sectionSummaryLines.length ? `<div class="section-summary-copy">${sectionSummaryLines.map((line) => `<p>${highlightDetailText(line)}</p>`).join("")}</div>` : ""}
              ${details.length ? `<div class="expandable-list-wrap"><ul class="section-detail-list">${details.map((detail, detailIndex) => `<li${detailIndex >= DETAIL_PREVIEW_LIMIT ? ' class="is-extra-item"' : ""}>${highlightDetailText(detail)}</li>`).join("")}</ul>${extraCount ? `<button type="button" class="expand-list-button" data-action="toggle-more-list" data-more-label="나머지 ${extraCount}개 세부 항목 더보기" data-less-label="세부 항목 접기" aria-expanded="false">나머지 ${extraCount}개 세부 항목 더보기 <span aria-hidden="true">▾</span></button>` : ""}</div>` : ""}
              <div class="section-annotation-bar">
                <div class="section-annotation-posts">
                  ${linkedPosts.length
                    ? `<span class="section-annotation-label">유저 검증·후기 ${linkedPosts.length}건</span>${linkedPosts.slice(0, 3).map((post) => `<a class="section-annotation-link" href="#/community/post/${encodeURIComponent(post.id)}">${escapeHTML(post.title)} <small>♡ ${post.likesCount || 0}</small></a>`).join("")}`
                    : `<span class="section-annotation-empty">이 파트에 대한 첫 체감 후기나 질문을 남겨보세요.</span>`}
                </div>
                <a class="section-annotation-write" href="#/community/new?gameId=${encodeURIComponent(targetGameId)}&type=discussion&newsId=${encodeURIComponent(item.id)}&ref=section-${index}">이 파트 후기·질문 쓰기 →</a>
              </div>
            </div>
          </details>`;
      }).join("")}</div>`
    : keyPoints.length
      ? `<ul class="key-point-list">${keyPoints.map((point) => `<li>${highlightDetailText(point)}</li>`).join("")}</ul>`
      : `<p class="detail-tab-empty">파트별 세부 항목이 없습니다. 공식 원문을 확인해 주세요.</p>`;

  const analysisHtml = analysisLines.length
    ? `<div class="analysis-tab-content">
        <p class="analysis-tab-lead">이번 공지에서 이용자가 직접 챙겨야 할 영향과 주의사항을 정리했습니다.</p>
        <ul class="analysis-checklist">${analysisLines.map((line) => `<li>${highlightDetailText(line)}</li>`).join("")}</ul>
        <div class="analysis-tab-links"><a class="secondary-button" href="${tasksHref}">패치 후 할 일에서 체크하기 →</a><a class="article-source-link" href="${escapeHTML(item.url)}" target="_blank" rel="noopener noreferrer">공식 본문 링크 열기 <span aria-hidden="true">↗</span></a></div>
      </div>`
    : `<p class="detail-tab-empty">이용자 관점 분석 정보가 없습니다. 공식 원문을 확인해 주세요.</p>`;

  const comparisonHtml = hasComparison ? renderPatchComparison(item) : "";
  const activeTabBody = state.detailTab === "analysis"
    ? analysisHtml
    : state.detailTab === "comparison" && hasComparison
      ? comparisonHtml
      : sectionsHtml;

  const tocHtml = sections.length > 1
    ? `<section class="source-panel detail-toc-panel"><span class="page-eyebrow">SECTION JUMP</span><h2>파트 바로가기</h2><nav class="detail-toc-list" aria-label="파트 바로가기">${sections.map((section, index) => `<button type="button" class="detail-toc-item" data-action="jump-to-section" data-section-index="${index}"><span>${String(index + 1).padStart(2, "0")}</span><strong>${escapeHTML(section.heading)}</strong></button>`).join("")}</nav></section>`
    : "";

  return `
    <main class="page-width game-page detail-page">
      ${renderGameIntro("게시물 상세", "핵심 요약부터 파트별 상세·비교까지 한눈에 확인하세요.", "게시물 상세", targetGameId)}
      <div class="detail-layout">
        <article class="detail-main">
          <div class="detail-title-row"><div><span class="category-pill category-${categoryClass(displayNewsCategory(item))}">${escapeHTML(displayNewsCategory(item))}</span><h1>${escapeHTML(item.title)}</h1></div><div class="detail-title-actions"><button class="secondary-button detail-share-button" type="button" data-action="share-patch-summary" data-id="${escapeHTML(item.id)}" title="디스코드·카톡방 공유용 요약 복사">요약 공유 복사</button><button class="bookmark-button detail-bookmark ${bookmarked ? "saved" : ""}" data-action="bookmark" data-id="${item.id}" aria-label="${bookmarked ? "북마크 해제" : "북마크 저장"}" aria-pressed="${bookmarked}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 4.75A1.75 1.75 0 0 1 8.25 3h7.5a1.75 1.75 0 0 1 1.75 1.75V21l-5.5-3.8L6.5 21V4.75Z" /></svg></button></div></div>
          <section class="article-panel summary-panel">
            <div class="panel-heading"><h2>1차 핵심 요약</h2><span class="summary-badge">전체 흐름</span></div>
            <ul class="summary-list">${summaryLines.map((line) => `<li>${highlightDetailText(line)}</li>`).join("")}</ul>
            ${renderDetailEvents(events)}
          </section>
          ${watchImpactBanner}
          <section class="article-panel detail-explorer" aria-label="상세 분석 탐색">
            <div class="detail-tabs" role="tablist" aria-label="상세 정보 탭">
              <button type="button" role="tab" class="detail-tab ${state.detailTab === "sections" ? "active" : ""}" aria-selected="${state.detailTab === "sections"}" data-action="detail-tab" data-tab="sections">파트별 핵심 ${sections.length ? `<span>${sections.length}</span>` : ""}</button>
              <button type="button" role="tab" class="detail-tab ${state.detailTab === "analysis" ? "active" : ""}" aria-selected="${state.detailTab === "analysis"}" data-action="detail-tab" data-tab="analysis">이용자 관점 분석</button>
              ${hasComparison ? `<button type="button" role="tab" class="detail-tab ${state.detailTab === "comparison" ? "active" : ""}" aria-selected="${state.detailTab === "comparison"}" data-action="detail-tab" data-tab="comparison">이전 패치 비교</button>` : ""}
            </div>
            <div class="detail-tab-panel" role="tabpanel">${activeTabBody}</div>
          </section>
          <section class="article-panel community-notice-actions"><div><span class="page-eyebrow">DISCUSS THIS NOTICE</span><h2>이 공지에 대해 이야기해 보세요</h2><p>공식 원문과 필요한 분석 항목을 연결해 질문하거나 토론할 수 있습니다.</p></div><div><a class="secondary-button" href="#/community/new?gameId=${encodeURIComponent(targetGameId)}&type=question&newsId=${encodeURIComponent(item.id)}">이 공지로 질문하기</a><a class="primary-button" href="#/community/new?gameId=${encodeURIComponent(targetGameId)}&type=discussion&newsId=${encodeURIComponent(item.id)}">토론 시작하기</a></div></section>
          <section class="article-panel action-panel"><div><strong>정보가 정확하지 않나요?</strong><p>날짜, 수치, 직업 정보나 출처 오류를 운영팀 건의함으로 바로 제보할 수 있습니다.</p></div><button class="secondary-button" data-action="report" data-id="${escapeHTML(item.id)}">오류 제보</button></section>
          <a class="back-link" href="${listHref}">← ${escapeHTML(displayNewsCategory(item))} 목록</a>
        </article>
        <aside class="detail-side">
          <section class="source-panel"><span class="page-eyebrow">OFFICIAL SOURCE</span><h2>공식 게시물</h2><p>${escapeHTML(displayNewsSource(item))}에서 수집한 내용을 정리했습니다. 정확한 조건은 원문에서 확인해 주세요.</p><div class="source-status-list"><div><span>게시판</span><strong>${escapeHTML(displayNewsCategory(item))}</strong></div><div><span>게시일</span><strong>${escapeHTML(item.date)}</strong></div><div><span>수정일</span><strong>${item.updatedAt ? escapeHTML(formatDisplayDate(item.updatedAt)) : "기록 없음"}</strong></div></div><a class="secondary-button full-width" href="${escapeHTML(item.url)}" target="_blank" rel="noopener noreferrer">공식 본문 열기 <span aria-hidden="true">↗</span></a></section>
          ${tocHtml}
        </aside>
      </div>
    </main>`;
}

function renderSentenceLines(value) {
  return String(value || "")
    .replace(/\r\n?/g, "\n")
    .split(/\n+/)
    .flatMap((paragraph) => paragraph.trim().replace(/[ \t]+/g, " ")
      .replace(/([가-힣][.!?]["'”’」』]?)\s+(?=[A-Za-z0-9가-힣“‘"'(])/gu, "$1\n")
      .split(/\n+/))
    .filter(Boolean)
    .map(escapeHTML)
    .join("<br />");
}

function renderModal() {
  return `<dialog class="app-dialog" id="app-dialog" aria-labelledby="dialog-title"><div id="dialog-content"></div></dialog><dialog class="app-dialog tutorial-dialog" id="tutorial-dialog" aria-labelledby="tutorial-title"></dialog><div class="toast" id="toast" role="status" aria-live="polite"></div>`;
}

function normalizeChatText(value) {
  return String(value || "").normalize("NFKC").toLocaleLowerCase("ko-KR").replace(/[^a-z0-9가-힣]/g, "");
}

function chatKnowledgeLines(item) {
  const lines = [
    { text: item.title, kind: "title", weight: 1.2 },
    { text: `${displayNewsCategory(item) || ""} ${displayNewsSource(item) || ""}`, kind: "category", weight: .8 },
    { text: item.summary, kind: "summary", weight: 1 },
    { text: item.analysis, kind: "analysis", weight: .85 },
    { text: item.excerpt, kind: "summary", weight: .65 },
    ...(Array.isArray(item.keyPoints) ? item.keyPoints.map((text) => ({ text, key: normalizeChatText(text), kind: "detail", weight: 1.8 })) : []),
    ...(Array.isArray(item.sections) ? item.sections.flatMap((section, sectionIndex) => [
      { text: `${section.heading || ""} ${section.summary || ""}`, kind: "section", weight: 1.4, sectionIndex },
      ...(Array.isArray(section.importantDetails) ? section.importantDetails.map((text) => ({
        text: `${section.heading || ""} ${text}`,
        key: normalizeChatText(text),
        kind: "detail",
        weight: 2.2,
        sectionIndex,
      })) : []),
    ]) : []),
  ];

  const extractedEvents = (Array.isArray(item.events) && item.events.length ? item.events : legacyCalendarEvents(item));
  for (const event of extractedEvents) {
    const kindLabel = { event: "이벤트", season: "시즌", "server-transfer": "서버 이전", "reward-deadline": "쿠폰 보상", policy: "정책", other: "일정" }[event.type] || "일정";
    const eventDates = [event.startAt && `시작 ${event.startAt}`, event.endAt && `종료 ${event.endAt}`, event.deadlineAt && `마감 ${event.deadlineAt}`].filter(Boolean);
    if (eventDates.length) lines.push({ text: `${event.title || ""} ${kindLabel} ${eventDates.join(" ")}`, kind: "date", weight: 2.5 });
    for (const condition of event.conditions || []) lines.push({ text: `${event.title || ""} 조건 ${condition}`, key: normalizeChatText(condition), kind: "condition", weight: 2.3 });
    if (event.reward) lines.push({ text: `${event.title || ""} 보상 ${event.reward}`, kind: "reward", weight: 2.3 });
    if (event.details) lines.push({ text: `${event.title || ""} ${event.details}`, kind: "detail", weight: 1.4 });
  }

  const unique = new Map();
  for (const line of lines) {
    if (typeof line.text !== "string" || !line.text.trim()) continue;
    const key = line.key || normalizeChatText(line.text);
    const existing = unique.get(key);
    if (!existing || line.weight > existing.weight) unique.set(key, line);
  }
  return [...unique.values()];
}

const chatStopWords = new Set([
  "알려줘", "알려주세요", "해주세요", "해줘", "있어", "있나요", "어떻게", "무엇", "뭐", "뭐야", "어떤", "인가요", "대한", "관련", "좀", "수", "있는", "하나요", "할까", "할수", "혹시", "그냥", "정도", "내용", "정보", "쓸", "쓰다", "되나요", "되는",
]);
const chatLexicon = [
  "쿠폰코드", "서버이전", "이전신청", "사용기간", "수령조건", "신청조건", "피해량", "계정당", "쿠폰", "코드", "보상", "수령", "지급", "획득", "만료", "기한", "기간", "시작", "종료", "마감", "서버", "이전", "신청", "접수", "정산", "한도", "이벤트", "출석", "접속", "조건", "대상", "참여", "방법", "경로", "등록", "직업", "클래스", "스킬", "검성", "수호성", "살성", "권성", "호법성", "궁성", "치유성", "업데이트", "패치", "변경", "밸런스", "상향", "하향", "시즌", "미션", "일정", "아이템", "강화",
];
const chatKeywordMap = {
  "쿠폰": ["쿠폰", "쿠폰코드", "등록", "코드", "만료", "사용기간"],
  "코드": ["쿠폰", "쿠폰코드", "등록번호", "쿠폰번호"],
  "사용": ["이용", "기간", "기한", "만료", "등록"],
  "보상": ["보상", "지급", "수령", "획득", "아이템"],
  "수령": ["받", "지급", "획득", "등록", "쿠폰"],
  "받": ["받", "지급", "수령", "획득", "보상"],
  "신청": ["신청", "접수", "이전기간", "신청시작", "신청마감"],
  "이전": ["서버이전", "무료이전", "이전신청", "재적용", "정산한도"],
  "서버": ["서버이전", "이전신청", "무료이전"],
  "이벤트": ["이벤트", "접속", "출석", "참여", "기간"],
  "조건": ["조건", "대상", "계정당", "참여", "접속", "수령", "신청", "방법"],
  "방법": ["방법", "경로", "등록", "입력", "이용", "신청", "설정"],
  "어디서": ["경로", "페이지", "등록", "입력", "메뉴", "이용"],
  "참여": ["참여", "접속", "출석", "시간", "대상", "조건"],
  "기간": ["기간", "시작", "종료", "만료", "마감", "기한"],
  "날짜": ["날짜", "시작", "종료", "만료", "마감", "일시", "기간"],
  "언제": ["시작", "종료", "기간", "일시", "날짜", "마감", "기한"],
  "종료": ["종료", "끝", "마감", "만료", "기한"],
  "직업": ["클래스", "스킬", "밸런스", "검성", "수호성", "살성", "권성", "호법성", "궁성", "치유성"],
  "클래스": ["직업", "스킬", "밸런스", "검성", "수호성", "살성", "권성", "호법성", "궁성", "치유성"],
  "스킬": ["스킬", "피해량", "계수", "효과", "밸런스"],
  "버프": ["상향", "피해량", "계수", "개선", "효과"],
  "너프": ["하향", "피해량", "계수", "조정", "효과"],
  "바뀌": ["변경", "조정", "추가", "개선", "수정", "패치"],
  "바뀜": ["변경", "조정", "추가", "개선", "수정", "패치"],
  "바뀐": ["변경", "조정", "추가", "개선", "수정", "패치"],
  "달라": ["변경", "조정", "추가", "개선", "수정"],
  "성능": ["피해량", "계수", "스킬", "밸런스", "상향", "하향"],
  "패치": ["업데이트", "변경", "조정", "추가", "개선", "수정"],
  "시즌": ["시즌", "시즌미션", "종료", "보상"],
};

function extractChatTokens(value) {
  const suffixes = /(으로부터|에서부터|한테서|에게서|으로|에서|부터|까지|한테|에게|이라면|이랑|하고|은|는|이|가|을|를|의|에|도|만|로|와|과|할|한|된|하는|했어요|했어)$/u;
  const rawTokens = String(value || "").toLocaleLowerCase("ko-KR").match(/[a-z0-9]+|[가-힣]{2,}/g) || [];
  const tokens = [];
  for (const rawToken of rawTokens) {
    const token = rawToken.replace(/(받으려면|받으면|받을수|받을|받지|받는)$/u, "받")
      .replace(/(쓰려면|사용하려면|사용하면|쓸수|쓸)$/u, "사용")
      .replace(/(바뀌었어|바뀌었|바뀐거|바뀜|바뀌는|달라졌어|달라졌|달라진|달라짐)$/u, "변경")
      .replace(suffixes, "");
    if (token.length >= 2 && !chatStopWords.has(token)) tokens.push(token);
    for (const keyword of chatLexicon) if (token.includes(keyword)) tokens.push(keyword);
  }
  return [...new Set(tokens.filter((token) => token.length >= 2 && !chatStopWords.has(token)))];
}

function analyzeChatQuestion(question, previousQuestion = "") {
  const initialTokens = extractChatTokens(question);
  const knownTopics = /쿠폰|서버|이전|이벤트|출석|접속|피시방|pc방|직업|클래스|스킬|검성|수호성|살성|권성|호법성|궁성|치유성|시즌|정산|아이템|업데이트|패치/iu;
  const followUp = /그럼|그거|그것|그중|그건|해당|그 내용|그 날짜|그 보상|그 조건/iu.test(question)
    || (!knownTopics.test(question) && initialTokens.length <= 3);
  const searchText = followUp && previousQuestion ? `${previousQuestion} ${question}` : question;
  const normalizedQuestion = normalizeChatText(searchText);
  const primaryTerms = extractChatTokens(searchText).map(normalizeChatText);
  const expandedTerms = new Set();
  const appendAliases = (aliases) => aliases.forEach((alias) => {
    const normalized = normalizeChatText(alias);
    if (normalized.length >= 2) expandedTerms.add(normalized);
  });

  for (const term of primaryTerms) appendAliases(chatKeywordMap[term] || []);
  const has = (pattern) => pattern.test(normalizedQuestion);
  const intents = {
    date: has(/언제|날짜|기간|기한|며칠|몇시|시각|일시/),
    deadline: has(/언제까지|끝|종료|마감|만료|기한|까지|마지막/),
    start: has(/언제부터|시작|오픈|접수/),
    condition: has(/조건|대상|참여|신청|수령|받|획득|방법|필요|가능/),
    method: has(/어디|어떻게|방법|경로|등록|입력|메뉴|사용법/),
    reward: has(/보상|아이템|쿠폰|지급|수령|받|획득/),
    class: has(/직업|클래스|스킬|밸런스|버프|너프|상향|하향|검성|수호성|살성|권성|호법성|궁성|치유성/),
    change: has(/바뀌|달라|변경|패치|추가|수정|조정|개선|신규|좋아졌|강화/),
    notice: has(/공지|안내/),
    update: has(/업데이트|패치노트/),
    cmStory: has(/cm아지트|cm이야기|운영소식/),
  };

  if (has(/쿠폰|쿠폰코드|코드|쿠폰번호/)) appendAliases(["쿠폰", "등록", "코드", "사용기간", "만료", "보상"]);
  if (has(/서버이전|무료이전|이전신청|서버옮기/)) appendAliases(["서버이전", "신청", "접수", "기간", "정산", "한도", "재적용"]);
  if (has(/이벤트|출석|접속|피시방|pc방/)) appendAliases(["이벤트", "접속", "출석", "응모", "경품", "시간", "기간", "조건"]);
  if (intents.class) appendAliases(["직업", "클래스", "스킬", "피해량", "계수", "효과", "밸런스", "상향", "하향"]);
  if (intents.change) appendAliases(["변경", "조정", "추가", "개선", "수정", "신규", "밸런스", "콘텐츠"]);
  if (intents.date) appendAliases(["시작", "종료", "기간", "일시", "날짜", "마감", "기한", "만료"]);
  if (intents.condition) appendAliases(["조건", "대상", "계정당", "접속", "참여", "신청", "수령", "방법", "필수"]);
  if (intents.method) appendAliases(["방법", "경로", "등록", "입력", "페이지", "메뉴", "이용"]);

  const phrases = [];
  for (let index = 0; index < primaryTerms.length - 1; index += 1) phrases.push(`${primaryTerms[index]}${primaryTerms[index + 1]}`);
  return { normalizedQuestion, primaryTerms: [...new Set(primaryTerms)], expandedTerms: [...expandedTerms], phrases, intents };
}

function buildChatTermWeights(query) {
  const corpus = newsItems.filter(isAionNewsItem).map((item) => normalizeChatText(chatKnowledgeLines(item).map((line) => line.text).join(" ")));
  const terms = [...new Set([...query.primaryTerms, ...query.expandedTerms])];
  return new Map(terms.map((term) => {
    const documentFrequency = corpus.reduce((count, document) => count + Number(document.includes(term)), 0);
    const inverseDocumentFrequency = 1 + Math.log((corpus.length + 1) / (documentFrequency + 1));
    return [term, inverseDocumentFrequency];
  }));
}

function scoreChatEvidence(line, query, termWeights) {
  const normalized = normalizeChatText(line.text);
  const primaryHits = query.primaryTerms.filter((term) => term.length >= 2 && normalized.includes(term));
  const expandedHits = query.expandedTerms.filter((term) => normalized.includes(term));
  const primaryScore = primaryHits.reduce((total, term) => total + (termWeights.get(term) || 1) * 3.2, 0);
  const expandedScore = Math.min(
    expandedHits.reduce((total, term) => total + (termWeights.get(term) || 1) * .55, 0),
    Math.max(1.5, primaryScore * .8),
  );
  let score = primaryScore + expandedScore;
  if (query.phrases.some((phrase) => phrase.length >= 4 && normalized.includes(phrase))) score += 2.5;
  if (line.kind === "title" && primaryHits.length) score += 1.2;

  const hasDate = /\d{4}[-./년]\s*\d{1,2}|\d{1,2}\s*월\s*\d{1,2}|\d{1,2}:\d{2}|\d{1,2}\s*시/u.test(line.text);
  if (query.intents.date && hasDate) score += 2.4;
  if (query.intents.deadline && /종료|마감|만료|기한|끝|사용기간|수령기간|재적용|까지/u.test(line.text)) score += 2.2;
  if (query.intents.start && /시작|오픈|접수|부터|기간/u.test(line.text)) score += 1.8;
  if (query.intents.condition && /대상|계정당|조건|참여|접속|수령|신청|필수|방법|경로|정산/u.test(line.text)) score += 1.7;
  if (query.intents.method && /방법|경로|등록|입력|페이지|메뉴|이용|설정/u.test(line.text)) score += 2;
  if (query.intents.reward && /보상|아이템|쿠폰|지급|수령|획득|등록/u.test(line.text)) score += 1.5;
  if (query.intents.class && /직업|클래스|스킬|피해량|계수|밸런스|검성|수호성|살성|권성|호법성|궁성|치유성/u.test(line.text)) score += 1.7;
  if (query.intents.change && /변경|조정|추가|개선|수정|상향|하향|신규/u.test(line.text)) score += 1.2;
  return { ...line, score: score * line.weight, primaryHits };
}

function answerNoticeQuestion(question, previousQuestion = "") {
  const query = analyzeChatQuestion(question, previousQuestion);
  if (!query.primaryTerms.length && !Object.values(query.intents).some(Boolean)) return {
    role: "assistant",
    text: "어떤 공지인지 찾을 수 있도록 게임 콘텐츠나 궁금한 항목을 함께 적어 주세요. 예: ‘쿠폰 코드는 뭐야?’, ‘서버 이전 신청은 언제 시작해?’, ‘PC방 출석 조건은?’",
    facts: [],
    sources: [],
  };

  const portalGame = activePortalGame(routeKind());
  const chatPool = portalGame?.id === "dokkaebi-world"
    ? dokkaebiNewsItems
    : portalGame?.id === "aion2"
      ? newsItems.filter(isAionNewsItem)
      : allNewsItems;
  const termWeights = buildChatTermWeights(query);
  const ranked = chatPool.map((item) => {
    const lines = chatKnowledgeLines(item).map((line) => scoreChatEvidence(line, query, termWeights)).filter((line) => line.score > 0);
    const evidence = [...lines].sort((left, right) => right.score - left.score);
    const uniqueMatches = new Set(lines.flatMap((line) => line.primaryHits));
    const titleScore = evidence.find((line) => line.kind === "title")?.score || 0;
    const score = (evidence[0]?.score || 0)
      + (evidence[1]?.score || 0) * .45
      + (evidence[2]?.score || 0) * .2
      + titleScore * .25
      + uniqueMatches.size * .7;
    const categoryBoost = (query.intents.notice && item.category === "공지")
      || (query.intents.update && item.category === "업데이트")
      || (query.intents.cmStory && displayNewsCategory(item) === "CM 아지트" && isAionCmStory(item)) ? 1.8 : 0;
    return { item, evidence, score: score + categoryBoost, matchedTerms: uniqueMatches.size };
  }).filter((result) => result.score > 0).sort((left, right) => right.score - left.score);

  const best = ranked[0];
  const hasUsefulIntent = query.intents.date || query.intents.deadline || query.intents.start || query.intents.change || query.intents.class || query.intents.condition || query.intents.method || query.intents.reward;
  if (!best || best.score < 2.5 || (!best.matchedTerms && !hasUsefulIntent)) return {
    role: "assistant",
    text: "질문에 맞는 내용을 수집된 게시물에서 찾지 못했어요. ‘쿠폰’, ‘서버 이전’, ‘PC방 출석’, 직업 이름처럼 공지에 나올 핵심 단어를 더해 다시 물어봐 주세요.",
    facts: [],
    sources: [],
  };

  const facts = [];
  const seenFacts = new Set();
  for (const line of best.evidence) {
    const key = normalizeChatText(line.text);
    if (key.length < 3 || seenFacts.has(key)) continue;
    seenFacts.add(key);
    facts.push({ text: line.text, id: best.item.id, title: best.item.title, url: best.item.url, sectionIndex: line.sectionIndex });
    if (facts.length === 5) break;
  }
  const sources = ranked.filter((result) => result.score >= best.score * .42).slice(0, 3).map(({ item }) => ({ id: item.id, title: item.title, url: item.url }));
  const text = query.intents.deadline || query.intents.date
    ? "질문의 핵심어와 날짜·기간 관련 근거를 우선 확인했어요. 필요한 조건과 원문도 함께 표시합니다."
    : query.intents.condition || query.intents.method || query.intents.reward
      ? "질문의 핵심어와 수령·참여 조건이 일치하는 근거를 모았어요. 해당 공지의 중요 항목을 확인해 보세요."
      : "질문의 핵심어가 제목, 요약, 파트별 중요 정보와 얼마나 일치하는지 비교해 관련 내용을 찾았어요.";
  return { role: "assistant", text, facts, sources };
}

function renderChatMessage(message) {
  if (message.role === "user") return `<article class="chat-message user"><div class="chat-bubble"><p>${escapeHTML(message.text)}</p></div></article>`;
  if (message.loading) {
    return `<article class="chat-message assistant"><span class="chat-avatar" aria-hidden="true">T</span><div class="chat-bubble"><p class="chat-loading">${escapeHTML(message.text)}</p></div></article>`;
  }
  const badge = message.aiGenerated
    ? `<small class="chat-ai-badge">✨ Gemini AI 실시간 요약</small>`
    : "";
  const facts = Array.isArray(message.facts) && message.facts.length ? `<ul>${message.facts.map((fact) => {
    const citation = typeof fact === "string" ? { text: fact } : fact;
    const detailRoute = citation.id
      ? `${newsHrefById(citation.id)}${Number.isInteger(citation.sectionIndex) ? `?section=${citation.sectionIndex}` : ""}`
      : "";
    const links = detailRoute || citation.url
      ? `<span class="chat-fact-citations">${detailRoute ? `<a href="${detailRoute}">분석 근거 보기 ↗</a>` : ""}${citation.url ? `<a href="${escapeHTML(citation.url)}" target="_blank" rel="noopener noreferrer">공식 원문 ↗</a>` : ""}</span>`
      : "";
    return `<li>${escapeHTML(citation.text)}${links}</li>`;
  }).join("")}</ul>` : "";
  const sources = Array.isArray(message.sources) && message.sources.length ? `<div class="chat-sources">${message.sources.map((source) => `<a href="${escapeHTML(newsHrefById(source.id))}">분석 게시물 · ${escapeHTML(source.title)} <span aria-hidden="true">↗</span></a>${source.url ? `<a href="${escapeHTML(source.url)}" target="_blank" rel="noopener noreferrer">원문 ↗</a>` : ""}`).join("")}</div>` : "";
  return `<article class="chat-message assistant"><span class="chat-avatar" aria-hidden="true">T</span><div class="chat-bubble"><p>${escapeHTML(message.text)}</p>${badge}${facts}${sources}</div></article>`;
}

function renderChatbot() {
  const conversation = state.chatMessages.length
    ? state.chatMessages.map(renderChatMessage).join("")
    : `<article class="chat-message assistant"><span class="chat-avatar" aria-hidden="true">T</span><div class="chat-bubble"><p>질문의 핵심어를 크롤링된 제목·요약·중요 항목·일정과 비교해 관련 근거와 원문을 찾아드릴게요.</p><small>예: “쿠폰 사용 기한”, “서버 이전 신청”, “PC방 출석 조건”</small></div></article>`;
  return `<div class="chatbot-dock">
    <section class="chatbot-panel" aria-label="공지 질문 챗봇" ${state.chatOpen ? "" : "hidden"}>
      <div class="chatbot-heading"><div><strong>공지 질문하기</strong><small>핵심어와 중요 정보를 대조합니다</small></div><div><button type="button" data-action="clear-chat" aria-label="대화 지우기" title="대화 지우기">↻</button><button type="button" data-action="close-chatbot" aria-label="챗봇 닫기" title="닫기">×</button></div></div>
      <div class="chatbot-messages" id="chatbot-messages" role="log" aria-live="polite">${conversation}</div>
      <form class="chatbot-form" id="chatbot-form"><label class="sr-only" for="chatbot-question">공지에 대해 질문하기</label><input id="chatbot-question" name="question" type="text" maxlength="300" placeholder="공지에 대해 질문해 보세요" autocomplete="off" required /><button type="submit" aria-label="질문 보내기">↑</button></form>
    </section>
    <button class="chatbot-launcher ${state.chatOpen ? "open" : ""}" type="button" data-action="toggle-chatbot" aria-expanded="${state.chatOpen}" aria-label="${state.chatOpen ? "공지 질문 챗봇 닫기" : "공지 질문 챗봇 열기"}">${state.chatOpen ? "×" : "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5h-6l-4.5 4v-4H6.5A2.5 2.5 0 0 1 4 13.5v-8Z\"/><path d=\"M8 8h8M8 11h5\"/></svg><span>질문</span>"}</button>
  </div>`;
}

const tutorialSteps = [
  { title: "게임을 검색하고 팔로우하세요", body: "홈 검색창에서 아이온2, 도깨비의 세계, 템빨을 찾아보세요. 검색 결과에서 게임 이름을 누르면 해당 게임 화면으로 이동합니다.", tip: "팔로우 버튼을 누르면 홈에 아이콘 바로가기가 생겨요. 아이콘을 눌러 입장하고, 우클릭하거나 길게 눌러 팔로우를 해제할 수 있습니다." },
  { title: "새 소식과 공략을 확인하세요", body: "팔로우한 게임의 새 글은 홈의 게시글 영역에서 모아 볼 수 있고, 게임 화면에서는 공지·업데이트·공략을 찾아볼 수 있습니다. 홈 오른쪽에는 분석 내용에서 추린 공략도 표시됩니다.", tip: "아이온2 게시글은 AI 요약·항목별 분석·공식 원문 링크를 제공합니다. 다른 게임은 데이터 연동 범위에 따라 예시 또는 준비 중인 내용이 보일 수 있어요." },
  { title: "북마크와 할 일을 관리하세요", body: "게시글을 저장하거나 읽음 표시로 확인 상태를 관리하세요. 대시보드에서 팔로우한 게임, 북마크, 작성한 글, 패치 후 할 일을 한곳에서 볼 수 있습니다.", tip: "로그인하면 팔로우, 북마크, 읽음 상태와 개인 메모가 계정에 저장되어 여러 기기에서 이어집니다. 브라우저 알림 권한은 기기별로 설정해야 합니다." },
  { title: "일정과 출시일을 놓치지 마세요", body: "대시보드 캘린더에서 공지에 나온 이벤트 기간, 서버 이전, 보상 수령 마감일을 확인할 수 있습니다. 홈의 출시 카운트다운은 출시 예정 게임의 남은 시간을 보여줍니다.", tip: "공지에서 날짜를 찾지 못한 일정은 표시되지 않을 수 있으니, 중요한 날짜는 공식 원문도 확인해 주세요." },
  { title: "챗봇에 공지 내용을 질문하세요", body: "화면 오른쪽 아래의 질문 버튼을 누르고 궁금한 키워드나 조건을 입력하세요. 챗봇이 수집된 공지와 분석 내용에서 관련 정보를 찾아 답변합니다.", tip: "답변에 연결된 출처를 열어 공식 원문을 함께 확인하면 정확한 조건과 예외를 놓치지 않을 수 있어요." },
];

function renderTutorialStep() {
  const dialog = app.querySelector("#tutorial-dialog");
  if (!dialog) return;
  const index = Math.max(0, Math.min(state.tutorialStep, tutorialSteps.length - 1));
  const step = tutorialSteps[index];
  const checked = readStorage("todaypatch.skipTutorial", false);
  dialog.innerHTML = `
    <div class="tutorial-topline"><span class="page-eyebrow">이용 가이드 · ${index + 1} / ${tutorialSteps.length}</span><button class="dialog-close" type="button" data-action="tutorial-close" aria-label="튜토리얼 닫기">×</button></div>
    <div class="tutorial-progress" aria-hidden="true"><span style="width:${((index + 1) / tutorialSteps.length) * 100}%"></span></div>
    <span class="tutorial-step-number">STEP ${String(index + 1).padStart(2, "0")}</span>
    <h2 id="tutorial-title" tabindex="-1">${escapeHTML(step.title)}</h2>
    <p id="tutorial-copy">${escapeHTML(step.body)}</p>
    <div class="tutorial-tip"><span aria-hidden="true">i</span><p>${escapeHTML(step.tip)}</p></div>
    <div class="tutorial-actions">
      <label class="tutorial-skip"><input type="checkbox" data-action="skip-tutorial" ${checked ? "checked" : ""} /><span>앞으로 자동으로 띄우지 않기</span></label>
      <div class="tutorial-buttons">${index ? '<button class="secondary-button" type="button" data-action="tutorial-previous">이전</button>' : ""}<button class="primary-button" type="button" data-action="tutorial-next">${index === tutorialSteps.length - 1 ? "완료" : "다음"}</button></div>
    </div>`;
}

function openTutorial() {
  const dialog = app.querySelector("#tutorial-dialog");
  if (!dialog) return;
  state.tutorialStep = 0;
  state.tutorialShownInSession = true;
  renderTutorialStep();
  if (!dialog.open) dialog.showModal();
  dialog.querySelector("#tutorial-title")?.focus();
}

function maybeOpenTutorial() {
  if (state.tutorialShownInSession || readStorage("todaypatch.skipTutorial", false)) return;
  state.tutorialShownInSession = true;
  state.tutorialStep = 0;
  renderTutorialStep();
  const dialog = app.querySelector("#tutorial-dialog");
  dialog?.showModal();
  dialog?.querySelector("#tutorial-title")?.focus();
}

function renderFooter() {
  return `<footer class="site-footer"><div class="footer-inner page-width"><a class="footer-brand" href="#/">오늘의 패치</a><span>필요한 게임 정보를 한곳에서.</span><nav class="footer-links" aria-label="사이트 지원"><a href="#/feedback">불편 · 건의하기</a><a href="#/settings">설정</a></nav></div></footer>`;
}

function visibleNews() {
  let items = newsItems.filter(isAionNewsItem);
  const kind = routeKind();
  if (kind === "notices") items = items.filter((item) => item.sourceKey === "notice");
  if (kind === "updates") items = items.filter((item) => item.sourceKey === "update");
  if (kind === "cm-stories") items = items.filter(isAionCmStory);
  if (kind === "news" && state.filter !== "전체") items = items.filter((item) => displayNewsCategory(item) === state.filter);
  const query = state.query.trim().toLocaleLowerCase("ko-KR");
  if (query) items = items.filter((item) => `${item.title} ${item.excerpt} ${item.summary || ""} ${item.analysis || ""} ${(item.keyPoints || []).join(" ")} ${displayNewsCategory(item)} ${displayNewsSource(item)} ${item.meta}`.toLocaleLowerCase("ko-KR").includes(query));
  return items;
}

function drawNewsList() {
  const list = app.querySelector("#news-list");
  if (!list) return;
  const items = visibleNews();
  list.innerHTML = items.map(renderNewsCard).join("");
  const count = app.querySelector("#news-count");
  if (count) count.textContent = `${items.length}건`;
  const empty = app.querySelector("#empty-state");
  if (empty) empty.hidden = items.length > 0;
}

function drawDokkaebiNewsList() {
  const list = app.querySelector("#dokkaebi-news-list");
  if (!list) return;
  let items = [...dokkaebiNewsItems];
  if (state.dokkaebiFilter !== "전체") items = items.filter((item) => item.category === state.dokkaebiFilter);
  const query = state.dokkaebiQuery.trim().toLocaleLowerCase("ko-KR");
  if (query) items = items.filter((item) => `${item.title} ${item.excerpt || ""} ${item.summary || ""} ${item.analysis || ""} ${item.category} ${item.source} ${item.meta || ""} ${(item.keyPoints || []).join(" ")}`.toLocaleLowerCase("ko-KR").includes(query));
  list.innerHTML = items.map(renderDokkaebiNewsCard).join("");
  const count = app.querySelector("#dokkaebi-count");
  if (count) count.textContent = `${items.length}건`;
  const empty = app.querySelector("#dokkaebi-empty-state");
  if (empty) empty.hidden = items.length > 0;
}

function drawGameResults() {
  const results = app.querySelector("#game-results");
  if (!results) return;
  const query = state.gameQuery.trim().toLocaleLowerCase("ko-KR");
  if (!query) {
    const searches = state.gameSearchFocused ? recentGameSearches() : [];
    results.innerHTML = searches.length ? `
      <section class="recent-searches" aria-label="최근 검색 내역">
        <div class="recent-searches-heading"><strong>최근 검색</strong><button type="button" data-action="clear-search-history">전체 삭제</button></div>
        <div class="recent-search-list">${searches.map((term) => `<button type="button" class="recent-search-item" data-action="repeat-search" data-query="${escapeHTML(term)}"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.5"/><path d="m16 16 4 4"/></svg><span>${escapeHTML(term)}</span></button>`).join("")}</div>
      </section>` : "";
    return;
  }
  const matches = gameCatalog.filter((item) => `${item.name} ${item.displayTitle || ""} ${item.aliases || ""}`.toLocaleLowerCase("ko-KR").includes(query));
  results.innerHTML = matches.length ? matches.map((item) => {
    const followed = isGameFollowed(item.id);
    const detail = item.id === game.id
      ? `최근 패치 · ${gameData.lastPatchDate || "아직 수집 전"}`
      : item.id === "dokkaebi-world"
        ? `최근 패치 · ${dokkaebiGameData.lastPatchDate || "공식 포럼 연동"}`
        : item.upcoming ? `출시 예정 · ${releaseDateLabel(item.releaseDate)}` : "소식 · 공지 · 업데이트 · 공략 검색";
    return `<div class="game-result"><a class="game-result-open" href="${escapeHTML(item.route)}" data-action="record-game-search" aria-label="${escapeHTML(item.name)} 정보 열기"><span class="game-result-mark" aria-hidden="true"><img src="${escapeHTML(item.icon)}" alt="" /></span><span class="game-result-copy"><strong>${escapeHTML(item.displayTitle || item.name)}</strong><small>${escapeHTML(detail)}</small></span></a><button class="game-follow-button ${followed ? "following" : ""}" type="button" data-action="toggle-follow" data-game-id="${escapeHTML(item.id)}" aria-label="${followed ? `${escapeHTML(item.name)} 팔로우 해제` : `${escapeHTML(item.name)} 팔로우`}" aria-pressed="${followed}">${followed ? "팔로우 해제" : "팔로우"}</button></div>`;
  }).join("") : `<div class="no-games"><strong>검색 결과가 없습니다.</strong><span>게임 이름을 다시 확인해 주세요.</span></div>`;
}

function render() {
  const tutorialWasOpen = Boolean(app.querySelector("#tutorial-dialog")?.open);
  syncFollowedNewsNotifications();
  syncCalendarNotifications();
  const kind = routeKind();
  if (kind === "detail" || kind === "dokkaebi-detail") markNewsAsRead(detailId());
  let page;
  if (kind === "game-home") page = renderGameHome();
  else if (kind === "dokkaebi-hub") page = renderDokkaebiPage();
  else if (kind === "dokkaebi-detail") page = renderDokkaebiDetail(detailId());
  else if (kind === "dokkaebi-tasks") page = renderTasksPage("dokkaebi-world");
  else if (kind === "dokkaebi-bookmarks") page = renderBookmarksPage("dokkaebi-world");
  else if (kind === "dokkaebi-history") page = renderHistoryPage("dokkaebi-world");
  else if (kind === "game-hub") page = renderCatalogGamePage();
  else if (["news", "notices", "updates", "cm-stories"].includes(kind)) page = renderFeedPage(kind);
  else if (kind === "tasks") page = renderTasksPage("aion2");
  else if (kind === "bookmarks") page = renderBookmarksPage("aion2");
  else if (kind === "history") page = renderHistoryPage("aion2");
  else if (kind === "dashboard") page = renderDashboardPage();
  else if (kind === "settings") page = renderSettingsPage();
  else if (kind === "feedback") page = renderFeedbackPage();
  else if (kind === "detail") page = renderDetail(detailId(), "aion2");
  else if (kind.startsWith("community")) page = window.todaypatchCommunity?.renderPage(kind) || renderHome();
  else page = renderHome();
  const portalGame = activePortalGame(kind);
  const bodyContent = portalGame
    ? `<div class="portal-shell">${renderGamePortalSidebar(portalGame, kind)}<div class="portal-content">${page}</div></div>`
    : page;
  const chatbot = renderChatbot();
  app.innerHTML = `${renderHeader()}${bodyContent}${renderFooter()}${renderModal()}${chatbot}`;
  drawNewsList();
  drawDokkaebiNewsList();
  drawGameResults();
  startReleaseCountdowns();
  if (tutorialWasOpen) {
    renderTutorialStep();
    const tutorialDialog = app.querySelector("#tutorial-dialog");
    tutorialDialog?.showModal();
    tutorialDialog?.querySelector("#tutorial-title")?.focus();
  } else {
    maybeOpenTutorial();
  }
  const sectionIndex = new URLSearchParams(currentRoute().split("?")[1] || "").get("section");
  if ((kind === "detail" || kind === "dokkaebi-detail") && sectionIndex && /^\d+$/.test(sectionIndex)) {
    window.requestAnimationFrame(() => {
      const target = app.querySelector(`#analysis-section-${Number(sectionIndex)}`);
      if (target) {
        if (target.tagName === "DETAILS") target.open = true;
        target.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    });
  }
}

function openDialog(kind, targetId = "") {
  const dialog = app.querySelector("#app-dialog");
  const content = app.querySelector("#dialog-content");
  if (!dialog || !content) return;
  if (kind === "login") {
    content.innerHTML = `<button class="dialog-close" data-action="close-dialog" aria-label="닫기">×</button><span class="page-eyebrow">TODAYPATCH ACCOUNT</span><h2 id="dialog-title">계정 로그인</h2><p>로그인하면 커뮤니티 기록과 팔로우, 북마크, 읽음 상태, 할 일 및 개인 메모를 계정에 저장해 여러 기기에서 이어서 사용할 수 있습니다.</p><button class="primary-button dialog-primary" type="button" data-action="community-login">로그인 또는 계정 만들기</button>`;
  } else {
    const item = allNewsItems.find((entry) => entry.id === targetId);
    const pageContext = item ? `${homeGameMeta(item.gameId || game.id).name} · ${item.title}` : currentRoute();
    content.innerHTML = `<button class="dialog-close" data-action="close-dialog" aria-label="닫기">×</button><span class="page-eyebrow">REPORT INFORMATION</span><h2 id="dialog-title">정보 오류 제보</h2><p>잘못된 날짜·수치·직업 정보나 요약 누락을 알려주시면 운영팀 건의함에 즉시 접수됩니다.</p><form id="report-form" data-context="${escapeHTML(pageContext)}"><label for="report-reason">제보 유형</label><select id="report-reason" name="reason"><option>날짜 또는 기간이 달라요</option><option>직업·스킬·수치 정보가 달라요</option><option>AI 요약 내용이 누락·오류예요</option><option>출처 링크가 열리지 않아요</option><option>기타</option></select><label for="report-detail">자세한 내용</label><textarea id="report-detail" name="detail" rows="3" minlength="5" maxlength="1800" placeholder="확인한 오류 내용을 5자 이상 적어주세요" required></textarea><button class="primary-button dialog-primary" type="submit">오류 제보 보내기</button></form><span class="dialog-note">접수된 내용은 운영팀 검토 화면에 전달됩니다.</span>`;
  }
  dialog.showModal();
}

let toastTimer;
function showToast(message) {
  const toast = app.querySelector("#toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("visible"), 2400);
}

app.addEventListener("click", (event) => {
  if (!event.target.closest(".follow-context-menu")) closeFollowContextMenu();
  const myPageWrap = event.target.closest(".my-page-wrap");
  if (!myPageWrap) {
    const myPageMenu = app.querySelector("#my-page-menu");
    if (myPageMenu) myPageMenu.hidden = true;
    app.querySelector("#my-page-toggle")?.setAttribute("aria-expanded", "false");
  }
  const notificationWrap = event.target.closest(".notification-wrap");
  if (!notificationWrap && state.notificationsOpen) {
    state.notificationsOpen = false;
    const popover = app.querySelector(".notification-popover");
    if (popover) popover.hidden = true;
    app.querySelector("#notification-toggle")?.setAttribute("aria-expanded", "false");
  }
  const button = event.target.closest("[data-action]");
  if (!button) {
    if (event.target.id === "app-dialog") event.target.close();
    return;
  }
  const { action, id } = button.dataset;
  if (myPageWrap && action !== "toggle-my-page") {
    app.querySelector("#my-page-menu")?.setAttribute("hidden", "");
    app.querySelector("#my-page-toggle")?.setAttribute("aria-expanded", "false");
  }
  if (window.todaypatchCommunity?.isAction(action)) {
    event.preventDefault();
    void window.todaypatchCommunity.handleAction(action, button);
    return;
  }
  if (action === "toggle-notifications") {
    state.notificationsOpen = !state.notificationsOpen;
    app.querySelector(".notification-popover").hidden = !state.notificationsOpen;
    button.setAttribute("aria-expanded", String(state.notificationsOpen));
    if (state.notificationsOpen) window.todaypatchCommunity?.refreshNotifications().then(render);
  }
  if (action === "toggle-my-page") {
    const menu = app.querySelector("#my-page-menu");
    const open = Boolean(menu?.hidden);
    if (menu) menu.hidden = !open;
    button.setAttribute("aria-expanded", String(open));
  }
  if (action === "open-notification") {
    event.preventDefault();
    writeStorage("todaypatch.notifications", storedNotifications().map((item) => item.id === id ? { ...item, read: true } : item));
    const href = button.getAttribute("href");
    state.notificationsOpen = false;
    if (button.getAttribute("target") === "_blank") {
      window.open(href, "_blank", "noopener,noreferrer");
      render();
    } else if (href?.startsWith("#/")) {
      const route = href.slice(1);
      if (window.location.hash === route) render();
      else window.location.hash = route;
    }
  }
  if (action === "mark-all-notifications-read") {
    writeStorage("todaypatch.notifications", storedNotifications().map((item) => ({ ...item, read: true })));
    window.todaypatchCommunity?.markAllNotificationsRead().then(render).catch((error) => showToast(error.message));
    render();
  }
  if (action === "toggle-browser-notifications") {
    const browserEnabled = readStorage("todaypatch.browserNotifications", false);
    if (browserEnabled) {
      writeStorage("todaypatch.browserNotifications", false);
      render();
      showToast("브라우저 알림을 껐어요.");
    } else if (!("Notification" in window)) {
      showToast("이 브라우저에서는 데스크톱 알림을 사용할 수 없어요.");
    } else if (Notification.permission === "denied") {
      showToast("브라우저 설정에서 알림 권한을 허용해 주세요.");
    } else {
      const enableNotifications = (permission) => {
        const enabled = permission === "granted";
        writeStorage("todaypatch.browserNotifications", enabled);
        render();
        showToast(enabled ? "새 소식 브라우저 알림을 켰어요." : "브라우저 알림 권한이 허용되지 않았어요.");
      };
      if (Notification.permission === "granted") enableNotifications("granted");
      else Notification.requestPermission().then(enableNotifications).catch(() => showToast("브라우저 알림 권한을 설정하지 못했어요."));
    }
  }
  if (action === "filter") {
    state.filter = button.dataset.filter;
    app.querySelectorAll(".filter-chip").forEach((chip) => {
      const selected = chip.dataset.filter === state.filter;
      chip.classList.toggle("selected", selected);
      chip.setAttribute("aria-pressed", String(selected));
    });
    drawNewsList();
  }
  if (action === "dokkaebi-filter") {
    state.dokkaebiFilter = button.dataset.filter || "전체";
    app.querySelectorAll('[data-action="dokkaebi-filter"]').forEach((chip) => {
      const selected = chip.dataset.filter === state.dokkaebiFilter;
      chip.classList.toggle("selected", selected);
      chip.setAttribute("aria-pressed", String(selected));
    });
    drawDokkaebiNewsList();
  }
  if (action === "record-game-search") rememberGameSearch(state.gameQuery);
  if (action === "clear-search-history") {
    writeStorage("todaypatch.recentGameSearches", []);
    drawGameResults();
  }
  if (action === "repeat-search") {
    state.gameQuery = button.dataset.query || "";
    state.gameSearchFocused = true;
    rememberGameSearch(state.gameQuery);
    const input = app.querySelector("#game-search");
    if (input) {
      input.value = state.gameQuery;
      input.focus();
    }
    drawGameResults();
  }
  if (action === "bookmark") {
    const bookmarks = savedNews();
    const wasSaved = bookmarks.includes(id);
    writeStorage("todaypatch.bookmarks", wasSaved ? bookmarks.filter((item) => item !== id) : [...bookmarks, id]);
    render();
    showToast(wasSaved ? "북마크를 해제했어요." : "소식을 저장했어요.");
  }
  if (action === "toggle-follow") {
    const gameId = button.dataset.gameId;
    if (routeKind() === "home" && state.gameQuery.trim()) rememberGameSearch(state.gameQuery);
    const followed = followedGameIds();
    const wasFollowed = followed.includes(gameId);
    writeStorage("todaypatch.followedGames", wasFollowed ? followed.filter((item) => item !== gameId) : [...followed, gameId]);
    if (!wasFollowed) rememberCurrentGameNews(gameId);
    render();
    const followedGame = gameCatalog.find((item) => item.id === gameId);
    showToast(wasFollowed ? `${followedGame?.name || "게임"} 팔로우를 해제했어요.` : `${followedGame?.name || "게임"} 팔로우를 시작했어요.`);
  }
  if (action === "follow-game") {
    const gameId = button.dataset.gameId;
    const followed = followedGameIds();
    if (followed.includes(gameId)) return;
    writeStorage("todaypatch.followedGames", [...followed, gameId]);
    rememberCurrentGameNews(gameId);
    render();
    const followedGame = gameCatalog.find((item) => item.id === gameId);
    showToast(`${followedGame?.name || "게임"} 팔로우를 시작했어요.`);
  }
  if (action === "record-article-view") {
    const storedViews = readStorage("todaypatch.articleViews", {});
    const views = storedViews && typeof storedViews === "object" && !Array.isArray(storedViews) ? storedViews : {};
    views[id] = (Number(views[id]) || 0) + 1;
    writeStorage("todaypatch.articleViews", views);
  }
  if (action === "open-tutorial") {
    app.querySelector("#my-page-menu")?.setAttribute("hidden", "");
    app.querySelector("#my-page-toggle")?.setAttribute("aria-expanded", "false");
    openTutorial();
  }
  if (action === "tutorial-previous") {
    state.tutorialStep = Math.max(0, state.tutorialStep - 1);
    renderTutorialStep();
    app.querySelector("#tutorial-title")?.focus();
  }
  if (action === "tutorial-next") {
    if (state.tutorialStep >= tutorialSteps.length - 1) app.querySelector("#tutorial-dialog")?.close();
    else {
      state.tutorialStep += 1;
      renderTutorialStep();
      app.querySelector("#tutorial-title")?.focus();
    }
  }
  if (action === "tutorial-close") app.querySelector("#tutorial-dialog")?.close();
  if (action === "calendar-previous") {
    state.calendarOffset -= 1;
    render();
  }
  if (action === "calendar-next") {
    state.calendarOffset += 1;
    render();
  }
  if (action === "toggle-chatbot") {
    state.chatOpen = !state.chatOpen;
    render();
    if (state.chatOpen) app.querySelector("#chatbot-question")?.focus();
  }
  if (action === "close-chatbot") {
    state.chatOpen = false;
    render();
  }
  if (action === "clear-chat") {
    state.chatMessages = [];
    render();
    app.querySelector("#chatbot-question")?.focus();
  }
  if (action === "toggle-post-form") {
    const form = app.querySelector("#user-post-form");
    const opening = form.hidden;
    form.hidden = !opening;
    button.setAttribute("aria-expanded", String(opening));
    if (opening) form.querySelector("input")?.focus();
  }
  if (action === "delete-user-post") {
    writeStorage("todaypatch.userPosts", userPosts().filter((post) => post.id !== id));
    render();
    showToast("작성한 글을 삭제했어요.");
  }
  if (action === "toggle-task") {
    const checked = savedTasks();
    checked[id] = !checked[id];
    writeStorage("todaypatch.tasks", checked);
    render();
  }
  if (action === "detail-tab") {
    const nextTab = button.dataset.tab;
    if (["sections", "analysis", "comparison"].includes(nextTab) && state.detailTab !== nextTab) {
      state.detailTab = nextTab;
      render();
    }
  }
  if (action === "toggle-all-sections") {
    const cards = [...app.querySelectorAll(".analysis-section-card")];
    const shouldExpand = button.dataset.expanded !== "true";
    cards.forEach((card) => { card.open = shouldExpand; });
    button.dataset.expanded = String(shouldExpand);
    button.textContent = shouldExpand ? "모두 접기" : "모두 펼치기";
  }
  if (action === "toggle-more-list") {
    const wrap = button.closest(".expandable-list-wrap");
    if (!wrap) return;
    const expanded = wrap.classList.toggle("is-expanded");
    button.setAttribute("aria-expanded", String(expanded));
    const label = expanded ? (button.dataset.lessLabel || "접기") : (button.dataset.moreLabel || "더보기");
    button.innerHTML = `${escapeHTML(label)} <span aria-hidden="true">${expanded ? "▴" : "▾"}</span>`;
  }
  if (action === "home-game-filter") {
    const nextGame = button.dataset.gameId || "all";
    if (state.homeGameFilter !== nextGame) {
      state.homeGameFilter = nextGame;
      render();
    }
  }
  if (action === "home-feed-tab") {
    const nextTab = button.dataset.tab || "news";
    if (["news", "popular", "guides", "community"].includes(nextTab) && state.homeFeedTab !== nextTab) {
      state.homeFeedTab = nextTab;
      render();
    }
  }
  if (action === "home-community-tab") {
    const nextTab = button.dataset.tab || "popular";
    if (["popular", "latest"].includes(nextTab) && state.homeCommunityTab !== nextTab) {
      state.homeCommunityTab = nextTab;
      render();
    }
  }
  if (action === "copy-coupon") {
    const code = button.dataset.code || "";
    if (!code) return;
    const done = () => showToast(`쿠폰 코드 ${code}를 복사했어요.`);
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(code).then(done).catch(() => showToast(`쿠폰 코드: ${code}`));
    } else {
      showToast(`쿠폰 코드: ${code}`);
    }
  }
  if (action === "toggle-coupon-used") {
    const code = String(button.dataset.code || "").toUpperCase();
    if (!code) return;
    const current = usedCoupons();
    const exists = current.includes(code);
    writeStorage("todaypatch.usedCoupons", exists ? current.filter((c) => c !== code) : [...current, code]);
    render();
    showToast(exists ? `쿠폰 ${code} 사용 표시를 해제했어요.` : `쿠폰 ${code}를 사용 완료로 표시했어요.`);
  }
  if (action === "share-patch-summary") {
    const item = allNewsItems.find((entry) => entry.id === id);
    if (!item) return;
    const gMeta = homeGameMeta(item.gameId || game.id);
    const lines = splitSentences(item.summary || item.excerpt).slice(0, 3);
    const matched = matchingWatchKeywordsForItem(item);
    const shareText = [
      `[${gMeta.name} · ${displayNewsCategory(item)}] ${item.title} (${item.date})`,
      ...lines.map((line) => `• ${line}`),
      ...(matched.length ? [`★ 관심 키워드: ${matched.join(", ")}`] : []),
      `공식 원문: ${item.url}`,
    ].join("\n");
    const done = () => showToast("디스코드·카톡방 공유용 패치 요약을 복사했어요.");
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(shareText).then(done).catch(() => showToast("요약을 복사하지 못했어요."));
    } else {
      done();
    }
  }
  if (action === "add-watch-keyword") {
    const kw = String(button.dataset.keyword || "").trim().slice(0, 24);
    if (!kw) return;
    const current = watchKeywords();
    if (current.includes(kw)) return;
    if (current.length >= 20) {
      showToast("관심 키워드는 최대 20개까지 등록할 수 있어요.");
      return;
    }
    writeStorage("todaypatch.watchKeywords", [...current, kw]);
    render();
    showToast(`#${kw} 키워드를 구독했어요.`);
  }
  if (action === "remove-watch-keyword") {
    const kw = String(button.dataset.keyword || "");
    writeStorage("todaypatch.watchKeywords", watchKeywords().filter((item) => item !== kw));
    render();
    showToast(`#${kw} 키워드 구독을 해제했어요.`);
  }
  if (action === "history-filter") {
    state.historyFilter = button.dataset.filter || "전체";
    render();
  }
  if (action === "jump-to-section") {
    const idx = Number(button.dataset.sectionIndex);
    if (!Number.isInteger(idx) || idx < 0) return;
    const focusSection = () => {
      const target = app.querySelector(`#analysis-section-${idx}`);
      if (!target) return;
      if (target.tagName === "DETAILS") target.open = true;
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    };
    if (state.detailTab !== "sections") {
      state.detailTab = "sections";
      render();
      window.requestAnimationFrame(focusSection);
    } else {
      focusSection();
    }
  }
  if (action === "mobile-menu") {
    const sidebar = app.querySelector("#portal-sidebar");
    if (sidebar) {
      const open = sidebar.classList.toggle("portal-sidebar-open");
      button.setAttribute("aria-expanded", String(open));
    }
  }
  if (action === "toggle-theme") {
    const nextTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    writeStorage("todaypatch.theme", nextTheme);
    applyTheme(nextTheme);
    render();
  }
  if (action === "clear-read-history") {
    writeStorage("todaypatch.readNews", []);
    render();
    showToast("게시물 읽음 표시 기록을 초기화했어요.");
  }
  if (action === "login") openDialog("login");
  if (action === "report") openDialog("report", id || detailId() || "");
  if (action === "close-dialog") app.querySelector("#app-dialog").close();
});

app.addEventListener("input", (event) => {
  window.todaypatchCommunity?.handleInput(event.target);
  if (event.target.id === "news-search") {
    state.query = event.target.value;
    drawNewsList();
  }
  if (event.target.id === "game-search") {
    state.gameQuery = event.target.value;
    drawGameResults();
  }
  if (event.target.id === "dokkaebi-search") {
    state.dokkaebiQuery = event.target.value;
    drawDokkaebiNewsList();
  }
  if (event.target.id === "history-search") {
    state.historyQuery = event.target.value;
    render();
    const input = app.querySelector("#history-search");
    if (input) {
      input.focus();
      input.setSelectionRange(input.value.length, input.value.length);
    }
  }
});

app.addEventListener("change", (event) => {
  window.todaypatchCommunity?.handleChange(event.target);
  if (event.target.matches('[data-action="skip-tutorial"]')) writeStorage("todaypatch.skipTutorial", event.target.checked);
  if (event.target.matches('[data-action="settings-tutorial-auto"]')) {
    writeStorage("todaypatch.skipTutorial", !event.target.checked);
    showToast(event.target.checked ? "시작 가이드 자동 표시를 켰어요." : "시작 가이드 자동 표시를 껐어요.");
  }
});

app.addEventListener("focusin", (event) => {
  if (event.target.id !== "game-search") return;
  state.gameSearchFocused = true;
  drawGameResults();
});

app.addEventListener("focusout", (event) => {
  if (event.target.id !== "game-search") return;
  if (event.relatedTarget && app.querySelector("#game-results")?.contains(event.relatedTarget)) return;
  state.gameSearchFocused = false;
  window.setTimeout(drawGameResults, 0);
});

app.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeFollowContextMenu();
    const myPageMenu = app.querySelector("#my-page-menu");
    if (myPageMenu && !myPageMenu.hidden) {
      myPageMenu.hidden = true;
      app.querySelector("#my-page-toggle")?.setAttribute("aria-expanded", "false");
      app.querySelector("#my-page-toggle")?.focus();
    }
    return;
  }
  if ((event.key === "ContextMenu" || (event.shiftKey && event.key === "F10")) && event.target.closest("[data-game-menu]")) {
    event.preventDefault();
    const tile = event.target.closest("[data-game-menu]");
    const bounds = tile.getBoundingClientRect();
    openGameContextMenu(tile.dataset.gameId, tile.dataset.gameMenu, 0, 0, bounds);
    return;
  }
  if (event.target.id !== "game-search" || event.key !== "Enter") return;
  const query = state.gameQuery.trim().toLocaleLowerCase("ko-KR");
  if (!query) return;
  rememberGameSearch(state.gameQuery);
  const match = gameCatalog.find((item) => `${item.name} ${item.displayTitle || ""} ${item.aliases || ""}`.toLocaleLowerCase("ko-KR").includes(query));
  if (match) window.location.hash = match.route;
});

app.addEventListener("contextmenu", (event) => {
  const tile = event.target.closest("[data-game-menu]");
  if (!tile) return;
  event.preventDefault();
  const bounds = tile.getBoundingClientRect();
  openGameContextMenu(tile.dataset.gameId, tile.dataset.gameMenu, event.clientX, event.clientY, bounds);
});

window.addEventListener("resize", closeFollowContextMenu);

app.addEventListener("submit", (event) => {
  if (window.todaypatchCommunity?.ownsForm(event.target)) {
    event.preventDefault();
    void window.todaypatchCommunity.handleSubmit(event.target);
    return;
  }
  if (event.target.id === "chatbot-form") {
    event.preventDefault();
    const inputEl = event.target.querySelector("input[name='question']");
    const question = String(new FormData(event.target).get("question") || "").trim();
    if (!question) return;
    if (inputEl) inputEl.value = "";
    const previousQuestion = [...state.chatMessages].reverse().find((message) => message.role === "user")?.text || "";

    const localAnswer = answerNoticeQuestion(question, previousQuestion);

    const scrollChat = () => {
      requestAnimationFrame(() => {
        const messages = app.querySelector("#chatbot-messages");
        if (messages) messages.scrollTop = messages.scrollHeight;
      });
    };

    if (!localAnswer.facts?.length && !localAnswer.sources?.length) {
      state.chatMessages.push({ role: "user", text: question }, localAnswer);
      state.chatMessages = state.chatMessages.slice(-40);
      state.chatOpen = true;
      render();
      scrollChat();
      app.querySelector("#chatbot-question")?.focus();
      return;
    }

    state.chatMessages.push(
      { role: "user", text: question },
      { role: "assistant", loading: true, text: "AI가 공지 분석 내용을 확인하여 답변을 생성하고 있어요..." }
    );
    state.chatMessages = state.chatMessages.slice(-40);
    state.chatOpen = true;
    render();
    scrollChat();

    void (async () => {
      try {
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            question,
            context: {
              facts: localAnswer.facts,
              sources: localAnswer.sources,
            },
          }),
        });
        const data = await response.json();
        const lastMsg = state.chatMessages[state.chatMessages.length - 1];
        if (lastMsg && lastMsg.loading) {
          if (response.ok && data.answer) {
            state.chatMessages[state.chatMessages.length - 1] = {
              role: "assistant",
              text: data.answer,
              facts: localAnswer.facts,
              sources: localAnswer.sources,
              aiGenerated: true,
              model: data.model,
            };
          } else {
            state.chatMessages[state.chatMessages.length - 1] = localAnswer;
          }
          render();
          scrollChat();
        }
      } catch {
        const lastMsg = state.chatMessages[state.chatMessages.length - 1];
        if (lastMsg && lastMsg.loading) {
          state.chatMessages[state.chatMessages.length - 1] = localAnswer;
          render();
          scrollChat();
        }
      }
    })();
    return;
  }
  if (event.target.id === "user-post-form") {
    event.preventDefault();
    const formData = new FormData(event.target);
    const title = String(formData.get("title") || "").trim();
    const body = String(formData.get("body") || "").trim();
    if (!title || !body) return;
    const id = globalThis.crypto?.randomUUID?.() || `post-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    writeStorage("todaypatch.userPosts", [{ id, title, body, createdAt: new Date().toISOString() }, ...userPosts()]);
    render();
    showToast("작성한 글을 저장했어요.");
    return;
  }
  if (event.target.id === "settings-keyword-form") {
    event.preventDefault();
    const kw = String(new FormData(event.target).get("keyword") || "").trim().replace(/^#/, "").slice(0, 24);
    if (!kw) return;
    const current = watchKeywords();
    if (current.includes(kw)) {
      showToast("이미 등록된 키워드예요.");
      return;
    }
    if (current.length >= 20) {
      showToast("관심 키워드는 최대 20개까지 등록할 수 있어요.");
      return;
    }
    writeStorage("todaypatch.watchKeywords", [...current, kw]);
    render();
    showToast(`#${kw} 키워드를 구독했어요.`);
    return;
  }
  if (event.target.id === "report-form") {
    event.preventDefault();
    const formData = new FormData(event.target);
    const reason = String(formData.get("reason") || "정보 오류").trim();
    const detail = String(formData.get("detail") || "").trim();
    const pageContext = String(event.target.dataset.context || currentRoute()).slice(0, 120);
    if (detail.length < 5) {
      showToast("오류 내용을 5자 이상 자세히 적어 주세요.");
      return;
    }
    void (async () => {
      try {
        const res = await fetch("/api/community/feedback", {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({
            category: "ai",
            title: `[정보 제보] ${reason}`.slice(0, 100),
            body: detail,
            pageContext,
          }),
        });
        const payload = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(payload.error || "제보 접수에 실패했습니다.");
        app.querySelector("#app-dialog")?.close();
        showToast("오류 제보를 운영팀 건의함에 접수했어요. 감사합니다!");
      } catch (err) {
        showToast(err?.message || "서버에 연결하지 못해 제보를 저장하지 못했어요.");
      }
    })();
  }
});

window.addEventListener("hashchange", () => {
  state.filter = "전체";
  state.query = "";
  state.dokkaebiFilter = dokkaebiRouteCategory();
  state.dokkaebiQuery = "";
  state.gameSearchFocused = false;
  render();
  window.todaypatchCommunity?.loadRoute();
  window.scrollTo({ top: 0, behavior: "smooth" });
});

window.todaypatchCommunity?.init({
  getGameCatalog: () => gameCatalog,
  getNewsItems: () => allNewsItems,
  getRoute: () => currentRoute(),
  getRouteParts: () => routeParts(),
  getKind: () => routeKind(),
  isCommunityRoute: () => routeKind().startsWith("community"),
  getPreferences: getSyncedPreferences,
  applyPreferences: applySyncedPreferences,
  render,
  showToast,
});
state.dokkaebiFilter = dokkaebiRouteCategory();
render();
window.todaypatchCommunity?.bootstrap();
