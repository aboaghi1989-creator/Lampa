package app.lampan.player

import okhttp3.Call
import okhttp3.Callback
import okhttp3.Request
import okhttp3.Response
import java.io.IOException

/** Finds the version of a film that is small enough for the size chosen in Settings. Sizes in MB. */
object Fit {
    class Version(val film: Film, val size: Long)

    /** The same kind of dub first, then the biggest that still fits: it has the best picture. */
    fun best(kind: String, max: Long, all: List<Version>): Version? {
        val dub = Regex("дубл|dub", RegexOption.IGNORE_CASE); val like = dub.containsMatchIn(kind)
        return all.filter { it.size in 1..max }.maxWithOrNull(compareBy({ dub.containsMatchIn(it.film.voice) == like }, { it.size }))
    }

    /** Asks for a few bytes of each version at the same time: the answers tell their sizes. done(null) when it has none. */
    fun ask(http: Call.Factory, list: List<Film>, headers: (Film) -> Map<String, String>, found: (Film, Long) -> Unit) = list.map { f ->
        http.newCall(Request.Builder().url(f.url).apply { headers(f).forEach { (k, v) -> header(k, v) } }.header("Range", "bytes=0-15").build()).also {
            it.enqueue(object : Callback {
                override fun onFailure(call: Call, e: IOException) = found(f, 0)
                override fun onResponse(call: Call, response: Response) = response.use { r -> found(f, if (r.isSuccessful) (r.header("Content-Range")?.substringAfter('/')?.toLongOrNull() ?: 0) / 1_000_000 else 0) }
            })
        }
    }
}
