package app.lampan.player

import org.json.JSONArray
import org.json.JSONObject

/** What Lampa N hands over: one film or episode, with everything its screens show. Links stay in memory and are never logged. */
class Film(private val o: JSONObject) {
    constructor(json: String) : this(JSONObject(json))

    class Quality(val name: String, val url: String) { val height = name.takeWhile { it.isDigit() }.toIntOrNull() ?: 0 }
    class Sub(val label: String, val url: String)
    class Segment(val start: Long, val end: Long)

    val token: String = o.optString("t")
    val key: String = o.optString("id")
    val title: String = o.optString("title")
    val line: String = o.optString("line")          // S1: E2 “Name”
    val heading: String = o.optString("heading")    // 2. Name
    val tag: String = o.optString("tag")            // " S1:E2" after Resume
    val logo: String = o.optString("logo")
    val meta: List<String> = strings("meta")
    val age: String = o.optString("age")
    val ageWhy: String = o.optString("ageWhy")
    val text: String = o.optString("text")
    val url: String = o.optString("url")
    val reserve: String = o.optString("reserve")
    val headers: Map<String, String> = o.optJSONObject("headers")?.let { h -> h.keys().asSequence().associateWith { h.optString(it) } }.orEmpty()
        .filter { (k, v) -> k.isNotBlank() && v.isNotBlank() && (k + v).none { it == '\n' || it == '\r' } }
    val qualities: List<Quality> = objects("q").map { Quality(it.optString("n"), it.optString("u")) }.filter { it.url.isNotEmpty() }.sortedByDescending { it.height }
    val subs: List<Sub> = objects("subs").map { Sub(it.optString("label"), it.optString("url")) }.filter { it.url.startsWith("http") }
    val startMs: Long = (o.optDouble("pos", 0.0) * 1000).toLong().coerceAtLeast(0)
    val voices: List<String> = strings("voices")
    val voice: String = o.optString("voice")
    val languages: List<String> = strings("lang").ifEmpty { listOf("ru", "en") }
    val next: Boolean = o.optBoolean("next")
    val season: Int = o.optInt("s")
    val episode: Int = o.optInt("e")
    /** The same film in the source's other dubs, links included. */
    private val dubs: List<JSONObject> = objects("dubs")
    /** The episodes after this one, links included. */
    private val queue: List<JSONObject> = objects("queue")
    val ready: Boolean get() = queue.isNotEmpty()

    private fun with(part: JSONObject): Film { val n = JSONObject(o.toString()); part.keys().forEach { n.put(it, part.get(it)) }; return Film(n) }
    fun dub(name: String): Film? = dubs.firstOrNull { it.optString("n") == name }?.let { d ->
        val eng = Regex("оригинал|original|\\beng\\b", RegexOption.IGNORE_CASE).containsMatchIn(name)
        with(d).with(JSONObject().put("voice", name).put("lang", JSONArray(if (eng) listOf("en", "ru") else listOf("ru", "en"))))
    }
    /** The other versions of this film, for finding a smaller one: name and link. Ukrainian ones only beside a Ukrainian one. */
    fun versions(): List<Film> {
        val ua = Regex("укра|^\\[ukr", RegexOption.IGNORE_CASE)
        return dubs.map { it.optString("n") }.filter { it != voice && (ua.containsMatchIn(voice) || !ua.containsMatchIn(it)) }.mapNotNull(::dub)
    }
    fun following(): Film? = queue.firstOrNull()?.let { q ->
        val rest = queue.drop(1)
        with(q).with(JSONObject().put("queue", JSONArray(rest)).put("next", rest.isNotEmpty() || o.optBoolean("tail")).put("min", 0)
            .put("dev", JSONArray(dev.take(3).let { if (it.isEmpty()) it else it + "Next episode: the source had already given its link" })))
    }
    val episodes: Boolean = o.optBoolean("episodes")
    val moreLike: Boolean = o.optBoolean("moreLike")
    val canList: Boolean = o.has("inList")
    val inList: Boolean = o.optBoolean("inList")
    /** Other sources are left: give up on this one sooner. */
    val more: Boolean = o.optBoolean("more")
    /** Seconds this source gets for its first picture. */
    val patience: Int = o.optInt("wait")
    /** The biggest file in MB (Settings); 0: any. */
    val max: Long = o.optLong("max")
    /** HDR without brightness data gets the usual 1000 nits; true: 500, so the TV darkens less. */
    val brighter: Boolean = o.optString("hdr") == "bright"
    /** Fewer lines than this and the page has a better source: it is told before anything shows. */
    val min: Int = o.optInt("min")
    val cam: Boolean = o.optBoolean("cam")         // a copy filmed in a cinema (TS, CAM…): a TS box in the details
    val short: Boolean = o.optBoolean("short")      // really a short film: a small length is not a "not available" clip
    /** Dev mode: source, promise, dub, then every step of the page's engine. */
    val dev: List<String> = strings("dev")
    val ru: Boolean = o.optBoolean("ru")
    /** Lampa's subtitle setting: on at the start, in this language (Lampa N's Language when Lampa says "auto"). */
    val subsOn: Boolean = o.optBoolean("subsOn")
    val subLang: String = o.optString("subLang").ifEmpty { if (ru) "ru" else "en" }
    val ads: List<Segment> = segments("ad")
    val skips: List<Segment> = segments("skip")

    fun tr(ru: String, en: String) = if (this.ru) ru else en

    private fun strings(k: String) = o.optJSONArray(k)?.let { a -> (0 until a.length()).map { a.optString(it) }.filter { it.isNotBlank() } }.orEmpty()
    private fun objects(k: String) = o.optJSONArray(k).list()
    private fun segments(k: String) = o.optJSONObject("segments")?.optJSONArray(k).list()
        .map { Segment((it.optDouble("start", 0.0) * 1000).toLong(), (it.optDouble("end", 0.0) * 1000).toLong()) }.filter { it.end > it.start + 1000 }
    private fun JSONArray?.list(): List<JSONObject> = if (this == null) emptyList() else (0 until length()).mapNotNull { optJSONObject(it) }
}
