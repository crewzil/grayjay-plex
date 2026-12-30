/*
 * Plex for Grayjay
 *
 * One script for one combined source, or for three separate ones. The source's
 * config says which:
 *   constants.section = "all" | "tv" | "movies" | "media"
 * The combined source shows TV, Movies and Media as three pages.
 *
 * TV      every series, whatever its language
 * Movies  every film, whatever its language
 * Media   everything else: races and other sport, concerts, home videos, music
 *
 * Nothing here is specific to one server and nothing secret is stored in this
 * file. The Plex sign-in is held by Grayjay, encrypted, and is added by Grayjay
 * itself to requests that go to plex.tv.
 */

const PLATFORM = "Plex";
const VERSION = "3";
const PAGE_SIZE = 30;
const FETCHES_PER_PAGE = 5;          // most requests one feed makes to fill one page
const PROBE_TIMEOUT_MS = 6000;
const LINK_TOKEN_REUSE_MS = 12 * 60 * 60 * 1000; // Plex keeps them for up to 48 hours

const TYPE = { movie: 1, show: 2, season: 3, episode: 4, artist: 8, album: 9, track: 10 };
const PLAYABLE = ["movie", "episode", "clip", "track"];
const PAGES = [
	{ id: 1, section: "tv", name: "TV", icon: "PlexTV.png", about: "Every series, in every language." },
	{ id: 2, section: "movies", name: "Movies", icon: "PlexMovies.png", about: "Every film, in every language." },
	{ id: 3, section: "media", name: "Media", icon: "PlexMedia.png", about: "Everything else: races and other sport, concerts, home videos and music." },
];

const DEFAULT_EVENTS =
	"Formula 1, Formula One, Formula 2, Formula 3, Formula E, F1, F2, F3, MotoGP, Moto2, Moto3, Grand Prix, " +
	"WorldSBK, WRC, World Rally Championship, NASCAR, IndyCar, WEC, IMSA, DTM, Supercars, Bathurst 1000, " +
	"UFC, WWE, AEW, NFL, NBA, NHL, MLB, AFL, NRL, Super Rugby, Six Nations, State of Origin, " +
	"Premier League, Champions League, FIFA World Cup, Olympics, Olympic Games";
const DEFAULT_KEEP = "Drive to Survive, F1 Academy";

let cfg = {};
let opts = {};
let session = null;                  // { server, libs, clientId, link }
let guest = null;                    // a sign-in made without Grayjay's Login: { id, code, until, clientId, token }

// ---------------------------------------------------------------------------
// Entry points
// ---------------------------------------------------------------------------

source.enable = function (config, settings, savedState) {
	cfg = config || {};
	opts = settings || {};
	session = null;
	guest = null;
	if (savedState) {
		try {
			const state = JSON.parse(savedState) || {};
			if (state.session && state.session.server && state.session.libs) session = state.session;
			if (state.guest) guest = state.guest;
		} catch (e) { /* a fresh start is fine */ }
	}
};
source.disable = function () { session = null; guest = null; };

// Grayjay runs several copies of a source. This lets them share one connection.
// Grayjay keeps it in memory only.
source.saveState = function () {
	// Every copy has to wait for the same code, so it is asked for before the first copy is made.
	if (!session) { try { guestToken(); } catch (e) { note("Plex: no sign-in code yet"); } }
	return session || guest ? JSON.stringify({ session, guest }) : "";
};

source.getHome = orCode(function () {
	const s = connect();
	const parts = [];
	if (flag("continueWatching", true)) parts.push(new ListFeed(() => continueWatching()));
	// In the combined source the three take turns, so that new episodes don't crowd out films and races.
	parts.push(combined() ? new TurnsFeed(PAGES.map((p) => new MergedFeed(recentFeeds(s, p.section)))) : new MergedFeed(recentFeeds(s)));
	return new FeedPager(parts);
});

source.searchSuggestions = function () { return []; };
source.getSearchCapabilities = function () {
	return { types: [Type.Feed.Mixed], sorts: [], filters: [] };
};
source.search = orCode(function (query) {
	return new FeedPager(searchFeeds(clean(query)), true);
});
source.searchChannels = function (query) {
	const s = connect();
	const q = clean(query);
	const libraries = myLibraries(s)
		.filter((lib) => /^librar/i.test(q) || plain(lib.title).includes(plain(q)))
		.map(libraryChannel);
	const pages = combined() ? PAGES.filter((p) => plain(p.name).includes(plain(q)) || plain(q) === "plex").map(sectionChannel) : [];
	return new ChannelListPager(pages.concat(libraries), parentFeeds(s, q));
};
source.searchPlaylists = function (query) {
	const s = connect();
	return new FeedPager([new MergedFeed(parentFeeds(s, clean(query)), "none")], false, toPlaylist);
};

source.isContentDetailsUrl = function (url) { return ["video", "signin"].includes(kindOf(url)); };
source.isChannelUrl = function (url) { return ["show", "library", "section"].includes(kindOf(url)); };
source.isPlaylistUrl = function (url) { return ["season", "list", "all"].includes(kindOf(url)); };

source.getContentDetails = getContentDetails;
source.getContentChapters = getContentChapters;
source.getContentRecommendations = getContentRecommendations;
source.getPlaybackTracker = getPlaybackTracker;

source.getChannel = getChannel;
source.getChannelCapabilities = function () {
	return { types: [Type.Feed.Mixed], sorts: [Type.Order.Chronological] };
};
source.getChannelContents = orCode(getChannelContents);
source.getChannelPlaylists = getChannelPlaylists;
source.getSearchChannelContentsCapabilities = function () {
	return { types: [Type.Feed.Mixed], sorts: [], filters: [] };
};
source.searchChannelContents = orCode(searchChannelContents);
source.getPlaylist = getPlaylist;

// "Import subscriptions" offers TV, Movies and Media, or this source's libraries, as pages.
source.getUserSubscriptions = function () {
	if (combined()) { connect(); return PAGES.map((p) => pageUrl("section", p.id)); }
	return myLibraries(connect()).map((lib) => pageUrl("library", lib.key));
};
// Used by Grayjay's "sync history" option: where you stopped in Plex.
source.getUserHistory = function () {
	connect();
	return new FeedPager([new ListFeed(() => continueWatching().filter((i) => i.viewOffset > 0))]);
};

// ---------------------------------------------------------------------------
// Sorting: which library, and which title, belongs to which source
// ---------------------------------------------------------------------------

const WORDS = {
	event: /\b(sports?|racing|races|motorsports?|motor sports?|wrestling|boxing|mma|football|soccer|rugby|cricket|tennis|golf|cycling)\b/,
	other: /\b(concerts?|gigs|live music|music videos?|home videos?|home movies|youtube|clips|other videos?|karaoke|workouts?|fitness|training|courses?|tutorials?|lectures?)\b/,
	standup: /\b(stand ?up|comedy specials?|comedians?)\b/,
	tv: /\b(tv|television|tv ?shows?|shows?|series|serials?|dramas?|k ?dramas?|c ?dramas?|episodes?|anime|cartoons?|docuseries|sitcoms?)\b|电视|電視|剧|劇|드라마|ドラマ|アニメ/,
	movies: /\b(movies?|films?|cinema)\b|电影|電影|影片|영화|映画/,
	loose: /\b(media|misc|miscellaneous|other|others|personal|videos?|events?|extras?)\b/,
};

/** The source a whole library belongs to, or null for photos and the like. */
function sortLibrary(lib) {
	const type = lib.type;
	if (type === "artist") return "media";
	if (type !== "movie" && type !== "show") return null;

	const title = plain(lib.title);
	if (WORDS.standup.test(title) || (type === "movie" && /\bcomed(y|ies)\b/.test(title))) return "movies";
	if (WORDS.event.test(title) || WORDS.other.test(title) || eventPattern().test(title)) return "media";

	const first = type === "show" ? "tv" : "movies";
	const second = type === "show" ? "movies" : "tv";
	if (WORDS[first].test(title)) return first;
	if (WORDS[second].test(title)) return second;

	// "Other videos" and "personal media" libraries have no online match at all.
	if (/\.agents\.none$/i.test(lib.agent || "") || WORDS.loose.test(title)) return "media";
	return first;
}

/** Races are often kept inside a TV or film library. This finds them by title. */
function isEvent(item) {
	const isSeries = ["show", "season", "episode"].includes(item.type);
	const title = plain(isSeries ? seriesTitle(item) : item.title);
	if (!title || keepPattern().test(title) || !eventPattern().test(title)) return false;
	if (isSeries) return true;
	// A film needs more than the name: "F1" and "Grand Prix" are also real films.
	const rest = title.replace(eventPatternAll(), " ");
	return /\b(19|20)\d\d\b/.test(rest) ||
		/\b(round|race|qualifying|quali|practice|sprint|week|matchday|final|finals|highlights|fight night|vs?|r\d{1,2}|gp|\d{2,3})\b/.test(rest);
}

function seriesTitle(item) {
	if (item.type === "show") return item.title;
	if (item.type === "season") return item.parentTitle;
	return item.grandparentTitle;
}

function libraryOf(s, item) { return s.libs.find((l) => String(l.key) === String(item.librarySectionID)); }

/** "tv", "movies" or "media" for one title. */
function placeOf(lib, item) { return lib.section !== "media" && isEvent(item) ? "media" : lib.section; }

function belongs(s, item, want) {
	if (!item || item.type === "photo") return false;
	const lib = libraryOf(s, item);
	if (!lib || lib.hidden || !lib.section) return false;
	const place = want || section();
	return place === "all" || lib.forced || placeOf(lib, item) === place;
}

/** The libraries that this source shows as pages of their own. */
function myLibraries(s) {
	return s.libs.filter((l) => !l.hidden && l.section && (combined() || l.forced || l.section === section()));
}

/** Every library this source has to look in, with a filter where only some titles count. */
function scopes(s, want) {
	const place = want || section();
	const result = [];
	for (const lib of s.libs) {
		if (lib.hidden || !lib.section) continue;
		if (place === "all" || lib.forced || lib.section === place) result.push({ lib, only: null });
		else if (place === "media") result.push({ lib, only: "events" });
	}
	return result;
}

/** Plex query for "title contains any of these", in Plex's own bracket form. */
function eventQuery(field) {
	const names = eventNames();
	if (!names.length) return null;
	return "push=1&" + names.map((n) => field + "=" + encodeURIComponent(n)).join("&or=1&") + "&pop=1";
}

let patternCache = {};
function phrasePattern(names, flags) {
	const id = flags + names.join("|");
	if (!patternCache[id]) {
		const body = names.map((n) => plain(n).replace(/[^a-z0-9 ]/g, "\\$&")).filter(Boolean).join("|");
		patternCache[id] = body ? new RegExp("(?:^| )(?:" + body + ")(?= |$)", flags) : /$^/;
	}
	const p = patternCache[id];
	p.lastIndex = 0;
	return p;
}
function eventPattern() { return phrasePattern(eventNames(), ""); }
function eventPatternAll() { return phrasePattern(eventNames(), "g"); }
function keepPattern() { return phrasePattern(split(DEFAULT_KEEP).concat(split(text("keepNames"))), ""); }

// ---------------------------------------------------------------------------
// Connection
// ---------------------------------------------------------------------------

function connect() {
	if (session) return session;
	if (!guestToken()) {
		const error = new ScriptLoginRequiredException("Sign in to Plex: press Login on this source, or enter the code that it shows on Home at plex.tv/link");
		error.needsCode = true;
		throw error;
	}

	const server = findServer();
	const s = {
		server,
		clientId: "grayjay-" + section() + "-" + hash(server.token + "|" + (cfg.id || "")),
		libs: [],
		link: null,
	};
	session = s;
	try {
		const body = getJson("/library/sections");
		s.libs = array(body.Directory).map((d) => {
			const lib = { key: String(d.key), title: d.title || "Library", type: d.type, agent: d.agent || "" };
			lib.section = sortLibrary(lib);
			if (combined() && lib.section !== null)
				for (const [name, place] of [["tvLibraries", "tv"], ["movieLibraries", "movies"], ["mediaLibraries", "media"]])
					if (named(name, lib.title)) lib.section = place;
			lib.forced = !combined() && named("alsoShow", lib.title) && lib.section !== null;
			lib.hidden = named("hide", lib.title);
			return lib;
		});
	} catch (e) {
		session = null;
		throw e;
	}
	note("Plex " + section() + ": " + s.libs.map((l) => l.title + " > " + (l.hidden ? "hidden" : l.section)).join(", "));
	return s;
}

// ---------------------------------------------------------------------------
// Signing in with a code, for screens where Grayjay has no Login (Android TV).
// The code and the sign-in stay in memory: they end when Grayjay restarts.
// Grayjay's own Login, or Send credentials from the phone, always comes first.
// ---------------------------------------------------------------------------

function pinHeaders(clientId) {
	return {
		"Accept": "application/json",
		"X-Plex-Client-Identifier": clientId,
		"X-Plex-Product": "Grayjay " + (cfg.name || "Plex"),
		"X-Plex-Version": VERSION,
		"X-Plex-Platform": "Android",
		"X-Plex-Device": "Android",
		"X-Plex-Device-Name": "Grayjay " + (cfg.name || "Plex"),
	};
}

/** True when there is a sign-in to use. Otherwise makes sure that a code is waiting. */
function guestToken() {
	if (bridge.isLoggedIn()) return true;
	if (guest && guest.token) return true;
	if (!guest) {
		let clientId = "grayjay-";
		for (let i = 0; i < 4; i++) clientId += hash(Math.random() + "|" + Date.now() + "|" + i);
		const answer = http.POST(cloud() + "/api/v2/pins", "", pinHeaders(clientId), false);
		if (!answer.isOk) throw new ScriptException("Plex gave no sign-in code (" + answer.code + "). Try again in a moment");
		const pin = JSON.parse(answer.body);
		guest = { id: pin.id, code: pin.code, until: Date.now() + ((Number(pin.expiresIn) || 900) - 15) * 1000, clientId, token: null };
		watchCode();
		return false;
	}
	return lookAtCode();
}

function lookAtCode() {
	if (!guest || guest.token || Date.now() > guest.until) return !!(guest && guest.token);
	const answer = http.GET(cloud() + "/api/v2/pins/" + guest.id, pinHeaders(guest.clientId), false);
	if (answer.isOk) guest.token = JSON.parse(answer.body).authToken || null;
	else if (answer.code === 404) guest.until = 0;
	return !!guest.token;
}

/** Keeps looking by itself, so this copy knows of the sign-in even if nobody asks it for anything. */
function watchCode() {
	try {
		bridge.setTimeout(() => {
			try { lookAtCode(); } catch (e) { /* next round */ }
			if (guest && !guest.token && Date.now() < guest.until) watchCode();
		}, 5000);
	} catch (e) { /* without a timer it looks whenever it is used */ }
}

/** Runs a list; while there is no sign-in the list holds one card with the code. */
function orCode(load) {
	return function () {
		try { return load.apply(null, arguments); } catch (e) {
			if (!e || !e.needsCode || !guest) throw e;
			return new ContentPager([new PlatformVideo(codeCard())], false);
		}
	};
}

function codeCard() {
	const over = Date.now() > guest.until;
	const picture = besideConfig("PlexSignIn.png");
	return {
		id: new PlatformID(PLATFORM, "signin-" + guest.id, cfg.id),
		name: guest.token ? "You're signed in. Go back to Home and refresh it"
			: over ? "This Plex code ran out. Turn this source off and on for a new one"
			: guest.code + " is your Plex code. Enter it at plex.tv/link, then refresh",
		thumbnails: new Thumbnails(picture ? [new Thumbnail(picture, 720)] : []),
		author: new PlatformAuthorLink(new PlatformID(PLATFORM, "signin", cfg.id), "Plex sign-in", "https://app.plex.tv/desktop/#!/", besideConfig("Plex.png")),
		datetime: Math.floor(Date.now() / 1000),
		duration: 0,
		viewCount: -1,
		url: "https://app.plex.tv/desktop/#!/?x=1&grayjay=" + section() + ".signin." + guest.id,
		shareUrl: "https://plex.tv/link",
		isLive: false,
	};
}

function codeDetails() {
	if (!guest) throw new UnavailableException("There is no sign-in waiting");
	try { lookAtCode(); } catch (e) { /* shows the code again */ }
	return new PlatformVideoDetails(Object.assign(codeCard(), {
		description: "1. On your phone or computer, open plex.tv/link and sign in to Plex.\n2. Enter the code above.\n3. Go back to Home here and press refresh.\n\n" +
			"The code works for about 15 minutes. This sign-in ends when Grayjay restarts. To keep it for good, press Login on this source in Grayjay on your phone, then use Send credentials.",
		video: new VideoSourceDescriptor([]),
		rating: null,
		subtitles: [],
	}));
}

function findServer() {
	const login = bridge.isLoggedIn();
	const response = http.GET(cloud() + "/api/v2/resources?includeHttps=1&includeRelay=1", login ? {
		"Accept": "application/json",
		"X-Plex-Product": "Grayjay " + (cfg.name || "Plex"),
	} : Object.assign(pinHeaders(guest.clientId), { "X-Plex-Token": guest.token }), login);
	if (!login && [401, 403, 498].includes(response.code)) guest = null;
	if (response.code === 401 || response.code === 403 || response.code === 498)
		throw new ScriptLoginRequiredException("Plex no longer accepts this sign-in. Log out of this source and log in again");
	if (!response.isOk)
		throw new ScriptException("plex.tv did not answer (" + response.code + "). Try again in a moment");

	const servers = array(JSON.parse(response.body))
		.filter((r) => String(r.provides || "").split(",").includes("server") && r.accessToken);
	if (!servers.length)
		throw new ScriptException("This Plex account has no server");

	const wanted = plain(text("serverName"));
	const chosen = wanted
		? servers.filter((r) => plain(r.name) === wanted)
		: servers.slice().sort((a, b) => Number(!!b.owned) - Number(!!a.owned));
	if (!chosen.length)
		throw new ScriptException("No Plex server is called \"" + text("serverName") + "\". You have: " + servers.map((r) => r.name).join(", "));

	// A client of its own, so that a dead address is given up on quickly. Grayjay on
	// a computer has none; the ordinary one works there, only slower.
	let probe = http.getDefaultClient(false);
	try {
		const own = http.newClient(false);
		own.setTimeout(PROBE_TIMEOUT_MS);
		probe = own;
	} catch (e) { /* keep the ordinary one */ }
	for (const r of chosen) {
		for (const uri of addresses(r)) {
			try {
				// No token goes out until the address has shown that it is this server.
				const answer = probe.GET(uri + "/identity", { "Accept": "application/json" }, false);
				if (!answer.isOk) continue;
				const id = JSON.parse(answer.body).MediaContainer.machineIdentifier;
				if (id === r.clientIdentifier)
					return { id, name: r.name, uri, token: r.accessToken };
			} catch (e) { /* next address */ }
		}
	}
	const error = new ScriptException("Your Plex server \"" + chosen[0].name + "\" can't be reached from this device right now");
	error.offline = true;
	throw error;
}

/** The server's addresses, best first: direct, then home network, then Plex's slow relay. */
function addresses(resource) {
	const rank = (c) => (c.relay ? 4 : c.local ? 2 : 0) + (/\.plex\.direct[:/]?/.test(c.uri) ? 0 : 1);
	const found = array(resource.connections)
		.filter((c) => typeof c.uri === "string" && allowedAddress(c.uri))
		.sort((a, b) => rank(a) - rank(b))
		.map((c) => c.uri.replace(/\/+$/, ""));
	return Array.from(new Set(found));
}

/** Only addresses that this source's permissions list allows. */
function allowedAddress(uri) {
	const match = /^https?:\/\/([^/:?#]+)/i.exec(uri);
	if (!match) return false;
	const host = match[1].toLowerCase();
	return array(cfg.allowUrls).some((rule) => {
		const r = String(rule).toLowerCase();
		if (r === "everywhere") return true;
		return r.startsWith(".") ? host.endsWith(r) || host === r.slice(1) : host === r;
	});
}

function headers(extra) {
	return Object.assign({
		"Accept": "application/json",
		"X-Plex-Token": session.server.token,
		"X-Plex-Client-Identifier": session.clientId,
		"X-Plex-Product": "Grayjay",
		"X-Plex-Version": VERSION,
		"X-Plex-Platform": "Android",
		"X-Plex-Device-Name": "Grayjay",
	}, extra || {});
}

function send(method, path, extra) {
	let response;
	try {
		response = http.request(method, session.server.uri + path, headers(extra), false);
	} catch (e) {
		// The phone may have changed network: look for the server again, once.
		session = Object.assign({}, session, { server: findServer(), link: null });
		response = http.request(method, session.server.uri + path, headers(extra), false);
	}
	check(response);
	return response;
}

function check(response) {
	if (response.code === 401) {
		session = null;
		guest = null;
		throw new ScriptLoginRequiredException("Your Plex server no longer accepts this sign-in. Log out of this source and log in again");
	}
	if (response.code === 404) throw new UnavailableException("This is no longer in your Plex library");
	if (!response.isOk) throw new ScriptException("Your Plex server answered with an error (" + response.code + ")");
}

function container(response) {
	const body = JSON.parse(response.body || "{}");
	return body.MediaContainer || {};
}
function getJson(path) { return container(send("GET", path)); }

/** Several requests at once. Each entry is a path; a failed one comes back as null. */
function getMany(paths) {
	if (!paths.length) return [];
	if (paths.length === 1) return [getJson(paths[0])];
	let batch = http.batch();
	for (const path of paths) batch = batch.GET(session.server.uri + path, headers(), false);
	let answers = [];
	try { answers = batch.execute(); } catch (e) { /* handled one by one below */ }
	const result = [];
	let failed = null;
	for (let i = 0; i < paths.length; i++) {
		const answer = answers[i];
		if (answer && answer.isOk) result.push(container(answer));
		else { result.push(null); failed = failed || answer; }
	}
	if (result.every((r) => r === null)) {
		if (failed && failed.code) check(failed);
		return paths.map((p) => getJson(p)); // finds the server again if it moved
	}
	return result;
}

// ---------------------------------------------------------------------------
// Feeds. Libraries can hold hundreds of thousands of items, so everything here
// asks Plex for one page at a time.
// ---------------------------------------------------------------------------

/** One paged Plex query. */
class Feed {
	constructor(path, accept, map) {
		this.path = path;
		this.accept = accept || (() => true);
		this.map = map || null;
		this.start = 0;
		this.buffer = [];
		this.done = false;
		this.fetches = 0;
	}
	nextPath() {
		return this.path + (this.path.includes("?") ? "&" : "?") +
			"X-Plex-Container-Start=" + this.start + "&X-Plex-Container-Size=" + PAGE_SIZE;
	}
	take(body) {
		this.fetches++;
		if (!body) { this.done = true; return; }
		const items = array(body.Metadata);
		const paged = body.totalSize !== undefined || items.length <= PAGE_SIZE;
		this.start += items.length;
		const total = body.totalSize !== undefined ? Number(body.totalSize) : (paged && items.length === PAGE_SIZE ? Infinity : this.start);
		if (!items.length || this.start >= total) this.done = true;
		const sectionId = body.librarySectionID;
		for (const item of items) {
			if (item.librarySectionID === undefined && sectionId !== undefined) item.librarySectionID = sectionId;
			if (this.accept(item)) this.buffer.push(item);
		}
	}
	get needsMore() { return !this.done && this.buffer.length === 0; }
	get finished() { return this.done && this.buffer.length === 0; }
}

/** Several queries read as one list, newest first (or one after the other). */
class MergedFeed {
	constructor(feeds, order) {
		this.feeds = feeds;
		this.order = order || "added";
	}
	page(count) {
		const out = [];
		this.feeds.forEach((f) => { f.fetches = 0; });
		while (out.length < count) {
			const hungry = this.feeds.filter((f) => f.needsMore && f.fetches < FETCHES_PER_PAGE);
			if (hungry.length) {
				const bodies = getMany(hungry.map((f) => f.nextPath()));
				hungry.forEach((f, i) => f.take(bodies[i]));
				continue;
			}
			// A feed that is still empty after its share of requests: show what there is.
			if (this.order === "added" && this.feeds.some((f) => f.needsMore)) break;
			const ready = this.feeds.filter((f) => f.buffer.length);
			if (!ready.length) break;
			let best = ready[0];
			if (this.order === "added")
				for (const f of ready) if (added(f.buffer[0]) > added(best.buffer[0])) best = f;
			out.push(best.buffer.shift());
		}
		return out;
	}
	get finished() { return this.feeds.every((f) => f.finished); }
}

/** Several feeds taking turns, one item each. */
class TurnsFeed {
	constructor(feeds) { this.feeds = feeds; }
	page(count) {
		const open = this.feeds.filter((f) => !f.finished);
		const share = Math.max(1, Math.ceil(count / Math.max(1, open.length)));
		const pages = open.map((f) => f.page(share));
		const out = [];
		for (let i = 0; i < share; i++) for (const page of pages) if (page[i]) out.push(page[i]);
		return out;
	}
	get finished() { return this.feeds.every((f) => f.finished); }
}

/** A short list that is fetched once. */
class ListFeed {
	constructor(load) { this.load = load; this.finished = false; }
	page() {
		this.finished = true;
		try { return this.load(); } catch (e) {
			if (isLoginError(e) || e.offline) throw e;
			note("Plex: a short list was skipped");
			return [];
		}
	}
}

/** The pager that Grayjay sees: parts one after another, each item once. */
class FeedPager extends ContentPager {
	constructor(parts, parentsAsPlaylists, map) {
		super([], false);
		this.parts = parts;
		this.seen = {};
		this.map = map || ((item) => toContent(item, parentsAsPlaylists));
		this.fill();
	}
	fill() {
		const results = [];
		while (this.parts.length && results.length < PAGE_SIZE / 2) {
			const part = this.parts[0];
			const page = part.page(PAGE_SIZE - results.length);
			for (const item of page) {
				if (item.ratingKey !== undefined) {
					if (this.seen[item.ratingKey]) continue;
					this.seen[item.ratingKey] = true;
				}
				const content = this.map(item);
				if (content) results.push(content);
			}
			if (part.finished) this.parts.shift();
			else if (!page.length) break;
		}
		this.results = results;
		this.hasMore = this.parts.length > 0;
	}
	nextPage() { this.fill(); return this; }
}

class ChannelListPager extends ChannelPager {
	constructor(first, feeds) {
		super([], false);
		this.feed = new MergedFeed(feeds, "none");
		this.results = first.concat(this.feed.page(PAGE_SIZE).map(toChannel));
		this.hasMore = !this.feed.finished;
	}
	nextPage() {
		this.results = this.feed.page(PAGE_SIZE).map(toChannel);
		this.hasMore = !this.feed.finished;
		return this;
	}
}

class VideoListPager extends VideoPager {
	constructor(feed) {
		super([], false);
		this.feed = feed;
		this.nextPage();
	}
	nextPage() {
		this.results = this.feed.page(PAGE_SIZE).filter((i) => PLAYABLE.includes(i.type)).map(toVideo);
		this.hasMore = !this.feed.finished;
		return this;
	}
}

/** A whole series, newest episode first. Plex lists them oldest first, so read from the end. */
class BackwardsFeed {
	constructor(path) { this.path = path; this.end = null; this.finished = false; }
	page() {
		if (this.end === null) {
			const head = getJson(this.path + "?X-Plex-Container-Start=0&X-Plex-Container-Size=0");
			this.end = Number(head.totalSize !== undefined ? head.totalSize : head.size || 0);
			if (array(head.Metadata).length > 0) { // a server that ignored the paging
				this.finished = true;
				return share(head).reverse();
			}
		}
		const start = Math.max(0, this.end - PAGE_SIZE);
		const size = this.end - start;
		if (size <= 0) { this.finished = true; return []; }
		const body = getJson(this.path + "?X-Plex-Container-Start=" + start + "&X-Plex-Container-Size=" + size);
		this.end = start;
		this.finished = start === 0;
		return share(body).reverse();
	}
}

function share(body) {
	const items = array(body.Metadata);
	for (const item of items)
		if (item.librarySectionID === undefined && body.librarySectionID !== undefined) item.librarySectionID = body.librarySectionID;
	return items;
}

function leafType(lib) { return lib.type === "show" ? TYPE.episode : lib.type === "artist" ? TYPE.track : TYPE.movie; }
function parentType(lib) { return lib.type === "show" ? TYPE.show : lib.type === "artist" ? TYPE.artist : null; }

function libraryPath(lib, type, query) {
	return "/library/sections/" + lib.key + "/all?type=" + type + (query ? "&" + query : "");
}

function recentFeeds(s, want) {
	return scopes(s, want).map(({ lib, only }) => {
		const query = only ? eventQuery(lib.type === "show" ? "show.title" : "title") : "";
		if (query === null) return null;
		return new Feed(libraryPath(lib, leafType(lib), joinQuery(query, "sort=addedAt:desc")), (i) => belongs(s, i, want));
	}).filter(Boolean);
}

/** Series (or artists) whose title contains the words. */
function parentFeeds(s, query, want) {
	return scopes(s, want).filter(({ lib }) => parentType(lib)).map(({ lib, only }) => {
		const events = only ? eventQuery("title") : "";
		if (events === null) return null;
		return new Feed(libraryPath(lib, parentType(lib),
			joinQuery(query ? "title=" + encodeURIComponent(query) : "", events, "sort=titleSort")), (i) => belongs(s, i, want));
	}).filter(Boolean);
}

function searchFeeds(query, want) {
	const s = connect();
	if (!query) return [];
	const parts = [];
	const episode = /^(.+?)\s+s(\d{1,2})\s*e(\d{1,4})$/i.exec(query);
	if (episode) {
		parts.push(new MergedFeed(scopes(s, want).filter(({ lib }) => lib.type === "show").map(({ lib }) =>
			new Feed(libraryPath(lib, TYPE.episode, "show.title=" + encodeURIComponent(episode[1]) +
				"&season.index=" + Number(episode[2]) + "&episode.index=" + Number(episode[3])), (i) => belongs(s, i, want))), "none"));
		return parts;
	}
	// Plex's own search first: it also knows original titles and small typing errors.
	parts.push(new ListFeed(() => {
		const body = getJson("/hubs/search?query=" + encodeURIComponent(query) + "&limit=40");
		const found = [];
		for (const hub of array(body.Hub)) {
			if (!["movie", "show", "episode", "clip", "artist", "track"].includes(hub.type)) continue;
			for (const item of array(hub.Metadata)) if (belongs(s, item, want)) found.push(item);
		}
		const rank = (i) => (["show", "movie", "artist"].includes(i.type) ? 0 : 1);
		return found.map((item, at) => ({ item, at })).sort((a, b) => rank(a.item) - rank(b.item) || a.at - b.at).map((x) => x.item);
	}));
	// Then every title that contains the words, page by page.
	const q = encodeURIComponent(query);
	parts.push(new MergedFeed(parentFeeds(s, query, want), "none"));
	const leaves = (field, sort) => scopes(s, want).filter(({ lib }) => field === "title" || lib.type === "show").map(({ lib, only }) => {
		const events = only ? eventQuery(lib.type === "show" ? "show.title" : "title") : "";
		if (events === null) return null;
		return new Feed(libraryPath(lib, leafType(lib), joinQuery(field + "=" + q, events, sort)), (i) => belongs(s, i, want));
	}).filter(Boolean);
	parts.push(new MergedFeed(leaves("title", "sort=addedAt:desc"), "added"));
	parts.push(new MergedFeed(leaves("show.title", "sort=show.titleSort,season.index,episode.index"), "none"));
	return parts;
}

function continueWatching() {
	const s = connect();
	const items = share(getJson("/hubs/continueWatching/items?X-Plex-Container-Start=0&X-Plex-Container-Size=40"));
	return items.filter((i) => PLAYABLE.includes(i.type) && belongs(s, i)).slice(0, 12);
}

// ---------------------------------------------------------------------------
// Pages: series, libraries, seasons
// ---------------------------------------------------------------------------

function getChannel(url) {
	const s = connect();
	const { kind, id } = parse(url);
	if (kind === "section") return sectionChannel(pageOf(id));
	if (kind === "library") return libraryChannel(library(s, id));
	return toChannel(one(id));
}

function getChannelContents(url) {
	const s = connect();
	const { kind, id } = parse(url);
	if (kind === "section") return new FeedPager([new MergedFeed(recentFeeds(s, pageOf(id).section))]);
	if (kind === "library") {
		const lib = library(s, id);
		return new FeedPager([new MergedFeed([
			new Feed(libraryPath(lib, leafType(lib), "sort=addedAt:desc"), (i) => belongs(s, i))])]);
	}
	return new FeedPager([new BackwardsFeed("/library/metadata/" + id + "/allLeaves")]);
}

function searchChannelContents(url, query) {
	const s = connect();
	const { kind, id } = parse(url);
	const q = clean(query);
	if (kind === "section") return new FeedPager(searchFeeds(q, pageOf(id).section), true);
	if (kind === "library") {
		const lib = library(s, id);
		const parts = [];
		if (parentType(lib))
			parts.push(new MergedFeed([new Feed(libraryPath(lib, parentType(lib), "title=" + encodeURIComponent(q) + "&sort=titleSort"), (i) => belongs(s, i))], "none"));
		parts.push(new MergedFeed([new Feed(libraryPath(lib, leafType(lib), "title=" + encodeURIComponent(q)), (i) => belongs(s, i))], "none"));
		return new FeedPager(parts, true);
	}
	const words = plain(q).split(" ");
	return new FeedPager([new MergedFeed([new Feed("/library/metadata/" + id + "/allLeaves", (i) => {
		const name = plain(videoName(i));
		return words.every((w) => name.includes(w));
	})], "none")]);
}

/** A series page lists its seasons. The other pages list series, or films by genre. */
function getChannelPlaylists(url) {
	const s = connect();
	const { kind, id } = parse(url);
	if (kind === "library") {
		const lib = library(s, id);
		if (parentType(lib)) {
			const feed = new Feed(libraryPath(lib, parentType(lib), "sort=titleSort"), (i) => belongs(s, i));
			return new FeedPager([new MergedFeed([feed], "none")], false, toPlaylist);
		}
		return new PlaylistPager(filmLists(lib), false);
	}
	if (kind === "section") {
		const place = pageOf(id).section;
		const films = s.libs.filter((l) => !l.hidden && l.section === place && l.type === "movie");
		return new FeedPager([
			new ListFeed(() => [].concat(...films.map((lib) => filmLists(lib, place, films.length > 1 || place === "media")))),
			new MergedFeed(parentFeeds(s, "", place), "none"),
		], false, (x) => (x instanceof PlatformPlaylist ? x : toPlaylist(x)));
	}
	const seasons = array(getJson("/library/metadata/" + id + "/children").Metadata)
		.filter((x) => x.type === "season" || x.type === "album");
	const show = one(id);
	return new PlaylistPager([toPlaylist(show)].concat(seasons.map(toPlaylist)), false);
}

/** One film library as lists: everything, not watched, and each genre. */
function filmLists(lib, place, named) {
	const card = (name, query) => listCard(lib, named ? lib.title + ": " + name : name, query, place);
	const lists = [card("All, A to Z", "sort=titleSort"), card("Not watched yet", "unwatched=1&sort=addedAt:desc")];
	try {
		for (const genre of array(getJson("/library/sections/" + lib.key + "/genre").Directory))
			if (/^\d+$/.test(String(genre.key))) lists.push(card(genre.title, "genre=" + genre.key + "&sort=titleSort"));
	} catch (e) { note("Plex: no genres for " + lib.title); }
	return lists;
}

function getPlaylist(url) {
	const s = connect();
	const { kind, id, params } = parse(url);
	if (kind === "list") {
		const lib = library(s, id);
		const query = params.q || "sort=titleSort";
		return new PlatformPlaylistDetails(Object.assign(listCard(lib, params.name || lib.title, query, params.place), {
			contents: new VideoListPager(new MergedFeed([new Feed(libraryPath(lib, leafType(lib), query), (i) => belongs(s, i, params.place))], "none")),
		}));
	}
	const item = one(id);
	const path = "/library/metadata/" + id + (kind === "all" ? "/allLeaves" : "/children");
	const card = toPlaylist(item);
	card.contents = new VideoListPager(new MergedFeed([new Feed(path, null)], "none"));
	return new PlatformPlaylistDetails(card);
}

function library(s, key) {
	const lib = s.libs.find((l) => l.key === String(key));
	if (!lib) throw new UnavailableException("This library is no longer on your Plex server");
	return lib;
}

function pageOf(id) {
	const page = PAGES.find((p) => p.id === Number(id));
	if (!page) throw new UnavailableException("There is no such page");
	return page;
}

function one(id, extra) {
	const item = share(getJson("/library/metadata/" + id + (extra || "")))[0];
	if (!item) throw new UnavailableException("This is no longer in your Plex library");
	return item;
}

// ---------------------------------------------------------------------------
// Cards
// ---------------------------------------------------------------------------

function toContent(item, parentsAsPlaylists) {
	if (PLAYABLE.includes(item.type)) return toVideo(item);
	if (parentsAsPlaylists && ["show", "season", "artist", "album"].includes(item.type)) return toPlaylist(item);
	return null;
}

function videoCard(item) {
	return {
		id: new PlatformID(PLATFORM, String(item.ratingKey), cfg.id),
		name: videoName(item),
		thumbnails: thumbnails(item),
		author: author(item),
		datetime: added(item),
		duration: Math.round((item.duration || 0) / 1000),
		viewCount: -1,
		url: pageUrl("video", item.ratingKey),
		shareUrl: shareUrl(item.ratingKey),
		isLive: false,
		playbackTime: item.viewOffset ? Math.floor(item.viewOffset / 1000) : -1,
		playbackDate: item.lastViewedAt || undefined,
	};
}
function toVideo(item) { return new PlatformVideo(videoCard(item)); }

function videoName(item) {
	if (item.type === "episode") {
		const season = item.parentIndex, number = item.index;
		const title = item.title || "";
		if (season !== undefined && number !== undefined) return "S" + pad(season) + "E" + pad(number) + " " + title;
		if (item.originallyAvailableAt) return item.originallyAvailableAt + " " + title;
		return title;
	}
	if (item.type === "movie" && item.year && !String(item.title).includes(String(item.year))) return item.title + " (" + item.year + ")";
	return item.title || "Untitled";
}

function author(item) {
	if (["episode", "track"].includes(item.type) && item.grandparentRatingKey)
		return new PlatformAuthorLink(new PlatformID(PLATFORM, String(item.grandparentRatingKey), cfg.id),
			item.grandparentTitle || PLATFORM, pageUrl("show", item.grandparentRatingKey), image(item.grandparentThumb, 200, 300));
	if (["season", "album"].includes(item.type) && item.parentRatingKey)
		return new PlatformAuthorLink(new PlatformID(PLATFORM, String(item.parentRatingKey), cfg.id),
			item.parentTitle || PLATFORM, pageUrl("show", item.parentRatingKey), image(item.parentThumb, 200, 300));
	const lib = libraryOf(session, item);
	if (combined() && lib && lib.section) {
		const place = placeOf(lib, item);
		return pageAuthor(PAGES.find((p) => p.section === place));
	}
	const key = lib ? lib.key : String(item.librarySectionID || "0");
	return new PlatformAuthorLink(new PlatformID(PLATFORM, "library-" + key, cfg.id),
		lib ? lib.title : item.librarySectionTitle || PLATFORM, pageUrl("library", key), null);
}

function toChannel(item) {
	return new PlatformChannel({
		id: new PlatformID(PLATFORM, String(item.ratingKey), cfg.id),
		name: item.title || "Untitled",
		thumbnail: image(item.thumb, 300, 450),
		banner: image(item.art, 1280, 720),
		subscribers: 0,
		description: [facts(item), item.summary].filter(Boolean).join("\n\n"),
		url: pageUrl("show", item.ratingKey),
		links: {},
	});
}

function pageAuthor(page) {
	return new PlatformAuthorLink(new PlatformID(PLATFORM, "page-" + page.id, cfg.id), page.name, pageUrl("section", page.id), besideConfig(page.icon));
}

function sectionChannel(page) {
	return new PlatformChannel({
		id: new PlatformID(PLATFORM, "page-" + page.id, cfg.id),
		name: page.name,
		thumbnail: besideConfig(page.icon),
		banner: null,
		subscribers: 0,
		description: page.about + " Newest first here; open Playlists to browse by name.",
		url: pageUrl("section", page.id),
		links: {},
	});
}

/** A file in the same folder as this source's own config. */
function besideConfig(name) {
	const at = String(cfg.sourceUrl || "");
	return /^https?:/.test(at) ? at.replace(/[^\/]*$/, "") + name : null;
}

function libraryChannel(lib) {
	return new PlatformChannel({
		id: new PlatformID(PLATFORM, "library-" + lib.key, cfg.id),
		name: lib.title,
		thumbnail: null,
		banner: null,
		subscribers: 0,
		description: "Library on " + session.server.name + ". Newest first here; open Playlists to browse by name.",
		url: pageUrl("library", lib.key),
		links: {},
	});
}

function toPlaylist(item) {
	const whole = item.type === "show" || item.type === "artist";
	const count = Number(item.leafCount);
	return new PlatformPlaylist({
		id: new PlatformID(PLATFORM, (whole ? "all-" : "") + item.ratingKey, cfg.id),
		name: item.type === "season" ? (item.parentTitle ? item.parentTitle + ": " : "") + item.title : item.title || "Untitled",
		author: whole
			? new PlatformAuthorLink(new PlatformID(PLATFORM, String(item.ratingKey), cfg.id), item.title || PLATFORM, pageUrl("show", item.ratingKey), image(item.thumb, 200, 300))
			: author(item),
		datetime: added(item),
		thumbnail: image(whole ? item.art || item.thumb : item.thumb || item.parentThumb, 640, 360),
		thumbnails: thumbnails(item),
		videoCount: isFinite(count) ? count : -1,
		url: pageUrl(whole ? "all" : "season", item.ratingKey),
		shareUrl: shareUrl(item.ratingKey),
	});
}

function listCard(lib, name, query, place) {
	return new PlatformPlaylist({
		id: new PlatformID(PLATFORM, "list-" + lib.key + "-" + query + (place ? "-" + place : ""), cfg.id),
		name,
		author: new PlatformAuthorLink(new PlatformID(PLATFORM, "library-" + lib.key, cfg.id), lib.title, pageUrl("library", lib.key), null),
		datetime: 0,
		thumbnail: null,
		thumbnails: new Thumbnails([]),
		videoCount: -1,
		url: pageUrl("list", lib.key, place ? { q: query, name, place } : { q: query, name }),
	});
}

function thumbnails(item) {
	// Grayjay's cards are wide. An episode has a wide still; a film's wide picture is its backdrop.
	const path = ["movie", "show", "artist"].includes(item.type) && !isMedia(item)
		? item.art || item.thumb
		: item.thumb || item.grandparentThumb || item.art;
	if (!path) return new Thumbnails([]);
	return new Thumbnails([[640, 360], [1280, 720]]
		.map(([w, h]) => [image(path, w, h), h]).filter(([url]) => url).map(([url, h]) => new Thumbnail(url, h)));
}

function isMedia(item) {
	if (!combined()) return section() === "media";
	const lib = libraryOf(session, item);
	return !!lib && placeOf(lib, item) === "media";
}

function facts(item) {
	return [
		item.originallyAvailableAt || item.year,
		item.contentRating,
		item.duration ? Math.round(item.duration / 60000) + " min" : null,
		array(item.Genre).map((g) => g.tag).slice(0, 4).join(", "),
		item.studio,
	].filter(Boolean).join(" · ");
}

// ---------------------------------------------------------------------------
// Playing
// ---------------------------------------------------------------------------

const QUALITIES = [
	{ height: 480, width: 854, kbps: 2000 },
	{ height: 720, width: 1280, kbps: 4000 },
	{ height: 1080, width: 1920, kbps: 8000 },
	{ height: 1080, width: 1920, kbps: 16000 },
];
const CONTAINERS = {
	mp4: "video/mp4", m4v: "video/mp4", mov: "video/quicktime", mkv: "video/x-matroska", webm: "video/webm",
	mpegts: "video/mp2t", ts: "video/mp2t", avi: "video/x-msvideo", flv: "video/x-flv", "3gp": "video/3gpp",
};
const SOUND = [
	["aac", "mp3", "flac", "opus", "vorbis", "pcm", "alac"],
	["aac", "mp3", "flac", "opus", "vorbis", "pcm", "alac", "ac3", "eac3"],
	null, // everything
];
const PICTURE = ["h264", "hevc", "vp8", "vp9", "av1", "mpeg4"];

function getContentDetails(url) {
	if (kindOf(url) === "signin") return codeDetails();
	connect();
	const { id } = parse(url);
	const item = one(id, "?includeChapters=1&includeMarkers=1");
	const media = array(item.Media).filter((m) => array(m.Part).length);
	if (!media.length) throw new UnavailableException("Plex has no playable file for this");

	const card = videoCard(item);
	card.description = describe(item, media[0]);
	card.rating = null;
	card.subtitles = [];
	if (item.type === "track") {
		card.video = new UnMuxVideoSourceDescriptor([], media.map((m) => audioSource(item, m)));
	} else {
		media.forEach((m) => chooseStreams(m));
		card.video = new VideoSourceDescriptor(videoSources(item, media));
		card.subtitles = subtitles(media[0]);
	}
	return new PlatformVideoDetails(card);
}

function describe(item, media) {
	const streams = array(array(media.Part)[0].Stream);
	const sound = streams.filter((x) => x.streamType === 2).map((x) => x.displayTitle || x.language || x.codec);
	const subs = streams.filter((x) => x.streamType === 3).map((x) => x.displayTitle || x.language || x.codec);
	return [
		facts(item),
		item.tagline,
		item.summary,
		sound.length > 1 ? "Sound in this file: " + sound.join(", ") : null,
		subs.length ? "Subtitles in this file: " + subs.join(", ") : null,
	].filter(Boolean).join("\n\n");
}

/** Applies the language settings, if set. This is the same choice that Plex's own apps save. */
function chooseStreams(media) {
	const part = array(media.Part)[0];
	const streams = array(part.Stream);
	const changes = [];
	for (const [setting, type, param] of [["soundLanguage", 2, "audioStreamID"], ["subtitleLanguage", 3, "subtitleStreamID"]]) {
		const wanted = text(setting);
		if (!wanted) continue;
		const all = streams.filter((x) => x.streamType === type);
		const current = all.find((x) => x.selected);
		if (current && speaks(current, wanted)) continue;
		const better = all.find((x) => speaks(x, wanted) && !x.forced) || all.find((x) => speaks(x, wanted));
		if (!better) continue;
		changes.push(param + "=" + better.id);
		all.forEach((x) => { x.selected = x === better; });
	}
	if (!changes.length) return;
	try { send("PUT", "/library/parts/" + part.id + "?" + changes.join("&") + "&allParts=1"); }
	catch (e) { note("Plex: the language choice was not saved"); }
}

const LANGUAGES = {
	english: "en", korean: "ko", chinese: "zh", mandarin: "zh", cantonese: "yue", japanese: "ja", thai: "th", vietnamese: "vi",
	indonesian: "id", malay: "ms", hindi: "hi", tamil: "ta", arabic: "ar", turkish: "tr", russian: "ru", ukrainian: "uk", polish: "pl",
	german: "de", french: "fr", spanish: "es", portuguese: "pt", italian: "it", dutch: "nl", swedish: "sv", norwegian: "no", danish: "da", finnish: "fi", greek: "el",
};
function speaks(stream, wanted) {
	const w = LANGUAGES[plain(wanted)] || plain(wanted);
	return [stream.language, stream.languageTag, stream.languageCode].some((x) => {
		const have = plain(x || "");
		return have === w || (w.length > 1 && have.split(" ")[0] === w);
	});
}

function videoSources(item, media) {
	const sources = [];
	const add = (rank, height, made) => sources.push({ rank, height, made });
	const seconds = Math.round((item.duration || media[0].duration || 0) / 1000);

	media.forEach((m, mediaIndex) => {
		const part = array(m.Part)[0];
		const streams = array(part.Stream);
		const picture = streams.find((x) => x.streamType === 1) || {};
		const allSound = streams.filter((x) => x.streamType === 2);
		const sound = allSound.find((x) => x.selected) || allSound[0] || {};
		const videoCodec = String(picture.codec || m.videoCodec || "").toLowerCase();
		const soundCodec = String(sound.codec || m.audioCodec || "").toLowerCase();
		const size = frame(m);
		const joined = array(m.Part).length > 1; // a film in several files: only Plex can join them
		const mime = CONTAINERS[String(part.container || m.container || "").toLowerCase()];
		const soundOk = !soundCodec || SOUND[choice("directSound")] === null ||
			SOUND[choice("directSound")].some((c) => soundCodec === c || (c === "pcm" && soundCodec.startsWith("pcm")));
		const rightSound = !text("soundLanguage") || allSound.length < 2 || sound === (allSound.find((x) => x.default) || allSound[0]);
		const pictureOk = PICTURE.includes(videoCodec) && !(videoCodec === "h264" && Number(picture.bitDepth) > 8);
		const direct = !!mime && soundOk && rightSound && pictureOk;
		const version = media.length > 1 ? ", version " + (mediaIndex + 1) : "";

		if (!joined && part.key) {
			add(direct ? 0 : 5, size.height, new VideoUrlSource({
				name: "Original file (" + [size.label, videoCodec.toUpperCase(), soundCodec.toUpperCase(), rate(m.bitrate)].filter(Boolean).join(" ") + ")" + version,
				width: size.width,
				height: size.height,
				// Grayjay prefers "video/mp4" over the order given here, so a file whose
				// sound this phone may not play must not carry that name.
				container: direct || (mime && mime !== "video/mp4") ? mime : "video/x-m4v",
				codec: videoCodec,
				bitrate: Number(m.bitrate || 0) * 1000,
				duration: seconds,
				url: link(part.key),
			}));
		}
		add(2, size.height, new HLSSource({
			name: "Original picture, converted sound" + version,
			width: size.width,
			height: size.height,
			duration: seconds,
			url: transcode(item, mediaIndex, joined ? -1 : 0, "copy", null, false),
		}));
		if (mediaIndex > 0) return;
		const usable = QUALITIES.filter((q) => q.height <= size.height && (!m.bitrate || q.kbps < Number(m.bitrate) || q.height < size.height));
		usable.forEach((q) => add(3, q.height, new HLSSource({
			name: q.height + "p " + q.kbps / 1000 + " Mbps",
			width: q.width,
			height: q.height,
			duration: seconds,
			url: transcode(item, mediaIndex, joined ? -1 : 0, "q" + q.kbps, q, false),
		})));
		// Subtitles inside the file can't be handed to Grayjay, so Plex draws them into the picture.
		const inside = streams.find((x) => x.streamType === 3 && x.selected && !x.key);
		if (inside) {
			const q = usable[usable.length - 1] || { height: size.height, width: size.width, kbps: Number(m.bitrate) || 8000 };
			add(4, q.height, new HLSSource({
				name: q.height + "p with " + (inside.language || "chosen") + " subtitles",
				width: q.width,
				height: q.height,
				duration: seconds,
				url: transcode(item, mediaIndex, joined ? -1 : 0, "subs", q, true),
			}));
		}
	});
	// Grayjay looks at the last source for the best size, then takes the first one of that size.
	return sources.map((x, at) => Object.assign(x, { at }))
		.sort((a, b) => a.height - b.height || a.rank - b.rank || a.at - b.at).map((x) => x.made);
}

/** Wide films are 1920x800 and the like. Naming the usual size keeps them from losing to a conversion. */
function frame(media) {
	const name = String(media.videoResolution || "").toLowerCase();
	const known = { "8k": [7680, 4320], "4k": [3840, 2160], "2k": [2560, 1440], "1080": [1920, 1080], "720": [1280, 720], "576": [1024, 576], "480": [854, 480], "sd": [854, 480] }[name];
	if (known) return { width: known[0], height: known[1], label: /k$/.test(name) ? name.toUpperCase() : known[1] + "p" };
	const width = Number(media.width) || 1280, height = Number(media.height) || 720;
	return { width, height, label: height + "p" };
}

function rate(kbps) { return kbps ? (Number(kbps) / 1000).toFixed(1).replace(/\.0$/, "") + " Mbps" : ""; }

function transcode(item, mediaIndex, partIndex, tag, quality, burn) {
	const id = session.clientId + "-" + item.ratingKey + "-" + mediaIndex + "-" + tag;
	const codecs = quality ? "h264" : "h264,hevc";
	const query = {
		path: "/library/metadata/" + item.ratingKey,
		mediaIndex,
		partIndex,
		protocol: "hls",
		fastSeek: 1,
		copyts: 1,
		directPlay: 0,
		directStream: quality ? 0 : 1,
		directStreamAudio: 1,
		subtitles: burn ? "burn" : "none",
		location: "wan",
		mediaBufferSize: 102400,
		session: id,
		transcodeSessionId: id,
		"X-Plex-Session-Identifier": id,
		"X-Plex-Client-Identifier": session.clientId,
		"X-Plex-Product": "Grayjay",
		"X-Plex-Platform": "Android",
		"X-Plex-Client-Profile-Name": "generic",
		"X-Plex-Client-Profile-Extra": "add-transcode-target(type=videoProfile&context=streaming&protocol=hls&container=mpegts&videoCodec=" + codecs + "&audioCodec=aac&replace=true)",
	};
	if (quality) {
		query.videoResolution = quality.width + "x" + quality.height;
		query.maxVideoBitrate = quality.kbps;
		query.videoBitrate = quality.kbps;
		query.videoQuality = 100;
	}
	return link("/video/:/transcode/universal/start.m3u8?" +
		Object.keys(query).map((k) => k + "=" + encodeURIComponent(query[k])).join("&"));
}

function audioSource(item, media) {
	const part = array(media.Part)[0];
	const kind = String(part.container || media.container || "mp3").toLowerCase();
	return new AudioUrlSource({
		name: [String(media.audioCodec || kind).toUpperCase(), media.bitrate ? media.bitrate + " kbps" : ""].filter(Boolean).join(" "),
		container: { mp3: "audio/mp3", flac: "audio/flac", mp4: "audio/mp4", m4a: "audio/mp4", ogg: "audio/ogg", opus: "audio/ogg", wav: "audio/wav" }[kind] || "audio/" + kind,
		codec: media.audioCodec || kind,
		bitrate: Number(media.bitrate || 0) * 1000,
		duration: Math.round((item.duration || 0) / 1000),
		url: link(part.key),
		language: Language.UNKNOWN,
	});
}

// Subtitle files that sit beside the video. Plex turns most kinds into SRT itself.
function subtitles(media) {
	return array(array(media.Part)[0].Stream)
		.filter((x) => x.streamType === 3 && x.key && !["vobsub", "pgs", "dvd_subtitle", "sub"].includes(String(x.codec).toLowerCase()))
		.map((x) => {
			const path = x.key + (x.key.includes("?") ? "&" : "?") + "encoding=utf-8&format=srt";
			return {
				name: x.extendedDisplayTitle || x.displayTitle || x.language || "Subtitles",
				language: x.languageTag || x.languageCode || undefined,
				url: shareUrl("subtitle-" + x.id),
				format: "application/x-subrip",
				getSubtitles() { return toSrt(send("GET", path, { "Accept": "*/*" }).body || ""); },
			};
		});
}

/** Accepts SRT as it is, and turns WebVTT, ASS/SSA and SAMI (common for Korean TV) into SRT. */
function toSrt(raw) {
	const body = String(raw).replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
	let cues = null;
	if (/^WEBVTT/.test(body)) {
		cues = body.split(/\n\n+/).map((block) => {
			const m = /(?:(\d+):)?(\d\d):(\d\d)\.(\d{3}) --> (?:(\d+):)?(\d\d):(\d\d)\.(\d{3})[^\n]*\n([\s\S]+)/.exec(block);
			return m && { from: time(m[1], m[2], m[3], m[4]), to: time(m[5], m[6], m[7], m[8]), text: m[9] };
		});
	} else if (/^\[Script Info\]/im.test(body) || /^Dialogue:/m.test(body)) {
		const fields = ((/\[Events\][\s\S]*?\nFormat:([^\n]*)/i.exec(body) || [])[1] || "Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text")
			.split(",").map((f) => f.trim().toLowerCase());
		cues = body.split("\n").filter((l) => /^Dialogue:/.test(l)).map((line) => {
			const values = line.slice(9).split(",");
			const row = values.slice(0, fields.length - 1).concat(values.slice(fields.length - 1).join(","));
			const at = (name) => (row[fields.indexOf(name)] || "").trim();
			const stamp = (v) => { const m = /(\d+):(\d\d):(\d\d)[.:](\d\d)/.exec(v); return m ? time(m[1], m[2], m[3], m[4] + "0") : NaN; };
			return { from: stamp(at("start")), to: stamp(at("end")), text: at("text").replace(/\{[^}]*\}/g, "").replace(/\\[Nn]/g, "\n").replace(/\\h/g, " ") };
		});
		cues.sort((a, b) => a.from - b.from);
	} else if (/<SAMI/i.test(body)) {
		const marks = [];
		const pattern = /<SYNC\s+Start\s*=\s*"?(\d+)"?[^>]*>([\s\S]*?)(?=<SYNC|<\/BODY|$)/gi;
		let m;
		while ((m = pattern.exec(body))) {
			const words = m[2].replace(/\n/g, " ").replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, "").replace(/&nbsp;?/gi, " ")
				.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").replace(/[ \t]+/g, " ").trim();
			marks.push({ from: Number(m[1]), text: words });
		}
		cues = marks.map((c, i) => ({ from: c.from, to: i + 1 < marks.length ? marks[i + 1].from : c.from + 4000, text: c.text }));
	}
	if (!cues) return body;
	return cues.filter((c) => c && c.text && c.text.trim() && isFinite(c.from) && isFinite(c.to) && c.to > c.from)
		.map((c, i) => (i + 1) + "\n" + stampOf(c.from) + " --> " + stampOf(c.to) + "\n" + c.text.trim() + "\n").join("\n");
}
function time(h, m, s, ms) { return ((Number(h || 0) * 60 + Number(m)) * 60 + Number(s)) * 1000 + Number(ms); }
function stampOf(ms) {
	const two = (n) => String(Math.floor(n)).padStart(2, "0");
	return two(ms / 3600000) + ":" + two((ms / 60000) % 60) + ":" + two((ms / 1000) % 60) + "," + String(ms % 1000).padStart(3, "0");
}

function getContentChapters(url) {
	connect();
	const item = one(parse(url).id, "?includeChapters=1&includeMarkers=1");
	const skips = array(item.Marker).filter((m) => m.type === "intro" || m.type === "credits").map((m) => ({
		name: m.type === "intro" ? "Intro" : "Credits",
		type: Type.Chapter.SKIPPABLE,
		timeStart: m.startTimeOffset / 1000,
		timeEnd: m.endTimeOffset / 1000,
	}));
	const chapters = array(item.Chapter).map((c, i) => ({
		name: c.tag || "Chapter " + (c.index || i + 1),
		type: Type.Chapter.NORMAL,
		timeStart: c.startTimeOffset / 1000,
		timeEnd: c.endTimeOffset / 1000,
	}));
	return chapters.concat(skips).filter((c) => c.timeEnd > c.timeStart);
}

/** After an episode: the rest of its season, then the next one. After a film: similar films. */
function getContentRecommendations(url) {
	const s = connect();
	const item = one(parse(url).id);
	if (item.type === "episode" || item.type === "track") {
		return new FeedPager([new ListFeed(() => {
			const after = share(getJson("/library/metadata/" + item.parentRatingKey + "/children"))
				.filter((x) => Number(x.index) > Number(item.index));
			if (after.length < 5 && item.type === "episode") {
				const next = array(getJson("/library/metadata/" + item.grandparentRatingKey + "/children").Metadata)
					.find((x) => x.type === "season" && Number(x.index) === Number(item.parentIndex) + 1);
				if (next) after.push(...share(getJson("/library/metadata/" + next.ratingKey + "/children")));
			}
			return after.slice(0, 30);
		})]);
	}
	return new FeedPager([
		new ListFeed(() => share(getJson("/library/metadata/" + item.ratingKey + "/similar?limit=20")).filter((i) => belongs(s, i))),
	]);
}

/** Tells Plex where you are, so its own apps carry on from there. */
function getPlaybackTracker(url) {
	if (!flag("saveProgress", true)) return null;
	connect();
	const item = one(parse(url).id);
	const length = Number(item.duration || 0);
	let last = 0;
	const report = (state, seconds) => {
		if (seconds >= 0) last = Math.floor(seconds * 1000);
		try {
			send("GET", "/:/timeline?ratingKey=" + item.ratingKey + "&key=" + encodeURIComponent("/library/metadata/" + item.ratingKey) +
				"&state=" + state + "&time=" + last + "&duration=" + length + "&X-Plex-Session-Identifier=" + session.clientId + "-" + item.ratingKey);
		} catch (e) { note("Plex: progress was not saved this time"); }
	};
	return new (class extends PlaybackTracker {
		constructor() { super(10 * 1000); }
		onInit(seconds) { if (seconds >= 0) last = Math.floor(seconds * 1000); }
		onProgress(seconds, isPlaying) { report(isPlaying ? "playing" : "paused", seconds); }
		onConcluded() { if (last > 0) report("stopped", -1); }
	})();
}

// ---------------------------------------------------------------------------
// Addresses that Grayjay opens by itself (pictures and streams). They have to
// carry a token. By default that is a short-lived one, so the long-lived Plex
// token does not end up in Grayjay's history, playlists or backups.
// ---------------------------------------------------------------------------

function linkToken() {
	if (choice("linkToken") === 1) return session.server.token;
	const now = Date.now();
	if (session.link && now - session.link.at < LINK_TOKEN_REUSE_MS) return session.link.token;
	const body = getJson("/security/token?type=delegation&scope=all");
	if (!body.token) throw new ScriptException("Your Plex server gave no temporary link. In this source's settings, set \"Links to pictures and video\" to \"Long-lived\"");
	session.link = { token: body.token, at: now };
	return body.token;
}
function link(path) {
	return session.server.uri + path + (path.includes("?") ? "&" : "?") + "X-Plex-Token=" + encodeURIComponent(linkToken());
}
function image(path, width, height) {
	if (!path) return null;
	if (/^https?:/.test(path)) return path;
	try {
		return link("/photo/:/transcode?width=" + width + "&height=" + height + "&minSize=1&upscale=0&url=" + encodeURIComponent(path));
	} catch (e) {
		if (isLoginError(e)) throw e;
		return null; // a list without pictures is better than no list
	}
}

// Page addresses are ordinary Plex web links with a note for Grayjay at the end.
function shareUrl(id) {
	return "https://app.plex.tv/desktop/#!/server/" + session.server.id + "/details?key=" + encodeURIComponent("/library/metadata/" + id);
}
function pageUrl(kind, id, extra) {
	const base = kind === "section" ? "https://app.plex.tv/desktop/#!/?server=" + session.server.id
		: kind === "library" || kind === "list"
		? "https://app.plex.tv/desktop/#!/media/" + session.server.id + "/com.plexapp.plugins.library?source=" + id
		: shareUrl(id);
	let url = base + "&grayjay=" + section() + "." + kind + "." + id;
	for (const key in extra || {}) url += "&gj_" + key + "=" + encodeURIComponent(extra[key]);
	return url;
}
function parse(url) {
	const match = /[?&]grayjay=([a-z]+)\.([a-z]+)\.([0-9]+)/.exec(String(url || ""));
	const params = {};
	for (const pair of String(url || "").split("&")) {
		const m = /^gj_([a-z]+)=(.*)$/.exec(pair);
		if (m) params[m[1]] = decodeURIComponent(m[2]);
	}
	if (!match) return { section: null, kind: null, id: null, params };
	return { section: match[1], kind: match[2], id: match[3], params };
}
function kindOf(url) {
	const p = parse(url);
	return p.section === section() && String(url).startsWith("https://app.plex.tv/") ? p.kind : null;
}

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

function config() {
	if (cfg && cfg.constants) return cfg;
	if (typeof plugin !== "undefined" && plugin.config) return plugin.config;
	return cfg;
}
function section() { return ((config().constants || {}).section) || "tv"; }
function combined() { return section() === "all"; }
function cloud() { return ((config().constants || {}).cloud) || "https://plex.tv"; }

function setting(name) { return opts[name] !== undefined ? opts[name] : (plugin.settings || {})[name]; }
function text(name) { const v = setting(name); return v === undefined || v === null ? "" : String(v).trim(); }
function flag(name, fallback) { const v = setting(name); return v === undefined || v === null || v === "" ? fallback : v === true || v === "true"; }
function choice(name) { const n = Number(setting(name)); return isFinite(n) ? n : 0; }
function split(value) { return String(value || "").split(",").map((x) => x.trim()).filter(Boolean); }
function named(name, title) { return split(text(name)).some((x) => plain(x) === plain(title)); }
function eventNames() { return flag("sortEvents", true) ? split(DEFAULT_EVENTS).concat(split(text("eventNames"))) : []; }

function note(message) { try { bridge.log(message); } catch (e) { /* only a log line */ } }
function array(value) { return Array.isArray(value) ? value : value ? [value] : []; }
function added(item) { return Number(item.addedAt || 0); }
function pad(n) { return String(n).padStart(2, "0"); }
function clean(value) { return String(value || "").trim(); }
/** Lower case, with dots, dashes and other marks as spaces. Letters of every language stay. */
function plain(value) {
	return String(value || "").toLowerCase().replace(/[\s._\-–—:;,!?'"’()\[\]{}\/\\|&+]+/g, " ").trim();
}
function joinQuery() { return Array.from(arguments).filter(Boolean).join("&"); }
function isLoginError(e) { return !!e && e.plugin_type === "ScriptLoginRequiredException"; }
function hash(value) {
	let h = 2166136261;
	for (let i = 0; i < value.length; i++) { h ^= value.charCodeAt(i); h = Math.imul(h, 16777619); }
	return (h >>> 0).toString(16).padStart(8, "0");
}
